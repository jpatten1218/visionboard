import { nextDay, weekStartOf } from "@/lib/calendar";

/**
 * The run. Deliberately not a streak in the usual sense.
 *
 * A counter that snaps to zero on the first missed day does more harm than no
 * counter at all — the research on broken streaks is blunt about it — and the
 * workbook's own rule is that a bad day still has a floor, not that there are
 * no bad days. So:
 *
 * - A day counts if you did *anything*: one tick is showing up.
 * - Every week carries two reserve days. A missed day spends one and the run
 *   carries on. Only a third miss in the same week ends it.
 * - Ending a run erases nothing. Days banked and the best run only ever grow,
 *   and they are what the app shows you when you come back.
 */
export const RESERVES_PER_WEEK = 2;

/** A gap longer than this, then activity, is a comeback worth marking. */
export const COMEBACK_AFTER_DAYS = 7;

export type Momentum = {
  /** Days shown up in the current run. Reserve days hold it; they don't add. */
  run: number;
  bestRun: number;
  /** Every day with at least one thing done. Never goes down. */
  daysBanked: number;
  /** Reserve days still unspent this week. */
  reservesLeft: number;
  doneToday: boolean;
  lastActiveOn: string | null;
  /** Whole days since anything was logged. Zero when today is active. */
  awayDays: number;
  /**
   * Past days the run was carried through without anything being done: days
   * a reserve was spent on, and days taken off on purpose.
   */
  reserveDays: Set<string>;
};

/**
 * @param restDays Days deliberately taken off — sick, travelling, resting.
 *   A rest day with nothing logged neither spends a reserve nor ends the
 *   run; it is simply not asked for. Anything done on one still counts.
 */
export function computeMomentum(
  activeDays: Set<string>,
  today: string,
  restDays: Set<string> = new Set(),
): Momentum {
  const past = [...activeDays].filter((day) => day <= today).sort();
  const first = past[0];
  const lastActiveOn = past.at(-1) ?? null;
  const doneToday = activeDays.has(today);

  let run = 0;
  let bestRun = 0;
  let week = "";
  let spent = 0;
  const reserveDays = new Set<string>();
  // Reserves marked during the current run only count if the run survives
  // them, so they are held here until the next active day confirms it.
  let pending: string[] = [];

  if (first) {
    for (let day = first; day <= today; day = nextDay(day)) {
      const thisWeek = weekStartOf(day);
      if (thisWeek !== week) {
        week = thisWeek;
        spent = 0;
      }

      if (activeDays.has(day)) {
        run += 1;
        bestRun = Math.max(bestRun, run);
        for (const held of pending) reserveDays.add(held);
        pending = [];
      } else if (day === today) {
        // Not a miss yet — the day isn't over.
      } else if (restDays.has(day)) {
        // Taken off on purpose. The run waits; nothing is spent.
        if (run > 0) pending.push(day);
      } else if (run > 0 && spent < RESERVES_PER_WEEK) {
        spent += 1;
        pending.push(day);
      } else {
        run = 0;
        pending = [];
      }
    }
  }

  // A run still standing on trailing reserves has earned them being shown.
  if (run > 0) for (const held of pending) reserveDays.add(held);

  const awayDays = lastActiveOn
    ? Math.max(0, Math.round((Date.parse(today) - Date.parse(lastActiveOn)) / 86_400_000))
    : 0;

  return {
    run,
    bestRun,
    daysBanked: past.length,
    reservesLeft: run > 0 ? RESERVES_PER_WEEK - spent : RESERVES_PER_WEEK,
    doneToday,
    lastActiveOn,
    awayDays,
    reserveDays,
  };
}

/**
 * How many times ticking resumed after more than a week of none. Counted
 * from the days something was actually ticked — not from wins written down
 * afterwards with an earlier date, which would make a first day look like a
 * return.
 */
export function countComebacks(tickDays: Iterable<string>, today: string): number {
  const days = [...new Set(tickDays)].filter((day) => day <= today).sort();
  let comebacks = 0;
  for (let index = 1; index < days.length; index++) {
    const gap = (Date.parse(days[index]) - Date.parse(days[index - 1])) / 86_400_000;
    if (gap > COMEBACK_AFTER_DAYS) comebacks += 1;
  }
  return comebacks;
}
