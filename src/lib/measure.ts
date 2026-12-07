import type { GoalRow } from "@/lib/database.types";

/**
 * The one number a goal is measured by: "37 of 150 workouts". Steps say what
 * to do next; this says how far along the thing itself is — which a count of
 * steps ticked over steps written (a denominator you invent) cannot.
 */
export type Measure = {
  label: string;
  value: number;
  target: number;
  /** 0 to 1, capped. */
  fraction: number;
  /** Counted by hand, or from the days the goal's habits were done. */
  source: "manual" | "habits";
};

type MeasureFields = Pick<
  GoalRow,
  "measure_label" | "measure_target" | "measure_value" | "measure_source" | "measure_since"
>;

/**
 * A goal's measure, or null when it has not been given one. `habitDays` are
 * the days the goal's habits were done, repeats included — one entry per
 * habit per day — and only those on or after the day counting began count.
 */
export function measureOf(goal: MeasureFields, habitDays: readonly string[] = []): Measure | null {
  if (!goal.measure_target || goal.measure_target <= 0) return null;
  const source = goal.measure_source === "habits" ? "habits" : "manual";
  const since = goal.measure_since ?? "0000-00-00";
  const value =
    source === "habits"
      ? habitDays.filter((day) => day >= since).length
      : Math.max(0, goal.measure_value);

  return {
    label: goal.measure_label?.trim() || "done",
    value,
    target: goal.measure_target,
    fraction: Math.min(1, value / goal.measure_target),
    source,
  };
}

/** "37 of 150 workouts" */
export function describeMeasure(measure: Measure): string {
  return `${measure.value} of ${measure.target} ${measure.label}`;
}

/**
 * The stages along the way to a goal's number. A long count has no shape —
 * "37 of 150" is just a fraction — so the way there is marked at a quarter,
 * half, three quarters and the end: four places to arrive at rather than
 * one that is always far off.
 */
export type Stage = {
  /** The count at which it is reached. */
  at: number;
  label: string;
  reached: boolean;
};

const STAGE_NAMES: [number, string][] = [
  [0.25, "A quarter in"],
  [0.5, "Halfway"],
  [0.75, "Three quarters"],
  [1, "Done"],
];

export function stagesOf(measure: Pick<Measure, "value" | "target">): Stage[] {
  const seen = new Set<number>();
  return (
    STAGE_NAMES.map(([share, label]) => ({
      at: Math.max(1, Math.ceil(measure.target * share)),
      label,
      reached: false,
    }))
      // A small target has fewer distinct stages: three of four is not also
      // three quarters and halfway.
      .filter((stage) => (seen.has(stage.at) ? false : (seen.add(stage.at), true)))
      .map((stage) => ({ ...stage, reached: measure.value >= stage.at }))
  );
}

/** The stage a count has just arrived at by going from `before` to `after`, if any. */
export function stageCrossed(before: number, after: number, target: number): Stage | null {
  if (after <= before) return null;
  const crossed = stagesOf({ value: after, target }).filter(
    (stage) => stage.at > before && stage.at <= after,
  );
  return crossed.at(-1) ?? null;
}
