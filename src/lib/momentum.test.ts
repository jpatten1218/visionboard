import assert from "node:assert/strict";
import { test } from "node:test";

import { computeMomentum } from "./momentum";

const days = (...list: string[]) => new Set(list);

test("nothing logged yet", () => {
  const m = computeMomentum(days(), "2026-11-30");
  assert.equal(m.run, 0);
  assert.equal(m.daysBanked, 0);
  assert.equal(m.lastActiveOn, null);
});

test("consecutive days build a run, and today not done yet does not break it", () => {
  // Mon 23 – Sun 29, today is Mon 30 and still open.
  const m = computeMomentum(
    days(
      "2026-11-23",
      "2026-11-24",
      "2026-11-25",
      "2026-11-26",
      "2026-11-27",
      "2026-11-28",
      "2026-11-29",
    ),
    "2026-11-30",
  );
  assert.equal(m.run, 7);
  assert.equal(m.doneToday, false);
  assert.equal(m.reservesLeft, 2);
});

test("two misses in a week are carried by reserves", () => {
  // Week of Mon 23: miss Tue and Thu.
  const m = computeMomentum(
    days("2026-11-23", "2026-11-25", "2026-11-27", "2026-11-28", "2026-11-29"),
    "2026-11-29",
  );
  assert.equal(m.run, 5);
  assert.deepEqual([...m.reserveDays].sort(), ["2026-11-24", "2026-11-26"]);
  assert.equal(m.reservesLeft, 0);
});

test("a third miss in the same week ends the run without erasing the record", () => {
  // Mon, then miss Tue, Wed, Thu; back on Fri.
  const m = computeMomentum(days("2026-11-23", "2026-11-27"), "2026-11-27");
  assert.equal(m.run, 1);
  assert.equal(m.bestRun, 1);
  assert.equal(m.daysBanked, 2);
  // The reserves spent on a run that then died are not shown as saves.
  assert.equal(m.reserveDays.size, 0);
});

test("reserves refill on Monday", () => {
  // Miss Sat + Sun (two reserves), then miss Mon + Tue of the next week (two more).
  const m = computeMomentum(
    days("2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20", "2026-11-25"),
    "2026-11-25",
  );
  assert.equal(m.run, 6);
  assert.equal(m.reservesLeft, 0);
});

test("coming back after weeks away: run restarts, totals stand", () => {
  const m = computeMomentum(
    days("2026-10-01", "2026-10-02", "2026-10-03", "2026-11-02"),
    "2026-11-30",
  );
  assert.equal(m.run, 0);
  assert.equal(m.bestRun, 3);
  assert.equal(m.daysBanked, 4);
  assert.equal(m.awayDays, 28);
  assert.equal(m.reservesLeft, 2);
  assert.equal(m.comebacks, 1);
});

test("a day in the future is ignored", () => {
  const m = computeMomentum(days("2026-11-30", "2026-12-25"), "2026-11-30");
  assert.equal(m.daysBanked, 1);
  assert.equal(m.run, 1);
  assert.equal(m.doneToday, true);
});
