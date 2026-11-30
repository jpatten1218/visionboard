import assert from "node:assert/strict";
import { test } from "node:test";

import { describeMeasure, measureOf, stageCrossed, stagesOf } from "./measure";

const none = {
  measure_label: null,
  measure_target: null,
  measure_value: 0,
  measure_source: "manual",
  measure_since: null,
};

test("a goal with no target has no measure", () => {
  assert.equal(measureOf(none), null);
  assert.equal(measureOf({ ...none, measure_label: "calls" }), null);
});

test("a hand-counted measure reads its own value", () => {
  const measure = measureOf({
    ...none,
    measure_label: "calls",
    measure_target: 20,
    measure_value: 4,
  })!;
  assert.deepEqual(
    {
      value: measure.value,
      target: measure.target,
      fraction: measure.fraction,
      source: measure.source,
    },
    { value: 4, target: 20, fraction: 0.2, source: "manual" },
  );
  assert.equal(describeMeasure(measure), "4 of 20 calls");
});

test("a habit-fed measure counts the days its habits were done since it began", () => {
  const goal = {
    ...none,
    measure_label: "workouts",
    measure_target: 150,
    measure_source: "habits",
    measure_since: "2026-11-01",
    // Ignored: the habits are the count.
    measure_value: 99,
  };
  const days = ["2026-10-30", "2026-11-01", "2026-11-03", "2026-11-03", "2026-11-20"];
  assert.equal(measureOf(goal, days)!.value, 4);
});

test("past the target the bar is full, and the number keeps counting", () => {
  const measure = measureOf({ ...none, measure_target: 10, measure_value: 12 })!;
  assert.equal(measure.fraction, 1);
  assert.equal(measure.value, 12);
  assert.equal(measure.label, "done");
});

test("the way to a number is marked at four places", () => {
  const stages = stagesOf({ value: 80, target: 150 });
  assert.deepEqual(
    stages.map((stage) => [stage.at, stage.reached]),
    [
      [38, true],
      [75, true],
      [113, false],
      [150, false],
    ],
  );
});

test("a small target has only the stages that are different counts", () => {
  assert.deepEqual(
    stagesOf({ value: 0, target: 2 }).map((stage) => stage.at),
    [1, 2],
  );
  assert.deepEqual(
    stagesOf({ value: 0, target: 4 }).map((stage) => stage.at),
    [1, 2, 3, 4],
  );
});

test("arriving at a stage is noticed once, on the step that gets there", () => {
  assert.equal(stageCrossed(74, 75, 150)?.label, "Halfway");
  assert.equal(stageCrossed(75, 76, 150), null);
  assert.equal(stageCrossed(149, 150, 150)?.label, "Done");
  assert.equal(stageCrossed(5, 4, 150), null);
});
