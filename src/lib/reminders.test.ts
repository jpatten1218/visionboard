import assert from "node:assert/strict";
import { test } from "node:test";

import { chooseReminder, type ReminderInput } from "./reminders";

// 2026-11-30 is a Monday.
const base: ReminderInput = {
  today: "2026-12-02",
  doneToday: false,
  run: 9,
  awayDays: 1,
  floor: "Read one page",
  reviewDue: false,
};

test("nothing is sent when today is counted and no review is waiting", () => {
  assert.equal(chooseReminder({ ...base, doneToday: true }), null);
});

test("an open day gets the smallest ask, and names it", () => {
  const reminder = chooseReminder(base)!;
  assert.equal(reminder.url, "/today");
  assert.match(`${reminder.title} ${reminder.body}`, /Read one page/);
});

test("the words change from one night to the next", () => {
  const nights = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"].map(
    (today) => chooseReminder({ ...base, today })!.title,
  );
  for (let index = 1; index < nights.length; index++) {
    assert.notEqual(nights[index], nights[index - 1]);
  }
});

test("with no floor there is still something small to ask for", () => {
  for (const today of ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]) {
    const reminder = chooseReminder({ ...base, today, floor: null, run: 0 })!;
    assert.doesNotMatch(`${reminder.title} ${reminder.body}`, /null|undefined|“”/);
  }
});

test("nothing is ever framed as a loss", () => {
  for (const today of ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-07"]) {
    for (const awayDays of [1, 2, 3, 9]) {
      const reminder = chooseReminder({ ...base, today, awayDays });
      if (reminder)
        assert.doesNotMatch(`${reminder.title} ${reminder.body}`, /lose|losing|streak/i);
    }
  }
});

test("after three quiet days the nightly message stops", () => {
  assert.notEqual(chooseReminder({ ...base, awayDays: 3 }), null);
  // A Wednesday, four days quiet.
  assert.equal(chooseReminder({ ...base, awayDays: 4 }), null);
});

test("…and one goes on the next Monday, asking for less", () => {
  const monday = chooseReminder({ ...base, today: "2026-12-07", awayDays: 8 })!;
  assert.equal(monday.title, "New week. One thing.");
  assert.match(monday.body, /still there/);
  assert.match(monday.body, /Read one page/);
});

test("a counted day with a review waiting points at the review", () => {
  assert.equal(chooseReminder({ ...base, doneToday: true, reviewDue: true })?.url, "/review");
});

test("on Sunday and Monday a waiting review leads, counted day or not", () => {
  // 2026-12-06 is a Sunday, 2026-12-07 a Monday, 2026-12-08 a Tuesday.
  assert.equal(chooseReminder({ ...base, today: "2026-12-06", reviewDue: true })?.url, "/review");
  assert.equal(chooseReminder({ ...base, today: "2026-12-07", reviewDue: true })?.url, "/review");
  assert.equal(chooseReminder({ ...base, today: "2026-12-08", reviewDue: true })?.url, "/today");
});

test("late in the week, a commitment still open gets the word", () => {
  // 2026-12-03 is a Thursday; 2026-12-01 a Tuesday.
  const late = chooseReminder({
    ...base,
    today: "2026-12-03",
    doneToday: true,
    openCommitment: "Book the permit",
  })!;
  assert.match(late.body, /Book the permit/);
  assert.equal(
    chooseReminder({
      ...base,
      today: "2026-12-01",
      doneToday: true,
      openCommitment: "Book the permit",
    }),
    null,
  );
  // An open day still gets the smallest ask first.
  assert.doesNotMatch(
    chooseReminder({ ...base, today: "2026-12-03", openCommitment: "Book the permit" })!.title,
    /Still open/,
  );
});
