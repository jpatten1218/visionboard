/**
 * The game layer, kept honest.
 *
 * Nothing here is awarded for tapping and nothing is random. A level is a
 * count of wins — things finished and things written down, never daily
 * ticks; a milestone is a fact about the
 * record. They exist to make progress legible — which is the part of
 * gamification the evidence supports — not to pay for behaviour.
 */

/**
 * Wins needed to reach each level. Level 1 starts at zero. A win is a step or
 * goal finished, or something written down — not a daily tick — so the
 * numbers are the size of things actually done: three, then a handful more,
 * then steadily further apart.
 */
export const LEVEL_THRESHOLDS = [
  0, 3, 8, 15, 25, 40, 60, 85, 115, 150, 200, 260, 330, 410, 500, 650, 800, 1000, 1300,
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

export type MilestoneKind = "run" | "days" | "goals" | "proof" | "return" | "notice";

export type Milestone = {
  key: string;
  kind: MilestoneKind;
  title: string;
  /** What it took, in a few words. */
  detail: string;
  have: number;
  need: number;
  earned: boolean;
  /** The day it was reached, where the record can say. */
  earnedOn?: string;
};

export type Record = {
  wins: number;
  bestRun: number;
  daysBanked: number;
  goalsFinished: number;
  photos: number;
  /** Times you came back after a week or more away. */
  comebacks: number;
  /** The best run of consecutive days on the winning streak. */
  bestNoticed?: number;
  /**
   * The dates behind three of the counts, oldest first: days anything was
   * done, goals finished, wins with a photo. With them a badge can say when
   * it was earned — the Nth date is the day the Nth one happened.
   */
  dates?: { days: string[]; goals: string[]; photos: string[] };
};

const ladder = (
  kind: MilestoneKind,
  have: number,
  steps: [number, string, string][],
  dates: string[] = [],
): Milestone[] =>
  steps.map(([need, title, detail]) => ({
    key: `${kind}:${need}`,
    kind,
    title,
    detail,
    have: Math.min(have, need),
    need,
    earned: have >= need,
    earnedOn: have >= need ? dates[need - 1] : undefined,
  }));

export function milestonesFor(record: Record): Milestone[] {
  return [
    // No ladder for the count of wins: the level already is one, and two
    // ladders up the same number is one thing said twice.
    ...ladder("run", record.bestRun, [
      [3, "Three in a row", "A 3-day run"],
      [7, "Full week", "A 7-day run"],
      [14, "Fortnight", "A 14-day run"],
      [30, "Thirty", "A 30-day run"],
      [60, "Sixty", "A 60-day run"],
      [100, "Hundred", "A 100-day run"],
    ]),
    ...ladder(
      "days",
      record.daysBanked,
      [
        [30, "30 days in", "Showed up on 30 days"],
        [100, "100 days in", "Showed up on 100 days"],
        [200, "200 days in", "Showed up on 200 days"],
        [365, "A year of days", "Showed up on 365 days"],
      ],
      record.dates?.days,
    ),
    ...ladder(
      "goals",
      record.goalsFinished,
      [
        [1, "Finisher", "A goal, finished"],
        [3, "Three done", "3 goals finished"],
        [5, "Five done", "5 goals finished"],
        [10, "Ten done", "10 goals finished"],
      ],
      record.dates?.goals,
    ),
    ...ladder(
      "proof",
      record.photos,
      [
        [1, "Proof", "A win with a photo"],
        [5, "Album", "5 wins with photos"],
        [20, "Wall", "20 wins with photos"],
      ],
      record.dates?.photos,
    ),
    // The winning streak: days in a row with a good thing written down.
    // Separate from the run, which counts days you did something.
    ...ladder("notice", record.bestNoticed ?? 0, [
      [7, "A week of good", "7 days noticing"],
      [30, "A month of good", "30 days noticing"],
      [100, "A hundred days of good", "100 days noticing"],
    ]),
    // The one that matters most on the day it is earned: stopping is common,
    // starting again is the skill.
    ...ladder("return", record.comebacks, [[1, "Came back", "Returned after a week away"]]),
  ];
}
