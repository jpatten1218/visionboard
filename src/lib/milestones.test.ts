import assert from "node:assert/strict";
import { test } from "node:test";

import { levelFor, milestonesFor, nextUp } from "./milestones";

test("levels start at one and step at each threshold", () => {
  assert.equal(levelFor(0).level, 1);
  assert.equal(levelFor(4).level, 1);
  assert.equal(levelFor(5).level, 2);
  const level = levelFor(132);
  assert.equal(level.level, 6);
  assert.equal(level.next, 150);
  assert.equal(level.toGo, 18);
  assert.ok(level.progress > 0.6 && level.progress < 0.7);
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
  assert.ok(earned.includes("wins:100"));
  assert.ok(!earned.includes("wins:250"));
  assert.ok(earned.includes("run:7"));
  assert.ok(!earned.includes("run:14"));
  assert.ok(earned.includes("goals:1"));
  assert.ok(earned.includes("proof:5"));
  assert.ok(!earned.includes("return:1"));
});

test("next up offers one rung per ladder, nearest first", () => {
  const all = milestonesFor({
    wins: 132,
    bestRun: 9,
    daysBanked: 67,
    goalsFinished: 1,
    photos: 5,
    comebacks: 0,
  });
  const next = nextUp(all, 3);
  assert.equal(next.length, 3);
  assert.equal(new Set(next.map((m) => m.kind)).size, 3);
  // 67/100 days and 9/14 run and 132/250 wins lead the rest.
  assert.deepEqual(
    next.map((m) => m.key),
    ["days:100", "run:14", "wins:250"],
  );
});
