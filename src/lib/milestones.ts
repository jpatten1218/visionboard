/**
 * The game layer, kept honest.
 *
 * Nothing here is awarded for tapping and nothing is random. A level is a
 * count of wins that actually happened; a milestone is a fact about the
 * record. They exist to make progress legible — which is the part of
 * gamification the evidence supports — not to pay for behaviour.
 */

/** Wins needed to reach each level. Level 1 starts at zero. */
export const LEVEL_THRESHOLDS = [
  0, 5, 15, 30, 60, 100, 150, 225, 325, 450, 600, 800, 1000, 1300, 1700, 2200, 3000, 4000, 5500,
];

export type Level = {
  level: number;
  /** Wins at which this level began, and at which the next begins. */
  from: number;
  next: number | null;
  /** 0–1 of the way through the current level. */
  progress: number;
  toGo: number;
};

export function levelFor(wins: number): Level {
  let index = 0;
  while (index + 1 < LEVEL_THRESHOLDS.length && wins >= LEVEL_THRESHOLDS[index + 1]) index += 1;
  const from = LEVEL_THRESHOLDS[index];
  const next = LEVEL_THRESHOLDS[index + 1] ?? null;
  return {
    level: index + 1,
    from,
    next,
    progress: next === null ? 1 : (wins - from) / (next - from),
    toGo: next === null ? 0 : next - wins,
  };
}

export type MilestoneKind = "wins" | "run" | "days" | "goals" | "proof" | "return";

export type Milestone = {
  key: string;
  kind: MilestoneKind;
  title: string;
  /** What it took, in a few words. */
  detail: string;
  have: number;
  need: number;
  earned: boolean;
};

export type Record = {
  wins: number;
  bestRun: number;
  daysBanked: number;
  goalsFinished: number;
  photos: number;
  /** Times you came back after a week or more away. */
  comebacks: number;
};

const ladder = (
  kind: MilestoneKind,
  have: number,
  steps: [number, string, string][],
): Milestone[] =>
  steps.map(([need, title, detail]) => ({
    key: `${kind}:${need}`,
    kind,
    title,
    detail,
    have: Math.min(have, need),
    need,
    earned: have >= need,
  }));

export function milestonesFor(record: Record): Milestone[] {
  return [
    ...ladder("wins", record.wins, [
      [1, "First win", "One thing, written down"],
      [10, "Ten", "10 wins stacked"],
      [50, "Fifty", "50 wins stacked"],
      [100, "Century", "100 wins stacked"],
      [250, "250", "250 wins stacked"],
      [500, "500", "500 wins stacked"],
      [1000, "Thousand", "1,000 wins stacked"],
    ]),
    ...ladder("run", record.bestRun, [
      [3, "Three in a row", "A 3-day run"],
      [7, "Full week", "A 7-day run"],
      [14, "Fortnight", "A 14-day run"],
      [30, "Thirty", "A 30-day run"],
      [60, "Sixty", "A 60-day run"],
      [100, "Hundred", "A 100-day run"],
    ]),
    ...ladder("days", record.daysBanked, [
      [30, "30 days in", "Showed up on 30 days"],
      [100, "100 days in", "Showed up on 100 days"],
      [200, "200 days in", "Showed up on 200 days"],
      [365, "A year of days", "Showed up on 365 days"],
    ]),
    ...ladder("goals", record.goalsFinished, [
      [1, "Finisher", "A goal, finished"],
      [3, "Three done", "3 goals finished"],
      [5, "Five done", "5 goals finished"],
      [10, "Ten done", "10 goals finished"],
    ]),
    ...ladder("proof", record.photos, [
      [1, "Proof", "A win with a photo"],
      [5, "Album", "5 wins with photos"],
      [20, "Wall", "20 wins with photos"],
    ]),
    // The one that matters most on the day it is earned: stopping is common,
    // starting again is the skill.
    ...ladder("return", record.comebacks, [[1, "Came back", "Returned after a week away"]]),
  ];
}

/** The unearned milestones closest to done, nearest first. */
export function nextUp(milestones: Milestone[], count = 3): Milestone[] {
  // One per ladder: the next rung, not three rungs of the same ladder.
  const firstOpen = new Map<MilestoneKind, Milestone>();
  for (const milestone of milestones) {
    if (!milestone.earned && !firstOpen.has(milestone.kind)) firstOpen.set(milestone.kind, milestone);
  }
  return [...firstOpen.values()]
    .sort((a, b) => b.have / b.need - a.have / a.need)
    .slice(0, count);
}
