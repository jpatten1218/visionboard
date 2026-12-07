import "server-only";

import { cache } from "react";

import { localDateOf, nextDay, recentDays, todayIn, weekStartOf } from "@/lib/dates";
import type {
  WeeklyReviewRow,
  EvidenceEntryRow,
  GoalCompletionRow,
  GoalRow,
  HabitLogRow,
  HabitRow,
} from "@/lib/database.types";
import { askedOn, flexTarget, isDueOn } from "@/lib/habits";
import { levelFor, milestonesFor, type Level, type Milestone } from "@/lib/milestones";
import { computeMomentum, countComebacks, type Momentum } from "@/lib/momentum";
import { longestRun } from "@/lib/moments";
import { allRows } from "@/lib/paging";
import { getHabitLogs } from "@/lib/queries";
import { PAUSES_KEY, activePause, parsePauses, restDaysOf, type Pause } from "@/lib/pause";
import {
  PAST_SEASONS_KEY,
  SEASON_KEY,
  SEASON_WEEKS,
  parsePastSeasons,
  parseSeason,
  seasonStanding,
  type PastSeason,
  type Season,
  type SeasonStanding,
} from "@/lib/season";
import { IMAGE_BUCKET, supabaseAdmin } from "@/lib/supabase";

function fail(context: string, error: { message: string } | null): never | void {
  if (error) throw new Error(`${context}: ${error.message}`);
}

type Completion = Pick<GoalCompletionRow, "goal_id" | "completed_on">;
type Log = Pick<HabitLogRow, "habit_id" | "logged_on" | "count">;
type Win = Pick<EvidenceEntryRow, "title" | "happened_on" | "image_path">;
type GoalBit = Pick<
  GoalRow,
  | "id"
  | "title"
  | "created_at"
  | "one_off_on"
  | "status"
  | "tier"
  | "completed_at"
  | "completion_image_path"
  | "committed_week"
  | "floor"
>;

/**
 * Every dated thing the app records, as lightly as it can be fetched. Lists
 * elsewhere are capped; anything that counts or draws history reads from
 * here, so a total is the real total however long the record gets.
 *
 * Cached for the length of one request: a page that shows the run and the
 * weekly review reads the history once, not twice.
 */
const loadHistory = cache(async function loadHistory() {
  const db = supabaseAdmin();
  const [completions, logs, goalsResult, habitsResult, wins, pausesResult, moments] =
    await Promise.all([
    allRows<Completion>("Loading logged days", (from, to) =>
      db
        .from("goal_completions")
        .select("goal_id, completed_on")
        .order("completed_on")
        .order("id")
        .range(from, to),
    ),
    // Shared with the rest of the request, and turned oldest-first, which
    // is the order everything here was written for.
    getHabitLogs().then((rows): Log[] => [...rows].reverse()),
    db
      .from("goals")
      .select(
        "id, title, created_at, one_off_on, status, tier, completed_at, completion_image_path, committed_week, floor",
      )
      .neq("tier", "universal"),
    db.from("habits").select("*"),
    allRows<Win>("Loading wins", (from, to) =>
      db
        .from("evidence_entries")
        .select("title, happened_on, image_path")
        .order("happened_on")
        .order("id")
        .range(from, to),
    ),
    db.from("journal_entries").select("response").eq("prompt_key", PAUSES_KEY).maybeSingle(),
    // Only the days, which is all the streak ladder needs; the notes
    // themselves are read by the winning-streak screen.
    allRows<{ happened_on: string }>("Loading the winning streak", (from, to) =>
      db.from("moments").select("happened_on").order("happened_on").order("id").range(from, to),
    ),
  ]);
  fail("Loading goals", goalsResult.error);
  fail("Loading habits", habitsResult.error);
  fail("Loading pauses", pausesResult.error);

  return {
    completions,
    logs,
    wins,
    goals: (goalsResult.data ?? []) as GoalBit[],
    habits: (habitsResult.data ?? []) as HabitRow[],
    pauses: parsePauses(pausesResult.data?.response),
    momentDays: new Set(moments.map((moment) => moment.happened_on)),
  };
});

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
  /** A missed day the run was carried through by a reserve. */
  reserve: boolean;
  /** A day taken off on purpose. */
  rest: boolean;
};

function stripOf(
  history: History,
  momentum: Momentum,
  activeDays: Set<string>,
  timeZone: string,
  days: string[],
): DayDot[] {
  const rest = restDaysOf(history.pauses);
  const floor = history.goals
    .filter(
      (goal) => goal.tier === "atomic" && goal.status === "active" && goal.one_off_on === null,
    )
    .map((goal) => ({ id: goal.id, since: localDateOf(goal.created_at, timeZone) }));
  const liveHabits = history.habits.filter((habit) => habit.archived_at === null);

  const doneFloor = new Set(history.completions.map((row) => `${row.goal_id}|${row.completed_on}`));
  const reps = new Map(history.logs.map((row) => [`${row.habit_id}|${row.logged_on}`, row.count]));
  // The days each habit was met — what a times-a-week habit is judged on.
  const targets = new Map(liveHabits.map((habit) => [habit.id, habit.target_per_day]));
  const metByHabit = new Map<string, Set<string>>();
  for (const row of history.logs) {
    if (row.count < (targets.get(row.habit_id) ?? Infinity)) continue;
    const days = metByHabit.get(row.habit_id) ?? new Set<string>();
    days.add(row.logged_on);
    metByHabit.set(row.habit_id, days);
  }
  const none = new Set<string>();

  return days.map((day) => {
    const floorAsked = floor.filter((goal) => goal.since <= day);
    const habitsAsked = liveHabits.filter((habit) =>
      askedOn(habit, metByHabit.get(habit.id) ?? none, day, rest),
    );
    const closed =
      floorAsked.filter((goal) => doneFloor.has(`${goal.id}|${day}`)).length +
      habitsAsked.filter((habit) => (reps.get(`${habit.id}|${day}`) ?? 0) >= habit.target_per_day)
        .length;
    // A paused day is not asked for. Whatever was done on one still counts
    // in full, so it can only ever help the week's score.
    const paused = rest.has(day);
    return {
      day,
      asked: paused ? closed : floorAsked.length + habitsAsked.length,
      closed,
      active: activeDays.has(day),
      reserve: momentum.reserveDays.has(day) && !paused,
      rest: paused,
    };
  });
}

export type MomentumBoard = Momentum & {
  /** The last `stripDays` days, oldest first, ending today. */
  strip: DayDot[];
  /** Yesterday was taken off on purpose, so nothing on it was "skipped". */
  restedYesterday: boolean;
  /** The pause covering today, if one is running. */
  pause: Pause | null;
};

/**
 * Where you stand across days rather than within one: the run, what is
 * banked, and a strip of recent days.
 */
export async function getMomentum(timeZone: string, stripDays = 14): Promise<MomentumBoard> {
  const today = todayIn(timeZone);
  const history = await loadHistory();
  const activeDays = activeDaysOf(history, timeZone);
  const momentum = computeMomentum(activeDays, today, restDaysOf(history.pauses));
  return {
    ...momentum,
    strip: stripOf(history, momentum, activeDays, timeZone, recentDays(today, stripDays)),
    pause: activePause(history.pauses, today),
    restedYesterday: restDaysOf(history.pauses).has(recentDays(today, 2)[0]),
  };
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
 * The record, counted in full — and counted as two different things.
 *
 * A **win** is something that moved a goal or was worth writing down: a goal
 * or step finished, or a win written by hand. Wins are what the level
 * climbs on. A **daily tick** — a floor item, a habit's day — is showing up:
 * it makes the day count, feeds the run and fills the heatmap, but it is not
 * a win, because a level that rises with every tap is a reward for tapping.
 */
export async function getScoreboard(timeZone: string): Promise<Scoreboard> {
  const today = todayIn(timeZone);
  const history = await loadHistory();
  const activeDays = activeDaysOf(history, timeZone);
  const momentum = computeMomentum(activeDays, today, restDaysOf(history.pauses));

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

  // Wins, by the day they happened: finished and written, nothing else.
  const winsOn = new Map<string, number>();
  const stack = (day: string) => winsOn.set(day, (winsOn.get(day) ?? 0) + 1);
  for (const win of history.wins) stack(win.happened_on);
  for (const goal of finished) stack(localDateOf(goal.completed_at!, timeZone));

  const wins = history.wins.length + finished.length;
  const sumOver = (days: string[]) => days.reduce((sum, day) => sum + (winsOn.get(day) ?? 0), 0);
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
      bestNoticed: longestRun([...history.momentDays]),
      comebacks: countComebacks(
        [
          ...history.completions.map((row) => row.completed_on),
          ...history.logs.filter((row) => row.count > 0).map((row) => row.logged_on),
        ],
        today,
      ),
      dates: {
        days: [...activeDays].sort(),
        goals: finished
          .filter((goal) => goal.tier === "macro")
          .map((goal) => localDateOf(goal.completed_at!, timeZone))
          .sort(),
        photos: [
          ...history.wins.filter((win) => win.image_path).map((win) => win.happened_on),
          ...history.goals
            .filter((goal) => goal.completion_image_path && goal.completed_at)
            .map((goal) => localDateOf(goal.completed_at!, timeZone)),
        ].sort(),
      },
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

/** 12 Week Year's lines: 85% is executing; 65% is still in the game. */
export const EXECUTING_AT = 85;
export const IN_THE_GAME_AT = 65;

export type WeekReview = {
  weekStart: string;
  weekEnd: string;
  /** True when the week under review is the one still running. */
  current: boolean;
  /** Monday to Sunday, or to today if the week is not over. */
  days: DayDot[];
  asked: number;
  closed: number;
  /** closed / asked, as a whole percentage. Null when nothing was asked. */
  score: number | null;
  shownUp: number;
  /** Named things that happened: steps finished and wins written down. */
  highlights: string[];
  /** Everything counted as a win that week. */
  winCount: number;
  review: WeeklyReviewRow | null;
  /**
   * Daily items that mostly did not happen this week — at most two, worst
   * first. Each is worth one question: keep it, make it smaller, or let go.
   */
  slipping: Slipping[];
  /** What was committed to for this week, and whether each was done. */
  kept: { id: string; title: string; done: boolean }[];
  /** The Monday the review plans for: the week after the one it closes. */
  planWeek: string;
  /** Steps already committed to for that week, finished ones included. */
  planned: { id: string; title: string; done: boolean }[];
  /**
   * The rule written when last week was closed — "when X, I will Y" — which
   * is the one this week is being run on.
   */
  rule: string | null;
  /** Earlier reviews, newest first. */
  past: WeeklyReviewRow[];
  /** Whether a review is waiting to be done. */
  due: boolean;
};

/** Everything that counted as a win on the days `within` accepts. */
function winsIn(history: History, timeZone: string, within: (day: string) => boolean) {
  const finished = history.goals.filter(
    (goal) =>
      goal.status === "done" &&
      goal.completed_at &&
      within(localDateOf(goal.completed_at, timeZone)),
  );
  const written = history.wins.filter((win) => within(win.happened_on));
  const targets = new Map(history.habits.map((habit) => [habit.id, habit.target_per_day]));
  return {
    finished,
    written,
    // Wins are what was finished and what was written down.
    count: finished.length + written.length,
    // Showing up, counted apart: daily items done.
    ticks:
      history.completions.filter((row) => within(row.completed_on)).length +
      history.logs.filter(
        (row) => within(row.logged_on) && row.count >= (targets.get(row.habit_id) ?? Infinity),
      ).length,
  };
}

/** One week of a season. A closed review is what stamps it. */
export type SeasonWeek = {
  start: string;
  /** Its review was closed. */
  reviewed: boolean;
  /** The score it was closed on. */
  score: number | null;
  commitmentsKept: number;
  commitmentsMade: number;
  /** Days in it on which anything was done. */
  daysShownUp: number;
};

export type SeasonReport = {
  season: Season;
  standing: SeasonStanding;
  /** What the season has held so far. */
  wins: number;
  daysShownUp: number;
  reviewsClosed: number;
  commitmentsKept: number;
  commitmentsMade: number;
  /** Goals finished inside it. */
  finished: string[];
  /** The twelve weeks, in order: what each one has stamped on the season. */
  weeks: SeasonWeek[];
  /** Seasons already closed, newest first. */
  past: PastSeason[];
};

/**
 * The season running now and what it has come to — or null when none has
 * been started. Everything is counted from the record, so it is as true on
 * the last day as on the first.
 */
export async function getSeasonReport(timeZone: string): Promise<SeasonReport | null> {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("journal_entries")
    .select("prompt_key, response")
    .in("prompt_key", [SEASON_KEY, PAST_SEASONS_KEY]);
  fail("Loading the season", error);
  const stored = new Map((data ?? []).map((row) => [row.prompt_key, row.response]));
  const season = parseSeason(stored.get(SEASON_KEY));
  if (!season) return null;

  const today = todayIn(timeZone);
  const standing = seasonStanding(season, today);
  const within = (day: string) => day >= season.start && day <= standing.end && day <= today;

  const [history, reviews] = await Promise.all([
    loadHistory(),
    db
      .from("weekly_reviews")
      .select("week_start, consistency_pct")
      .gte("week_start", season.start)
      .lte("week_start", standing.end),
  ]);
  fail("Loading the season's reviews", reviews.error);

  const active = activeDaysOf(history, timeZone);
  const committed = history.goals.filter(
    (goal) =>
      goal.committed_week !== null &&
      goal.committed_week >= season.start &&
      goal.committed_week <= standing.end &&
      goal.status !== "archived",
  );

  return {
    season,
    standing,
    wins: winsIn(history, timeZone, within).count,
    daysShownUp: [...active].filter(within).length,
    reviewsClosed: (reviews.data ?? []).length,
    commitmentsKept: committed.filter((goal) => goal.status === "done").length,
    commitmentsMade: committed.length,
    weeks: Array.from({ length: SEASON_WEEKS }, (_, index) => {
      const date = new Date(`${season.start}T00:00:00Z`);
      date.setUTCDate(date.getUTCDate() + index * 7);
      const start = date.toISOString().slice(0, 10);
      const review = (
        (reviews.data ?? []) as Pick<WeeklyReviewRow, "week_start" | "consistency_pct">[]
      ).find((row) => row.week_start === start);
      const made = committed.filter((goal) => goal.committed_week === start);
      const last = new Date(date);
      last.setUTCDate(last.getUTCDate() + 6);
      const end = last.toISOString().slice(0, 10);
      return {
        start,
        daysShownUp: [...active].filter((day) => day >= start && day <= end).length,
        reviewed: review !== undefined,
        score: review?.consistency_pct ?? null,
        commitmentsKept: made.filter((goal) => goal.status === "done").length,
        commitmentsMade: made.length,
      };
    }),
    finished: history.goals
      .filter(
        (goal) =>
          goal.tier === "macro" &&
          goal.status === "done" &&
          goal.completed_at &&
          within(localDateOf(goal.completed_at, timeZone)),
      )
      .map((goal) => goal.title),
    past: parsePastSeasons(stored.get(PAST_SEASONS_KEY)).reverse(),
  };
}

export type Slipping = {
  kind: "floor" | "habit";
  id: string;
  title: string;
  done: number;
  /** Days it was asked, or the week's target for a times-a-week habit. */
  asked: number;
  /** A floor item's bad-day version, if it has one. */
  small: string | null;
  /** A times-a-week habit's current target. */
  weekly: number | null;
};

/** A daily item has slipped when it was missed this many more times than done. */
const SLIPPED_BY = 5;

/**
 * The week a review should look at. On Saturday and Sunday that is the week
 * ending now. Early in the following week it is still the week just gone, for
 * as long as that week has no review — a review skipped on Sunday can be done
 * on Monday without the numbers having moved on.
 */
export async function getWeekReview(timeZone: string, week?: string): Promise<WeekReview> {
  const db = supabaseAdmin();
  const today = todayIn(timeZone);
  const thisWeek = weekStartOf(today);
  const lastWeek = weekStartOf(recentDays(thisWeek, 2)[0]);
  // 0 = Monday … 6 = Sunday.
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;

  const [history, reviewsResult] = await Promise.all([
    loadHistory(),
    db.from("weekly_reviews").select("*").order("week_start", { ascending: false }).limit(12),
  ]);
  fail("Loading weekly reviews", reviewsResult.error);
  const reviews = (reviewsResult.data ?? []) as WeeklyReviewRow[];
  const reviewed = (week: string) => reviews.find((row) => row.week_start === week) ?? null;

  const activeDays = activeDaysOf(history, timeZone);
  const lastWeekEnd = recentDays(thisWeek, 2)[0];
  const lastWeekActive = [...activeDays].some((day) => day >= lastWeek && day <= lastWeekEnd);
  // Early in the week, an unreviewed last week is still the one to close —
  // but only if something happened in it. An empty week is not owed a review.
  const lookBack = weekday <= 2 && !reviewed(lastWeek) && lastWeekActive;
  // A named week wins, so that the week just closed can still be looked at
  // (and shared) after closing it has moved the default on to the next.
  const named =
    week &&
    /^\d{4}-\d{2}-\d{2}$/.test(week) &&
    // A well-shaped string can still name no day ("2026-13-45").
    !Number.isNaN(Date.parse(`${week}T00:00:00Z`)) &&
    weekStartOf(week) === week &&
    week <= thisWeek
      ? week
      : null;
  const weekStart = named ?? (lookBack ? lastWeek : thisWeek);

  const allDays: string[] = [];
  for (let day = weekStart; allDays.length < 7; day = nextDay(day)) allDays.push(day);
  const weekDays = allDays.filter((day) => day <= today);
  const weekEnd = allDays[6];

  const momentum = computeMomentum(activeDays, today, restDaysOf(history.pauses));
  const days = stripOf(history, momentum, activeDays, timeZone, weekDays);

  const asked = days.reduce((sum, day) => sum + day.asked, 0);
  const closed = days.reduce((sum, day) => sum + day.closed, 0);
  const inWeek = (day: string) => day >= weekStart && day <= weekEnd;

  const { finished, written, count: winCount } = winsIn(history, timeZone, inWeek);

  const review = reviewed(weekStart);
  const planWeek = nextDay(weekEnd);

  // What kept not happening. Only a whole week is judged — all seven days
  // in — only on days that were asked for, and never a paused day. A week
  // still running, or one spent resting, has nothing to answer for.
  const rest = restDaysOf(history.pauses);
  const judged = weekDays.length === 7 ? weekDays.filter((day) => !rest.has(day)) : [];
  const floorDone = new Set(history.completions.map((row) => `${row.goal_id}|${row.completed_on}`));
  const perDay = new Map(history.habits.map((habit) => [habit.id, habit.target_per_day]));
  const metByHabit = new Map<string, Set<string>>();
  for (const row of history.logs) {
    if (row.count < (perDay.get(row.habit_id) ?? Infinity)) continue;
    const met = metByHabit.get(row.habit_id) ?? new Set<string>();
    met.add(row.logged_on);
    metByHabit.set(row.habit_id, met);
  }
  const none = new Set<string>();
  const slipping: Slipping[] =
    judged.length === 0
      ? []
      : [
          ...history.goals
            .filter(
              (goal) =>
                goal.tier === "atomic" && goal.status === "active" && goal.one_off_on === null,
            )
            .map((goal): Slipping => {
              const days = judged.filter((day) => localDateOf(goal.created_at, timeZone) <= day);
              return {
                kind: "floor",
                id: goal.id,
                title: goal.title,
                done: days.filter((day) => floorDone.has(`${goal.id}|${day}`)).length,
                asked: days.length,
                small: goal.floor,
                weekly: null,
              };
            }),
          ...history.habits
            .filter(
              (habit) =>
                habit.archived_at === null &&
                habit.started_on <= weekStart &&
                // One that stopped during the week was not asked for all of it.
                (habit.ends_on === null || habit.ends_on >= weekEnd),
            )
            .map((habit): Slipping => {
              const met = metByHabit.get(habit.id) ?? none;
              const flex = flexTarget(habit);
              const days = judged.filter((day) => (flex === null ? isDueOn(habit, day) : true));
              return {
                kind: "habit",
                id: habit.id,
                title: habit.name,
                done: days.filter((day) => met.has(day)).length,
                asked: flex ?? days.length,
                small: null,
                weekly: flex,
              };
            }),
        ]
          .filter((item) =>
            item.weekly === null
              ? item.asked - item.done >= SLIPPED_BY
              : // A times-a-week habit has slipped when it did not happen at all.
                item.weekly >= 2 && item.done === 0,
          )
          .sort((a, b) => b.asked - b.done - (a.asked - a.done))
          .slice(0, 2);
  // Worth prompting for at the weekend, or early the next week if it was
  // missed — but only for a week in which something actually happened.
  const due = review === null && (lookBack || weekday >= 5) && days.some((day) => day.active);

  return {
    weekStart,
    weekEnd,
    current: weekStart === thisWeek,
    days,
    asked,
    closed,
    score: asked === 0 ? null : Math.round((closed / asked) * 100),
    shownUp: days.filter((day) => day.active).length,
    highlights: [...finished.map((goal) => goal.title), ...written.map((win) => win.title)],
    winCount,
    review,
    slipping,
    kept: history.goals
      .filter((goal) => goal.committed_week === weekStart && goal.status !== "archived")
      .map((goal) => ({ id: goal.id, title: goal.title, done: goal.status === "done" })),
    planWeek,
    // Done ones included: a commitment kept is still a commitment made.
    planned: history.goals
      .filter((goal) => goal.committed_week === planWeek && goal.status !== "archived")
      .map((goal) => ({ id: goal.id, title: goal.title, done: goal.status === "done" })),
    rule: reviewed(lastWeek)?.next_change ?? null,
    past: reviews.filter((row) => row.week_start !== weekStart),
    due,
  };
}

export type Memory = { title: string; on: string; daysAgo: number; imageUrl: string | null };

/**
 * One win from further back, for the moment it is needed: the day after a
 * miss, or the day you come back. Chosen by the date, so it holds still for
 * the whole day instead of changing on every refresh, and a win with a photo
 * is preferred because a picture reaches further than a title.
 */
export async function getMemory(timeZone: string): Promise<Memory | null> {
  const today = todayIn(timeZone);
  const history = await loadHistory();

  const candidates = [
    ...history.wins.map((win) => ({ title: win.title, on: win.happened_on, path: win.image_path })),
    ...history.goals
      .filter((goal) => goal.status === "done" && goal.completed_at && goal.tier !== "atomic")
      .map((goal) => ({
        title: goal.title,
        on: localDateOf(goal.completed_at!, timeZone),
        path: goal.completion_image_path,
      })),
  ].filter((entry) => entry.on < today);
  if (candidates.length === 0) return null;

  const withPhoto = candidates.filter((entry) => entry.path);
  const pool = (withPhoto.length > 0 ? withPhoto : candidates).sort((a, b) =>
    a.on.localeCompare(b.on),
  );
  let hash = 0;
  for (const char of today) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  const pick = pool[Math.abs(hash) % pool.length];

  let imageUrl: string | null = null;
  if (pick.path) {
    // The same batch call the rest of the app signs with.
    const { data } = await supabaseAdmin()
      .storage.from(IMAGE_BUCKET)
      .createSignedUrls([pick.path], 3600);
    imageUrl = data?.[0]?.signedUrl ?? null;
  }

  return {
    title: pick.title,
    on: pick.on,
    daysAgo: Math.round((Date.parse(today) - Date.parse(pick.on)) / 86_400_000),
    imageUrl,
  };
}
