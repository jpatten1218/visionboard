import assert from "node:assert/strict";
import { test } from "node:test";

import { chooseReminder } from "./reminders";

test("nothing is sent when today is counted and no review is waiting", () => {
  assert.equal(chooseReminder({ doneToday: true, run: 4, floorCount: 3, reviewDue: false }), null);
});

test("an open day gets the smallest ask, named by the run", () => {
  const reminder = chooseReminder({ doneToday: false, run: 9, floorCount: 3, reviewDue: false });
  assert.equal(reminder?.title, "Day 10 is one tick away");
  assert.equal(reminder?.url, "/");
});

test("with no run there is nothing to lose, so nothing is implied", () => {
  const reminder = chooseReminder({ doneToday: false, run: 0, floorCount: 0, reviewDue: true });
  assert.equal(reminder?.title, "Two minutes keeps today");
  assert.match(reminder!.body, /Log one thing/);
});

test("a counted day with a review waiting points at the review", () => {
  const reminder = chooseReminder({ doneToday: true, run: 4, floorCount: 3, reviewDue: true });
  assert.equal(reminder?.url, "/review");
});
