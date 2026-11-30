import assert from "node:assert/strict";
import { test } from "node:test";

import { askedOn, describeRepeat, isDueOn, recordOf, weekStanding, type Schedule } from "./habits";

// 2026-11-30 is a Monday; the week runs to Sunday 2026-12-06.
const MON = "2026-11-30";
const WED = "2026-12-02";
const FRI = "2026-12-04";
const SAT = "2026-12-05";
const SUN = "2026-12-06";

const base: Schedule = {
  repeat_kind: "daily",
  weekdays: [],
  started_on: "2026-01-01",
  ends_on: null,
};
const thrice: Schedule = { ...base, weekly_target: 3 };

test("a times-a-week habit names no day as its own", () => {
  assert.equal(isDueOn(thrice, MON), false);
  assert.equal(isDueOn(base, MON), true);
  assert.equal(describeRepeat(thrice), "3 times a week");
  assert.equal(describeRepeat({ ...base, weekly_target: 1 }), "Once a week");
});

test("early in the week it is an offer, not an ask", () => {
  const standing = weekStanding(thrice, new Set(), MON)!;
  assert.deepEqual(
    { done: standing.done, target: standing.target, needed: standing.needed, met: standing.met },
    { done: 0, target: 3, needed: false, met: false },
  );
  assert.equal(askedOn(thrice, new Set(), MON), false);
});

test("it becomes an ask when there are as many left as days left", () => {
  // Nothing done by Friday: three to do, three days to do them in.
  assert.equal(weekStanding(thrice, new Set(), FRI)!.needed, true);
  // One done: two to do, three days left — still slack.
  assert.equal(weekStanding(thrice, new Set([MON]), FRI)!.needed, false);
  // On Saturday those two are needed.
  assert.equal(weekStanding(thrice, new Set([MON]), SAT)!.needed, true);
});

test("doing it on a needed day keeps it counted, and closes it", () => {
  const standing = weekStanding(thrice, new Set([MON, SAT]), SAT)!;
  assert.equal(standing.needed, true);
  assert.equal(standing.doneToday, true);
  assert.equal(askedOn(thrice, new Set([MON, SAT]), SAT), true);
});

test("doing one early counts for the day it was done", () => {
  assert.equal(askedOn(thrice, new Set([MON]), MON), true);
  assert.equal(askedOn(thrice, new Set([MON]), WED), false);
});

test("a met week asks nothing more", () => {
  const met = new Set([MON, WED, FRI]);
  assert.equal(weekStanding(thrice, met, SUN)!.met, true);
  assert.equal(weekStanding(thrice, met, SUN)!.needed, false);
});

test("a habit added mid-week owes nothing that week", () => {
  const fresh: Schedule = { ...thrice, started_on: FRI };
  assert.equal(weekStanding(fresh, new Set(), SUN)!.needed, false);
});

test("a rest day is never needed", () => {
  assert.equal(weekStanding(thrice, new Set(), SUN, new Set([SUN]))!.needed, false);
});

test("the record counts what happened", () => {
  const met = new Set(["2026-11-17", "2026-11-18", "2026-11-19", "2026-11-25", MON]);
  const record = recordOf(thrice, met, WED);
  assert.equal(record.days, 5);
  assert.deepEqual(record.week, { done: 1, target: 3 });
  assert.equal(record.bestWeek, 3);
  assert.equal(record.weeks.length, 12);
  assert.deepEqual(record.weeks.at(-1), { start: MON, done: 1, target: 3 });
  assert.equal(record.last7.length, 7);
  assert.equal(record.last7.at(-1)!.day, WED);
});

test("a day-tied habit's week asks for the days it names", () => {
  const weekdays: Schedule = { ...base, repeat_kind: "weekdays", weekdays: [1, 3, 5] };
  assert.deepEqual(recordOf(weekdays, new Set([MON]), WED).week, { done: 1, target: 3 });
  assert.deepEqual(recordOf(base, new Set(), WED).week, { done: 0, target: 7 });
});

test("days off and days after it ends are not days it can still happen on", () => {
  // Three to do; Friday, Saturday, Sunday left — but the weekend is rest.
  const paused = weekStanding(thrice, new Set(), FRI, new Set([SAT, SUN]))!;
  assert.equal(paused.needed, true);
  assert.equal(paused.reachable, false);
  // Ends on Wednesday: by Wednesday, with one done, two cannot fit in one day.
  const ending: Schedule = { ...thrice, ends_on: WED };
  const last = weekStanding(ending, new Set([MON]), WED)!;
  assert.equal(last.needed, true);
  assert.equal(last.reachable, false);
});

test("on the last day with nothing done, three is out of reach and it says so", () => {
  const sunday = weekStanding(thrice, new Set(), SUN)!;
  assert.equal(sunday.needed, true);
  assert.equal(sunday.reachable, false);
  assert.equal(weekStanding(thrice, new Set([MON, WED]), SUN)!.reachable, true);
});
