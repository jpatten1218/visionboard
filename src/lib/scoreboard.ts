import "server-only";

import { localDateOf, recentDays, todayIn } from "@/lib/dates";
import type {
  EvidenceEntryRow,
  GoalCompletionRow,
  GoalRow,
  HabitLogRow,
  HabitRow,
} from "@/lib/database.types";
import { isDueOn } from "@/lib/habits";
import { levelFor, milestonesFor, type Level, type Milestone } from "@/lib/milestones";
import { computeMomentum, type Momentum } from "@/lib/momentum";
import { supabaseAdmin } from "@/lib/supabase";

/** PostgREST caps a response at a thousand rows; history outgrows that. */
const PAGE = 1000;

function fail(context: string, error: { message: string } | null): never | void {
  if (error) throw new Error(`${context}: ${error.message}`);
}

/** Every row of a query, fetched a page at a time. */
async function allRows<T>(
  context: string,
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    fail(context, error);
    const batch = (data ?? []) as T[];
    rows.push(...batch);
    if (batch.length < PAGE) return rows;
  }
}

type Completion = Pick<GoalCompletionRow, "goal_id" | "completed_on">;
type Log = Pick<HabitLogRow, "habit_id" | "logged_on" | "count">;
type Win = Pick<EvidenceEntryRow, "happened_on" | "image_path">;
type GoalBit = Pick<
  GoalRow,
  "id" | "created_at" | "one_off_on" | "status" | "tier" | "completed_at" | "completion_image_path"
>;

/**
 * Every dated thing the app records, as lightly as it can be fetched. Lists
 * elsewhere are capped; anything that counts or draws history reads from
 * here, so a total is the real total however long the record gets.
 */
async function loadHistory() {
  const db = supabaseAdmin();
  const [completions, logs, goalsResult, habitsResult, wins] = await Promise.all([
    allRows<Completion>("Loading logged days", (from, to) =>
      db
        .from("goal_completions")
        .select("goal_id, completed_on")
        .order("completed_on")
        .range(from, to),
    ),
    allRows<Log>("Loading habit logs", (from, to) =>
      db.from("habit_logs").select("habit_id, logged_on, count").order("logged_on").range(from, to),
    ),
    db
      .from("goals")
      .select("id, created_at, one_off_on, status, tier, completed_at, completion_image_path")
      .neq("tier", "universal"),
    db.from("habits").select("*"),
    allRows<Win>("Loading wins", (from, to) =>
      db
        .from("evidence_entries")
        .select("happened_on, image_path")
        .order("happened_on")
        .range(from, to),
    ),
  ]);
  fail("Loading goals", goalsResult.error);
  fail("Loading habits", habitsResult.error);

  return {
    completions,
    logs,
    wins,
    goals: (goalsResult.data ?? []) as GoalBit[],
    habits: (habitsResult.data ?? []) as HabitRow[],
  };
}

type History = Awaited<ReturnType<typeof loadHistory>>;

/** Days on which anything at all was done. */
function activeDaysOf(history: History, timeZone: string): Set<string> {
  const days = new Set<string>();
  for (const completion of history.completions) days.add(completion.completed_on);
  for (const log of history.logs) if (log.count > 0) days.add(log.logged_on);
  for (const win of history.wins) days.add(win.happened_on);
  for (const goal of history.goals) {
    if (goal.completed_at) days.add(localDateOf(goal.completed_at, timeZone));
  }
  return days;
}

export type DayDot = {
  day: string;
  /** Floor items and due habits that day, and how many were met. */
  asked: number;
  closed: number;
  /** Anything at all was done. */
  active: boolean;
  /** A missed day the run was carried through. */
  reserve: boolean;
};

function stripOf(
  history: History,
  momentum: Momentum,
  activeDays: Set<string>,
  today: string,
  timeZone: string,
  days: number,
): DayDot[] {
  const floor = history.goals
    .filter((goal) => goal.tier === "atomic" && goal.status === "active" && goal.one_off_on === null)
    .map((goal) => ({ id: goal.id, since: localDateOf(goal.created_at, timeZone) }));
  const liveHabits = history.habits.filter((habit) => habit.archived_at === null);

  const doneFloor = new Set(history.completions.map((row) => `${row.goal_id}|${row.completed_on}`));
  const reps = new Map(history.logs.map((row) => [`${row.habit_id}|${row.logged_on}`, row.count]));

  return recentDays(today, days).map((day) => {
    const floorAsked = floor.filter((goal) => goal.since <= day);
    const habitsAsked = liveHabits.filter((habit) => isDueOn(habit, day));
    const closed =
      floorAsked.filter((goal) => doneFloor.has(`${goal.id}|${day}`)).length +
      habitsAsked.filter((habit) => (reps.get(`${habit.id}|${day}`) ?? 0) >= habit.target_per_day)
        .length;
    return {
      day,
      asked: floorAsked.length + habitsAsked.length,
      closed,
      active: activeDays.has(day),
      reserve: momentum.reserveDays.has(day),
    };
  });
}

export type MomentumBoard = Momentum & {
  /** The last `stripDays` days, oldest first, ending today. */
  strip: DayDot[];
};

/**
 * Where you stand across days rather than within one: the run, what is
 * banked, and a strip of recent days.
 */
export async function getMomentum(timeZone: string, stripDays = 14): Promise<MomentumBoard> {
  const today = todayIn(timeZone);
  const history = await loadHistory();
  const activeDays = activeDaysOf(history, timeZone);
  const momentum = computeMomentum(activeDays, today);
  return { ...momentum, strip: stripOf(history, momentum, activeDays, today, timeZone, stripDays) };
}

export type Scoreboard = {
  momentum: Momentum;
  /** Every win, ever. Not capped. */
  wins: number;
  last30: number;
  prior30: number;
  level: Level;
  milestones: Milestone[];
  /** Wins per day over the trailing weeks, oldest first, ending today. */
  heat: { day: string; count: number; reserve: boolean }[];
  goalsFinished: number;
  stepsFinished: number;
};

/** How far back the heatmap reaches. Seventeen weeks is one phone-width. */
export const HEAT_DAYS = 17 * 7;

/**
 * The record, counted in full. A win is one of four things: a goal or step
 * finished, a non-negotiable ticked, a habit's day met, or something written
 * down by hand.
 */
export async function getScoreboard(timeZone: string): Promise<Scoreboard> {
  const today = todayIn(timeZone);
  const history = await loadHistory();
  const activeDays = activeDaysOf(history, timeZone);
  const momentum = computeMomentum(activeDays, today);

  const targets = new Map(history.habits.map((habit) => [habit.id, habit.target_per_day]));
  const perDay = new Map<string, number>();
  const bump = (day: string) => perDay.set(day, (perDay.get(day) ?? 0) + 1);

  for (const completion of history.completions) bump(completion.completed_on);
  for (const log of history.logs) {
    const target = targets.get(log.habit_id);
    if (target !== undefined && log.count >= target) bump(log.logged_on);
  }
  for (const win of history.wins) bump(win.happened_on);
  const finished = history.goals.filter((goal) => goal.status === "done" && goal.completed_at);
  for (const goal of finished) bump(localDateOf(goal.completed_at!, timeZone));

  const wins = [...perDay.values()].reduce((sum, count) => sum + count, 0);
  const sumOver = (days: string[]) => days.reduce((sum, day) => sum + (perDay.get(day) ?? 0), 0);
  const sixty = recentDays(today, 60);

  const goalsFinished = finished.filter((goal) => goal.tier === "macro").length;
  const photos =
    history.wins.filter((win) => win.image_path).length +
    history.goals.filter((goal) => goal.completion_image_path).length;

  return {
    momentum,
    wins,
    last30: sumOver(sixty.slice(30)),
    prior30: sumOver(sixty.slice(0, 30)),
    level: levelFor(wins),
    milestones: milestonesFor({
      wins,
      bestRun: momentum.bestRun,
      daysBanked: momentum.daysBanked,
      goalsFinished,
      photos,
      comebacks: momentum.comebacks,
    }),
    heat: recentDays(today, HEAT_DAYS).map((day) => ({
      day,
      count: perDay.get(day) ?? 0,
      reserve: momentum.reserveDays.has(day),
    })),
    goalsFinished,
    stepsFinished: finished.length - goalsFinished,
  };
}
