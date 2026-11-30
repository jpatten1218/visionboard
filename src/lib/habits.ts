import { daysBetween, recentDays, weekEndOf, weekStartOf } from "@/lib/calendar";
import type { HabitRow, HabitSlot } from "@/lib/database.types";

export const SLOT_LABEL: Record<HabitSlot, string> = {
  anytime: "Anytime",
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};

/** 0 = Sunday, matching `Date.getUTCDay()`. */
export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * "N times a week, any days" — what a workout actually is. Null when the
 * habit is tied to days instead.
 */
export function flexTarget(habit: { weekly_target?: number | null }): number | null {
  const target = habit.weekly_target ?? null;
  return target !== null && target >= 1 && target <= 6 ? target : null;
}

export function describeRepeat(
  habit: Pick<HabitRow, "repeat_kind" | "weekdays"> & { weekly_target?: number | null },
): string {
  const flex = flexTarget(habit);
  if (flex !== null) {
    return flex === 1 ? "Once a week" : flex === 2 ? "Twice a week" : `${flex} times a week`;
  }
  if (habit.repeat_kind === "daily") return "Every day";
  const days = [...habit.weekdays].sort((a, b) => a - b);
  if (days.length === 7) return "Every day";
  // Weekdays and weekends are worth naming rather than listing.
  if (days.length === 5 && days.every((day) => day >= 1 && day <= 5)) return "Weekdays";
  if (days.length === 2 && days.includes(0) && days.includes(6)) return "Weekends";
  return days.map((day) => DAY_NAMES[day]).join(", ");
}

/**
 * Which days a thing asks for, and from when. A habit satisfies this directly;
 * a non-negotiable is adapted into it, since the floor is daily by definition.
 */
export type Schedule = Pick<HabitRow, "repeat_kind" | "weekdays" | "started_on" | "ends_on"> & {
  weekly_target?: number | null;
};

/** A schedule plus the days you actually got — what every chart here reads. */
export type Trackable = Schedule & { loggedDates: string[] };

const inRange = (habit: Schedule, isoDate: string) =>
  isoDate >= habit.started_on && (!habit.ends_on || isoDate <= habit.ends_on);

/**
 * Whether the habit names this date as one of its days. A times-a-week habit
 * names none: it asks of the week, not the day — see `weekStanding`.
 */
export function isDueOn(habit: Schedule, isoDate: string): boolean {
  if (!inRange(habit, isoDate)) return false;
  if (flexTarget(habit) !== null) return false;
  if (habit.repeat_kind === "daily") return true;
  return habit.weekdays.includes(new Date(`${isoDate}T00:00:00Z`).getUTCDay());
}

/** Where a times-a-week habit stands on a given day of its week. */
export type WeekStanding = {
  /** Days done this week, up to and including the day. */
  done: number;
  target: number;
  doneToday: boolean;
  met: boolean;
  /** The target can still be reached in the days the week has left. */
  reachable: boolean;
  /**
   * The day is needed to still reach the target: as many left to do as days
   * left to do them in. Until then the habit is an offer, not an ask — which
   * is the difference between "three workouts a week" and "a workout every
   * day, failed four times".
   */
  needed: boolean;
};

export function weekStanding(
  habit: Schedule,
  metDays: ReadonlySet<string>,
  day: string,
  rest: ReadonlySet<string> = new Set(),
): WeekStanding | null {
  const target = flexTarget(habit);
  if (target === null) return null;

  const weekStart = weekStartOf(day);
  const weekEnd = weekEndOf(day);
  let before = 0;
  for (const met of metDays) if (met >= weekStart && met < day) before += 1;
  const doneToday = metDays.has(day);
  const done = before + (doneToday ? 1 : 0);
  // Days it can still happen on: from this one to Sunday, less any day off
  // and any day after the habit ends.
  let daysLeft = 0;
  for (let offset = 0; offset <= daysBetween(day, weekEnd); offset++) {
    const candidate = shift(day, offset);
    if (inRange(habit, candidate) && !rest.has(candidate)) daysLeft += 1;
  }

  return {
    done,
    target,
    doneToday,
    met: done >= target,
    reachable: target - before <= daysLeft,
    needed:
      inRange(habit, day) &&
      // A habit added mid-week is not owed a full week's worth by Sunday.
      habit.started_on <= weekStart &&
      !rest.has(day) &&
      before < target &&
      daysLeft > 0 &&
      target - before >= daysLeft,
  };
}

/**
 * Whether the day's score counts this habit at all. A day-tied habit counts
 * on its days. A times-a-week habit counts when the day was needed, or when
 * it was done anyway — so doing one early can only ever help.
 */
export function askedOn(
  habit: Schedule,
  metDays: ReadonlySet<string>,
  day: string,
  rest: ReadonlySet<string> = new Set(),
): boolean {
  const standing = weekStanding(habit, metDays, day, rest);
  if (standing) return standing.needed || standing.doneToday;
  return isDueOn(habit, day);
}

/**
 * What an item's history comes to. Everything here is a count of something
 * that happened; there is no streak to break and no tally of misses.
 */
export type ItemRecord = {
  /** Days it was done, all time. */
  days: number;
  /** This week so far, against what the week asks. */
  week: { done: number; target: number };
  /** The last seven days, oldest first. */
  last7: { day: string; met: boolean; asked: boolean }[];
  /** The most days done in any one week. */
  bestWeek: number;
  /** The last twelve weeks, oldest first, the current one last. */
  weeks: { start: string; done: number; target: number }[];
};

export function recordOf(
  habit: Schedule,
  metDays: ReadonlySet<string>,
  today: string,
  rest: ReadonlySet<string> = new Set(),
): ItemRecord {
  const flex = flexTarget(habit);

  const perWeek = new Map<string, number>();
  for (const day of metDays) {
    const start = weekStartOf(day);
    perWeek.set(start, (perWeek.get(start) ?? 0) + 1);
  }

  /** What a week asks: the target, or the days the schedule names in it. */
  const targetOf = (weekStart: string) => {
    if (flex !== null) return flex;
    let asked = 0;
    for (let offset = 0; offset < 7; offset++) {
      if (isDueOn(habit, shift(weekStart, offset))) asked += 1;
    }
    return asked;
  };

  const thisWeek = weekStartOf(today);
  const weeks = Array.from({ length: 12 }, (_, index) => {
    const start = shift(thisWeek, (index - 11) * 7);
    return { start, done: perWeek.get(start) ?? 0, target: targetOf(start) };
  });

  return {
    days: metDays.size,
    week: { done: perWeek.get(thisWeek) ?? 0, target: targetOf(thisWeek) },
    last7: recentDays(today, 7).map((day) => ({
      day,
      met: metDays.has(day),
      asked: askedOn(habit, metDays, day, rest) && !rest.has(day),
    })),
    bestWeek: Math.max(0, ...perWeek.values()),
    weeks,
  };
}

function shift(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
