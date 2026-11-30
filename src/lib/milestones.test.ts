import assert from "node:assert/strict";
import { test } from "node:test";

import { levelFor, milestonesFor } from "./milestones";

test("levels start at one and step at each threshold", () => {
  assert.equal(levelFor(0).level, 1);
  assert.equal(levelFor(2).level, 1);
  assert.equal(levelFor(3).level, 2);
  const level = levelFor(132);
  assert.equal(level.level, 9);
  assert.equal(level.next, 150);
  assert.equal(level.toGo, 18);
  assert.ok(level.progress > 0.4 && level.progress < 0.6);
});

test("milestones are facts about the record", () => {
  const all = milestonesFor({
    wins: 132,
    bestRun: 9,
    daysBanked: 67,
    goalsFinished: 1,
    photos: 5,
    comebacks: 0,
  });
  const earned = all.filter((m) => m.earned).map((m) => m.key);
  // The count of wins is the level's job; no milestone repeats it.
  assert.ok(all.every((m) => !m.key.startsWith("wins:")));
  assert.ok(earned.includes("run:7"));
  assert.ok(!earned.includes("run:14"));
  assert.ok(earned.includes("goals:1"));
  assert.ok(earned.includes("proof:5"));
  assert.ok(!earned.includes("return:1"));
});

test("a badge knows the day it was earned, where the record can say", () => {
  const days = Array.from(
    { length: 31 },
    (_, index) => `2026-10-${String(index + 1).padStart(2, "0")}`,
  );
  const all = milestonesFor({
    wins: 0,
    bestRun: 31,
    daysBanked: 31,
    goalsFinished: 1,
    photos: 0,
    comebacks: 0,
    dates: { days, goals: ["2026-10-20"], photos: [] },
  });
  assert.equal(all.find((m) => m.key === "days:30")?.earnedOn, "2026-10-30");
  assert.equal(all.find((m) => m.key === "goals:1")?.earnedOn, "2026-10-20");
  // Not earned, no date; and a run's badge has none to give.
  assert.equal(all.find((m) => m.key === "days:100")?.earnedOn, undefined);
  assert.equal(all.find((m) => m.key === "run:7")?.earnedOn, undefined);
});
