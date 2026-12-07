import { daysBetween, prevDay, recentDays } from "@/lib/calendar";

/**
 * The winning streak.
 *
 * Charlie Rocket's practice, and the whole of it: you are already on a
 * winning streak, and the work is noticing. A moment is a good thing that
 * happened — not a goal, not a task, nothing to finish, and not necessarily
 * anything you did. Wins elsewhere in this app are proof of work; these are
 * proof that life is better than a bad evening says it is.
 *
 * Nothing in here is allowed to render as a failure. The streak does not
 * break because today has not been written on yet, and a run that really has
 * lapsed hands over to the total, which cannot fall.
 */

export type Moment = {
  id: string;
  note: string;
  /** The day it happened, `YYYY-MM-DD` in the user's zone. */
  on: string;
  categoryName: string | null;
  categorySlot: number | null;
};

/** Day marks. Read off the best run ever, so none can be taken back. */
export const MOMENT_LADDER = [3, 7, 14, 30, 60, 100, 180, 365] as const;

/** How far back the breakdown of where the good comes from looks. */
export const SOURCE_WINDOW_DAYS = 90;

/** A moment has to be older than this before it can be handed back to you. */
const RESURFACE_AFTER_DAYS = 14;

export type MomentStats = {
  total: number;
  /**
   * Consecutive days back from today carrying at least one moment. A today
   * with nothing on it yet does NOT break it — the day is not over, and a
   * counter reading zero every morning would punish you for waking up early.
   */
  streak: number;
  /** Whether today is already on the board. */
  loggedToday: boolean;
  /** The longest run ever. Cannot go down, which is the point of it. */
  best: number;
  last30: number;
  prior30: number;
  /** Days carrying at least one moment, over the last 30. */
  activeLast30: number;
  /** Moments per day for the trailing 84 days, oldest first. */
  ribbon: { day: string; count: number }[];
  /**
   * Where the good came from, biggest first. Every life area is listed,
   * including the ones sitting on nothing: three months of no Adventure is
   * the most useful thing on that chart, and dropping empty bars would be
   * the one way to hide it.
   */
  sources: { name: string; slot: number | null; count: number }[];
  /** Newest first. */
  recent: Moment[];
  /** One from further back, worth being handed again. */
  resurfaced: Moment | null;
  /** Marks passed, and the next one with the distance left to it. */
  ladder: { reached: number[]; next: number | null; toGo: number };
};

/** The longest run of consecutive days in a set of days. */
export function longestRun(days: string[]): number {
  if (days.length === 0) return 0;
  const sorted = [...days].sort();
  let best = 1;
  let run = 1;
  for (let index = 1; index < sorted.length; index++) {
    run = daysBetween(sorted[index - 1], sorted[index]) === 1 ? run + 1 : 1;
    if (run > best) best = run;
  }
  return best;
}

/** Consecutive days up to today, counting back. Today may still be empty. */
export function streakOf(days: Set<string>, today: string): number {
  let streak = 0;
  let cursor = days.has(today) ? today : prevDay(today);
  while (days.has(cursor)) {
    streak++;
    cursor = prevDay(cursor);
  }
  return streak;
}

export function summariseMoments(
  moments: Moment[],
  today: string,
  areas: { name: string; color_slot: number }[] = [],
): MomentStats {
  const onDays = new Set(moments.map((moment) => moment.on));

  const last30Days = new Set(recentDays(today, 30));
  const prior30Days = new Set(recentDays(today, 60).slice(0, 30));
  const sourceWindow = new Set(recentDays(today, SOURCE_WINDOW_DAYS));

  const inLast30 = moments.filter((moment) => last30Days.has(moment.on));

  const perDay = new Map<string, number>();
  for (const moment of moments) perDay.set(moment.on, (perDay.get(moment.on) ?? 0) + 1);

  const bySource = new Map<string, { name: string; slot: number | null; count: number }>();
  for (const area of areas) {
    bySource.set(area.name, { name: area.name, slot: area.color_slot, count: 0 });
  }
  for (const moment of moments) {
    if (!sourceWindow.has(moment.on)) continue;
    const name = moment.categoryName ?? "Unsorted";
    const entry = bySource.get(name) ?? { name, slot: moment.categorySlot, count: 0 };
    entry.count++;
    bySource.set(name, entry);
  }
  // An "Unsorted" row only when something actually landed in it.
  if (bySource.get("Unsorted")?.count === 0) bySource.delete("Unsorted");

  const streak = streakOf(onDays, today);
  const best = Math.max(streak, longestRun([...onDays]));
  const next = MOMENT_LADDER.find((mark) => mark > streak) ?? null;

  const older = moments.filter(
    (moment) => daysBetween(moment.on, today) > RESURFACE_AFTER_DAYS,
  );

  return {
    total: moments.length,
    streak,
    loggedToday: onDays.has(today),
    best,
    last30: inLast30.length,
    prior30: moments.filter((moment) => prior30Days.has(moment.on)).length,
    activeLast30: new Set(inLast30.map((moment) => moment.on)).size,
    ribbon: recentDays(today, 84).map((day) => ({ day, count: perDay.get(day) ?? 0 })),
    sources: [...bySource.values()].sort((a, b) => b.count - a.count),
    recent: [...moments].sort((a, b) => b.on.localeCompare(a.on)),
    // Deterministic per day rather than per render, so it holds still under
    // you every time a server action revalidates the page.
    resurfaced: older.length === 0 ? null : older[Math.abs(hashOf(today)) % older.length],
    ladder: {
      reached: MOMENT_LADDER.filter((mark) => mark <= best),
      next,
      toGo: next === null ? 0 : next - streak,
    },
  };
}

function hashOf(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index++) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  return hash;
}
