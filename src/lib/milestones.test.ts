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
