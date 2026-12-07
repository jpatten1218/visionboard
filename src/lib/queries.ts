import "server-only";

import {
  daysBetween,
  localDateOf,
  prevDay,
  recentDays,
  todayIn,
  weekEndOf,
  weekStartOf,
} from "@/lib/dates";
import { isDueOn, type Schedule, type Trackable } from "@/lib/habits";
import { getStravaAccount, stravaConfigured } from "@/lib/strava";
import { CADENCE_PER_MONTH, IDLE_AFTER_DAYS, STATUS_ORDER } from "@/lib/programs";
import { IMAGE_BUCKET, supabaseAdmin } from "@/lib/supabase";
import type {
  AvoidanceItemRow,
  CategoryRow,
  DailyQuoteRow,
  EvidenceEntryRow,
  GoalCompletionRow,
  GoalRow,
  HabitLogRow,
  HabitRow,
  JournalEntryRow,
  ProgramEngagementRow,
  ProgramRow,
  ProgramStatus,
  ReadingListRow,
  StravaActivityRow,
  StravaLinkRow,
  WeeklyReviewRow,
  WinRow,
} from "@/lib/database.types";

export type GoalNode = GoalRow & {
  children: GoalNode[];
  category: CategoryRow | null;
  /** Short-lived URL for `image_path`; the bucket is private. */
  imageUrl?: string | null;
  /** Last date anything under this goal was finished, or when it was written. */
  lastMovedOn?: string;
  /** Days since that, once past the threshold. Null means it is moving. */
  stalledDays?: number | null;
  /** Title of the goal this one waits on, when it waits on one. */
  blockedByTitle?: string | null;
};

export type MacroStages = {
  focus: GoalNode[];
  dreams: GoalRow[];
  shelved: GoalRow[];
  /** Dropped on purpose, newest first. Kept, not deleted — the reasons are
      the only place a pattern in what you abandon can show up. */
  dropped: GoalRow[];
};

/** A macro goal with nothing finished under it for this long has stalled. */
export const STALLED_AFTER_DAYS = 30;

/**
 * Signed URLs for private bucket objects, in one round trip. Missing or
 * failed paths simply come back absent rather than breaking the page.
 */
async function signImages(paths: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter(Boolean))];
  if (unique.length === 0) return new Map();

  const db = supabaseAdmin();
  // An hour is long enough for a session without minting near-permanent links.
  const { data, error } = await db.storage.from(IMAGE_BUCKET).createSignedUrls(unique, 3600);
  if (error) return new Map();

  const pairs: [string, string][] = [];
  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) pairs.push([entry.path, entry.signedUrl]);
  }
  return new Map(pairs);
}

export async function getCategories(): Promise<CategoryRow[]> {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("categories")
    .select("*")
    .order("sort_order")
    .order("name");
  fail("Loading categories", error);
  return (data ?? []) as CategoryRow[];
}

function fail(context: string, error: { message: string } | null): never | void {
  if (error) throw new Error(`${context}: ${error.message}`);
}

/**
 * Soonest target first, undated trailing the end, so a goal's breakdown reads
 * as the sequence you'll actually work it in. "9999" puts nulls last without
 * special-casing them.
 */
function byTargetDate<T extends Pick<GoalRow, "target_on" | "sort_order" | "created_at">>(
  a: T,
  b: T,
): number {
  return (
    (a.target_on ?? "9999").localeCompare(b.target_on ?? "9999") ||
    a.sort_order - b.sort_order ||
    a.created_at.localeCompare(b.created_at)
  );
}

/** Macro goals with their micro and mini goals nested underneath. */
export async function getPyramid(timeZone: string): Promise<GoalNode[]> {
  const db = supabaseAdmin();
  const [goalsResult, categories] = await Promise.all([
    db
      .from("goals")
      .select("*")
      .in("tier", ["macro", "micro", "mini"])
      .neq("status", "archived")
      .order("sort_order")
      .order("created_at"),
    getCategories(),
  ]);
  fail("Loading the pyramid", goalsResult.error);

  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const rows = (goalsResult.data ?? []) as GoalRow[];
  const byId = new Map<string, GoalNode>(
    rows.map((row) => [
      row.id,
      { ...row, children: [], category: row.category_id ? categoryById.get(row.category_id) ?? null : null },
    ]),
  );
  const roots: GoalNode[] = [];

  for (const node of byId.values()) {
    const parent = node.parent_id ? byId.get(node.parent_id) : undefined;
    if (parent) parent.children.push(node);
    // A finished macro goal leaves the board for the evidence pile — the
    // workbook's board empties as you become the person who cleared it.
    // Finished micros and minis stay visible under their parent as progress.
    // Only goals in focus reach the board. Dreams and shelved goals live on
    // the triage and parked screens until they earn a place.
    else if (node.tier === "macro" && node.status === "active" && node.stage === "focus") {
      roots.push(node);
    }
  }

  const titleById = new Map(rows.map((row) => [row.id, row.title]));

  const today = todayIn(timeZone);
  const signed = await signImages(roots.map((macro) => macro.image_path ?? ""));

  for (const macro of roots) {
    // Movement means something under the goal actually got finished. Falling
    // back to when it was written stops a brand-new goal reading as stalled.
    const finishes = [
      ...macro.children.flatMap((micro) => [micro, ...micro.children]),
    ]
      .map((child) => child.completed_at)
      .filter((value): value is string => Boolean(value))
      .map((value) => localDateOf(value, timeZone));

    // Recommitting counts as movement — it is a decision, deliberately made,
    // and restarting the clock is the point of making it.
    const marks = [...finishes, localDateOf(macro.created_at, timeZone)];
    if (macro.recommitted_at) marks.push(localDateOf(macro.recommitted_at, timeZone));

    const lastMovedOn = marks.sort().at(-1)!;
    const idleDays = daysBetween(lastMovedOn, today);

    macro.lastMovedOn = lastMovedOn;
    macro.stalledDays = idleDays > STALLED_AFTER_DAYS ? idleDays : null;
    macro.imageUrl = macro.image_path ? signed.get(macro.image_path) ?? null : null;
    macro.blockedByTitle = macro.blocked_by ? titleById.get(macro.blocked_by) ?? null : null;
  }

  // Grouped by category so swiping across the board moves through one area of
  // life at a time. Uncategorised macros trail the end.
  const rank = new Map(categories.map((category, index) => [category.id, index]));
  return roots.sort((a, b) => {
    const aRank = a.category_id ? rank.get(a.category_id) ?? Infinity : Infinity;
    const bRank = b.category_id ? rank.get(b.category_id) ?? Infinity : Infinity;
    return aRank - bRank || a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at);
  });
}

/**
 * Macro goals that aren't on the board: waiting to be triaged, shelved, or
 * dropped on purpose. A dropped goal is archived rather than deleted, so the
 * decision stays readable afterwards.
 */
export async function getMacroStages(): Promise<Omit<MacroStages, "focus">> {
  const db = supabaseAdmin();
  const [waiting, droppedResult] = await Promise.all([
    db
      .from("goals")
      .select("*")
      .eq("tier", "macro")
      .eq("status", "active")
      .in("stage", ["dream", "shelved"])
      .order("created_at", { ascending: false }),
    db
      .from("goals")
      .select("*")
      .eq("tier", "macro")
      .eq("status", "archived")
      .not("dropped_at", "is", null)
      .order("dropped_at", { ascending: false }),
  ]);
  fail("Loading dreams and shelved goals", waiting.error);
  fail("Loading dropped goals", droppedResult.error);

  const rows = (waiting.data ?? []) as GoalRow[];
  return {
    dreams: rows.filter((row) => row.stage === "dream"),
    shelved: rows.filter((row) => row.stage === "shelved"),
    dropped: (droppedResult.data ?? []) as GoalRow[],
  };
}

/** Every macro goal that could be named as a prerequisite for another. */
export async function getMacroTitles(): Promise<Pick<GoalRow, "id" | "title" | "stage">[]> {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("goals")
    .select("id, title, stage")
    .eq("tier", "macro")
    .eq("status", "active")
    .order("title");
  fail("Loading goal titles", error);
  return (data ?? []) as Pick<GoalRow, "id" | "title" | "stage">[];
}

/** One macro goal with its micro goals and their minis, for the detail screen. */
export async function getMacroGoal(id: string, timeZone: string): Promise<GoalNode | null> {
  const db = supabaseAdmin();
  // Parameterised equality rather than an interpolated `.or()` filter, so a
  // hand-crafted URL cannot smuggle PostgREST syntax into the query.
  const [macroResult, microResult, categories] = await Promise.all([
    db.from("goals").select("*").eq("id", id).eq("tier", "macro").maybeSingle(),
    db
      .from("goals")
      .select("*")
      .eq("parent_id", id)
      .neq("status", "archived")
      .order("sort_order")
      .order("created_at"),
    getCategories(),
  ]);
  fail("Loading the goal", macroResult.error);
  fail("Loading micro goals", microResult.error);

  const macro = macroResult.data as GoalRow | null;
  if (!macro) return null;

  const micros = ((microResult.data ?? []) as GoalRow[]).sort(byTargetDate);

  // Minis hang off the micros, so they need a second round trip.
  const { data: miniRows, error: miniError } = micros.length
    ? await db
        .from("goals")
        .select("*")
        .in("parent_id", micros.map((micro) => micro.id))
        .neq("status", "archived")
        .order("sort_order")
        .order("created_at")
    : { data: [], error: null };
  fail("Loading mini goals", miniError);

  const category = macro.category_id
    ? categories.find((entry) => entry.id === macro.category_id) ?? null
    : null;
  const signed = await signImages([macro.image_path ?? ""]);

  // Same rule as the board: movement means something under it got finished.
  const finishes = [...micros, ...((miniRows ?? []) as GoalRow[])]
    .map((child) => child.completed_at)
    .filter((value): value is string => Boolean(value))
    .map((value) => localDateOf(value, timeZone));
  const marks = [...finishes, localDateOf(macro.created_at, timeZone)];
  if (macro.recommitted_at) marks.push(localDateOf(macro.recommitted_at, timeZone));
  const lastMovedOn = marks.sort().at(-1)!;
  const idleDays = daysBetween(lastMovedOn, todayIn(timeZone));

  const { data: blocker } = macro.blocked_by
    ? await db.from("goals").select("title").eq("id", macro.blocked_by).maybeSingle()
    : { data: null };

  return {
    ...macro,
    category,
    blockedByTitle: blocker?.title ?? null,
    imageUrl: macro.image_path ? signed.get(macro.image_path) ?? null : null,
    lastMovedOn,
    stalledDays: idleDays > STALLED_AFTER_DAYS ? idleDays : null,
    children: micros.map((micro) => ({
      ...micro,
      category: null,
      children: ((miniRows ?? []) as GoalRow[])
        .filter((mini) => mini.parent_id === micro.id)
        .sort(byTargetDate)
        .map((mini) => ({ ...mini, category: null, children: [] })),
    })),
  };
}

export async function getUniversalGoals(): Promise<GoalRow[]> {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("goals")
    .select("*")
    .eq("tier", "universal")
    .neq("status", "archived")
    .order("sort_order");
  fail("Loading universal goals", error);
  return (data ?? []) as GoalRow[];
}

export type Labelled = GoalRow & { categoryName: string | null; categorySlot: number | null };

export type Horizon = { key: string; label: string; goals: Labelled[] };

export type TodayBoard = {
  /** The day on screen — today unless you have stepped back to fill one in. */
  today: string;
  /** The real today, so a back-dated screen can still say so. */
  actualToday: string;
  /** Step one: the floor. Ticked per day, never "finished". */
  atomic: (Labelled & { doneToday: boolean; streak: number })[];
  /**
   * Things logged as atomic for today alone — a workout you did once, not a
   * vow. They sit with the floor today and are gone tomorrow.
   */
  oneOffs: (Labelled & { doneToday: boolean; streak: number })[];
  /** Step two: what you committed to today. */
  committed: Labelled[];
  /** Committed to an earlier day and still open — offered forward, not nagged. */
  carried: Labelled[];
  /** Candidates to pull onto today, grouped by why they are worth considering. */
  candidates: Horizon[];
  /** Step three: what actually moved today, habits included. */
  movedToday: { id: string; title: string; kind: "goal" | "habit" }[];
};

/**
 * The daily screen. Atomic non-negotiables sit on top; everything else is
 * bucketed by how soon it is due, so the list has a shape instead of being one
 * long backlog. Undated work folds away rather than competing for attention.
 */
export async function getToday(timeZone: string, on?: string): Promise<TodayBoard> {
  const db = supabaseAdmin();
  const actualToday = todayIn(timeZone);
  // Everything asked per-day answers for the day on screen; anything asked
  // about the future — what is overdue, what is still carried — stays
  // anchored to the real today, which does not move.
  const today = on ?? actualToday;
  // 60 days is enough history to render any streak worth showing.
  const window = recentDays(actualToday, 60);

  const [goalsResult, completionsResult, categories] = await Promise.all([
    db
      .from("goals")
      .select("*")
      .neq("tier", "universal")
      // Done goals come along so the close-out can report what moved today.
      .neq("status", "archived")
      .order("sort_order")
      .order("created_at"),
    db.from("goal_completions").select("*").gte("completed_on", window[0]),
    getCategories(),
  ]);
  fail("Loading today's goals", goalsResult.error);
  fail("Loading completions", completionsResult.error);

  const goals = (goalsResult.data ?? []) as GoalRow[];
  const completions = (completionsResult.data ?? []) as GoalCompletionRow[];

  const byCategoryId = new Map(categories.map((category) => [category.id, category]));
  const byId = new Map(goals.map((goal) => [goal.id, goal]));

  /** A goal's own category, or the nearest ancestor's. */
  function label(goal: GoalRow): Labelled {
    let cursor: GoalRow | undefined = goal;
    for (let depth = 0; cursor && depth < 8; depth++) {
      if (cursor.category_id) {
        const category = byCategoryId.get(cursor.category_id);
        return {
          ...goal,
          categoryName: category?.name ?? null,
          categorySlot: category?.color_slot ?? null,
        };
      }
      cursor = cursor.parent_id ? byId.get(cursor.parent_id) : undefined;
    }
    return { ...goal, categoryName: null, categorySlot: null };
  }

  const doneByGoal = new Map<string, Set<string>>();
  for (const completion of completions) {
    const set = doneByGoal.get(completion.goal_id) ?? new Set<string>();
    set.add(completion.completed_on);
    doneByGoal.set(completion.goal_id, set);
  }

  const atomicAll = goals
    .filter((goal) => goal.tier === "atomic" && goal.status === "active")
    .map((goal) => {
      const done = doneByGoal.get(goal.id) ?? new Set<string>();
      return {
        ...label(goal),
        doneToday: done.has(today),
        streak: streakEndingAt(done, actualToday),
      };
    });
  // A one-off belongs to the day it was written and no other. Yesterday's is
  // not deleted — it keeps its completion on Evidence — it simply stops
  // asking, which is the whole point of logging it as a one-off.
  const atomic = atomicAll.filter((goal) => goal.one_off_on === null);
  const oneOffs = atomicAll.filter((goal) => goal.one_off_on === today);

  // Only micro and mini goals are day-sized. A macro goal is the thing they
  // ladder up to, so it is never something you "do today".
  const workable = goals
    .filter(
      (goal) => goal.status === "active" && (goal.tier === "micro" || goal.tier === "mini"),
    )
    .map(label);

  const committed = workable.filter((goal) => goal.planned_on === today).sort(byTargetDate);
  const carried = workable
    .filter((goal) => goal.planned_on !== null && goal.planned_on < actualToday)
    .sort(byTargetDate);

  const uncommitted = workable.filter((goal) => goal.planned_on === null).sort(byTargetDate);
  const weekEnd = weekEndOf(actualToday);
  const dated = uncommitted.filter((goal) => goal.target_on !== null);

  // One concrete next action per micro goal: its first open mini, or the
  // micro itself when it has none. Without this the picker would only ever
  // offer minis, and a board built mostly of micros would look unpullable.
  const minisByParent = new Map<string, Labelled[]>();
  for (const goal of uncommitted) {
    if (goal.tier !== "mini" || !goal.parent_id) continue;
    minisByParent.set(goal.parent_id, [...(minisByParent.get(goal.parent_id) ?? []), goal]);
  }

  const nextActions = uncommitted
    .filter((goal) => goal.tier === "micro")
    .map((micro) => minisByParent.get(micro.id)?.[0] ?? micro);

  const overdue = dated.filter((goal) => goal.target_on! < actualToday);
  const dueThisWeek = dated.filter(
    (goal) => goal.target_on! >= actualToday && goal.target_on! <= weekEnd,
  );

  // A goal already listed as overdue or due shouldn't appear twice.
  const alreadyOffered = new Set([...overdue, ...dueThisWeek].map((goal) => goal.id));

  const candidates: Horizon[] = [
    { key: "overdue", label: "Overdue", goals: overdue },
    { key: "week", label: "Due this week", goals: dueThisWeek },
    {
      key: "next",
      label: "Next up on the board",
      goals: nextActions.filter((goal) => !alreadyOffered.has(goal.id)).slice(0, 10),
    },
  ].filter((group) => group.goals.length > 0);

  const finishedToday = goals
    .filter((goal) => goal.completed_at && localDateOf(goal.completed_at, timeZone) === today)
    .map((goal) => ({ id: goal.id, title: goal.title, kind: "goal" as const }));
  const loggedToday = completions
    .filter((completion) => completion.completed_on === today)
    .map((completion) => ({
      id: completion.id,
      title: byId.get(completion.goal_id)?.title ?? "Habit",
      kind: "habit" as const,
    }));

  return {
    today,
    actualToday,
    atomic,
    oneOffs,
    committed,
    carried,
    candidates,
    movedToday: [...finishedToday, ...loggedToday],
  };
}

/**
 * Consecutive days logged, counting back from today. Today not being logged
 * yet does not break the streak — the day isn't over.
 */
function streakEndingAt(done: Set<string>, today: string): number {
  let streak = 0;
  const cursor = new Date(`${today}T00:00:00Z`);
  if (!done.has(today)) cursor.setUTCDate(cursor.getUTCDate() - 1);

  while (done.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export type EvidenceEntry = {
  id: string;
  title: string;
  tier: GoalRow["tier"] | null;
  on: string;
  note: string | null;
  categoryName: string | null;
  /** Palette slot of the category, so Evidence matches the board's colours. */
  categorySlot: number | null;
  kind: "finished" | "logged" | "added" | "habit";
  /** Signed URL of the proof photo, when one has been attached. */
  imageUrl: string | null;
  /** What a photo would attach to. Null for wins that cannot carry one. */
  photoTarget: { target: "goal" | "entry"; id: string } | null;
};

/**
 * Part 05 — the proof pile. Three sources: goals you finished, habit days you
 * logged, and wins you added by hand that were never on the board.
 */
export async function getEvidence(timeZone: string, limit = 200): Promise<EvidenceEntry[]> {
  const db = supabaseAdmin();
  const [
    finishedResult,
    loggedResult,
    addedResult,
    allGoalsResult,
    categories,
    habitsResult,
    habitLogsResult,
  ] = await Promise.all([
    db
      .from("goals")
      .select("*")
      .eq("status", "done")
      .order("completed_at", { ascending: false })
      .limit(limit),
    db
      .from("goal_completions")
      .select("*, goals(title, tier)")
      .order("completed_on", { ascending: false })
      .limit(limit),
    db
      .from("evidence_entries")
      .select("*")
      .order("happened_on", { ascending: false })
      .limit(limit),
    // Just enough of every goal to walk a micro or mini up to the macro that
    // carries the category.
    db.from("goals").select("id, parent_id, category_id"),
    getCategories(),
    db.from("habits").select("id, name, category_id, target_per_day"),
    db.from("habit_logs").select("*").order("logged_on", { ascending: false }).limit(limit),
  ]);
  fail("Loading finished goals", finishedResult.error);
  fail("Loading logged days", loggedResult.error);
  fail("Loading added evidence", addedResult.error);
  fail("Loading the goal graph", allGoalsResult.error);
  fail("Loading habits", habitsResult.error);
  fail("Loading habit logs", habitLogsResult.error);

  const byCategoryId = new Map(categories.map((category) => [category.id, category]));
  type GraphRow = { id: string; parent_id: string | null; category_id: string | null };
  const graph = new Map(
    ((allGoalsResult.data ?? []) as GraphRow[]).map((row) => [row.id, row]),
  );

  function labelFor(categoryId: string | null): Pick<EvidenceEntry, "categoryName" | "categorySlot"> {
    const category = categoryId ? byCategoryId.get(categoryId) : undefined;
    return {
      categoryName: category?.name ?? null,
      categorySlot: category?.color_slot ?? null,
    };
  }

  /** A goal's own category, or the nearest ancestor's. */
  function categoryOfGoal(goalId: string) {
    let cursor = graph.get(goalId);
    // Bounded by the pyramid's depth; the guard is against a cyclic parent.
    for (let depth = 0; cursor && depth < 8; depth++) {
      if (cursor.category_id) return labelFor(cursor.category_id);
      cursor = cursor.parent_id ? graph.get(cursor.parent_id) : undefined;
    }
    return labelFor(null);
  }

  const finishedGoals = (finishedResult.data ?? []) as GoalRow[];
  const addedRows = (addedResult.data ?? []) as EvidenceEntryRow[];

  const signed = await signImages([
    ...finishedGoals.map((goal) => goal.completion_image_path ?? ""),
    ...addedRows.map((row) => row.image_path ?? ""),
  ]);

  const finished: EvidenceEntry[] = finishedGoals.map((goal) => ({
    id: `goal:${goal.id}`,
    title: goal.title,
    tier: goal.tier,
    on: localDateOf(goal.completed_at ?? goal.updated_at, timeZone),
    note: goal.detail,
    ...categoryOfGoal(goal.id),
    kind: "finished",
    imageUrl: goal.completion_image_path ? signed.get(goal.completion_image_path) ?? null : null,
    photoTarget: { target: "goal", id: goal.id },
  }));

  type JoinedCompletion = GoalCompletionRow & {
    goals: { title: string; tier: GoalRow["tier"] } | null;
  };
  // The hand-written Database type carries no relationship metadata, so the
  // embedded `goals(...)` select has to be asserted rather than inferred.
  const logged: EvidenceEntry[] = ((loggedResult.data ?? []) as unknown as JoinedCompletion[])
    .filter((row) => row.goals !== null)
    .map((row) => ({
      id: `log:${row.id}`,
      title: row.goals!.title,
      tier: row.goals!.tier,
      on: row.completed_on,
      note: row.note,
      ...categoryOfGoal(row.goal_id),
      kind: "logged",
      imageUrl: null,
      photoTarget: null,
    }));

  const added: EvidenceEntry[] = addedRows.map((entry) => ({
    id: `added:${entry.id}`,
    title: entry.title,
    tier: null,
    on: entry.happened_on,
    note: entry.note,
    ...labelFor(entry.category_id),
    kind: "added",
    imageUrl: entry.image_path ? signed.get(entry.image_path) ?? null : null,
    photoTarget: { target: "entry", id: entry.id },
  }));

  // A habit day only counts once the day's target was actually met — a
  // partial rep is progress, not a win to stack.
  type HabitMeta = { id: string; name: string; category_id: string | null; target_per_day: number };
  const habitsById = new Map(
    ((habitsResult.data ?? []) as HabitMeta[]).map((habit) => [habit.id, habit]),
  );

  const habitWins: EvidenceEntry[] = ((habitLogsResult.data ?? []) as HabitLogRow[])
    .map((log) => ({ log, habit: habitsById.get(log.habit_id) }))
    .filter(({ log, habit }) => habit !== undefined && log.count >= habit.target_per_day)
    .map(({ log, habit }) => ({
      id: `habit:${log.id}`,
      title: habit!.name,
      tier: null,
      on: log.logged_on,
      note: log.note,
      ...labelFor(habit!.category_id),
      kind: "habit" as const,
      imageUrl: null,
      photoTarget: null,
    }));

  return [...finished, ...logged, ...added, ...habitWins]
    .sort((a, b) => b.on.localeCompare(a.on))
    .slice(0, limit);
}

export type AvoidanceBoard = {
  items: AvoidanceItemRow[];
  /**
   * Part 04's rule: one finished macro goal buys one promotion off the list.
   * Promotions already spent are subtracted, so the credit cannot be reused.
   */
  creditsAvailable: number;
  macroGoalsFinished: number;
};

export async function getAvoidanceBoard(): Promise<AvoidanceBoard> {
  const db = supabaseAdmin();
  const [itemsResult, finishedMacrosResult] = await Promise.all([
    db
      .from("avoidance_items")
      .select("*")
      .order("promoted_at", { ascending: true, nullsFirst: true })
      .order("created_at", { ascending: false }),
    db.from("goals").select("id").eq("tier", "macro").eq("status", "done"),
  ]);
  fail("Loading the avoidance list", itemsResult.error);
  fail("Counting finished macro goals", finishedMacrosResult.error);

  const items = (itemsResult.data ?? []) as AvoidanceItemRow[];
  const macroGoalsFinished = (finishedMacrosResult.data ?? []).length;
  const spent = items.filter((item) => item.promoted_at !== null).length;

  return {
    items,
    macroGoalsFinished,
    creditsAvailable: Math.max(0, macroGoalsFinished - spent),
  };
}

export type WeekSummary = {
  weekStart: string;
  days: string[];
  review: WeeklyReviewRow | null;
  /** Logged habit-days over the week's opportunities, as a percentage. */
  consistencyPct: number;
  perGoal: { goal: GoalRow; days: Set<string> }[];
};

export async function getWeek(timeZone: string): Promise<WeekSummary> {
  const db = supabaseAdmin();
  const today = todayIn(timeZone);
  const weekStart = weekStartOf(today);
  const days = recentDays(today, 7).filter((day) => day >= weekStart);

  const [goalsResult, completionsResult, reviewResult] = await Promise.all([
    db
      .from("goals")
      .select("*")
      .eq("tier", "atomic")
      .eq("status", "active")
      // One-off logs are not part of the weekly floor: counting them would
      // add opportunities the week never actually asked for.
      .is("one_off_on", null)
      .order("sort_order"),
    db.from("goal_completions").select("*").gte("completed_on", weekStart).lte("completed_on", today),
    db.from("weekly_reviews").select("*").eq("week_start", weekStart).maybeSingle(),
  ]);
  fail("Loading weekly goals", goalsResult.error);
  fail("Loading weekly completions", completionsResult.error);
  fail("Loading the weekly review", reviewResult.error);

  const goals = (goalsResult.data ?? []) as GoalRow[];
  const completions = (completionsResult.data ?? []) as GoalCompletionRow[];

  const perGoal = goals.map((goal) => ({
    goal,
    days: new Set(
      completions.filter((completion) => completion.goal_id === goal.id).map((c) => c.completed_on),
    ),
  }));

  // Only days that have already happened count as opportunities — a Tuesday
  // review should not read as 40% just because Thursday hasn't arrived.
  const opportunities = goals.length * days.length;
  const hits = perGoal.reduce((total, entry) => total + entry.days.size, 0);

  return {
    weekStart,
    days,
    review: (reviewResult.data as WeeklyReviewRow | null) ?? null,
    consistencyPct: opportunities === 0 ? 0 : Math.round((hits / opportunities) * 100),
    perGoal,
  };
}

export type ProgramView = ProgramRow & {
  goalTitle: string | null;
  lastEngagedOn: string | null;
  /** Days since you last showed up. Null when you never have. */
  idleDays: number | null;
  engagements: number;
};

/** One status bucket: what is in it, how many, and what it cost. */
export type ProgramGroup = {
  status: ProgramStatus;
  programs: ProgramView[];
  invested: number;
};

export type ProgramBoard = {
  programs: ProgramView[];
  /** Every status, in reading order — empty buckets included, so the page
      can decide whether an absence is worth showing. */
  groups: ProgramGroup[];
  totalInvested: number;
  /** Money in programs you are running right now. */
  activeInvested: number;
  /** Money in everything you are not: never started, lapsed, finished. */
  parkedInvested: number;
  /** Money tied up in things untouched for a month or more. */
  idleInvested: number;
  activeCount: number;
  idleCount: number;
  monthlyCommitments: number;
  endingSoon: ProgramView[];
};

export async function getPrograms(timeZone: string): Promise<ProgramBoard> {
  const db = supabaseAdmin();
  const today = todayIn(timeZone);

  const [programsResult, engagementsResult, goalsResult] = await Promise.all([
    db.from("programs").select("*").order("created_at", { ascending: false }),
    db.from("program_engagements").select("*").order("engaged_on", { ascending: false }),
    db.from("goals").select("id, title").eq("tier", "macro"),
  ]);
  fail("Loading programs", programsResult.error);
  fail("Loading program engagements", engagementsResult.error);
  fail("Loading goal titles", goalsResult.error);

  const engagements = (engagementsResult.data ?? []) as ProgramEngagementRow[];
  const goalTitles = new Map((goalsResult.data ?? []).map((row) => [row.id, row.title]));

  const byProgram = new Map<string, ProgramEngagementRow[]>();
  for (const entry of engagements) {
    byProgram.set(entry.program_id, [...(byProgram.get(entry.program_id) ?? []), entry]);
  }

  const programs: ProgramView[] = ((programsResult.data ?? []) as ProgramRow[]).map((program) => {
    const mine = byProgram.get(program.id) ?? [];
    // Already sorted newest first by the query.
    const lastEngagedOn = mine[0]?.engaged_on ?? null;
    return {
      ...program,
      goalTitle: program.goal_id ? goalTitles.get(program.goal_id) ?? null : null,
      lastEngagedOn,
      idleDays: lastEngagedOn ? daysBetween(lastEngagedOn, today) : null,
      engagements: mine.length,
    };
  });

  const live = programs.filter((program) => program.status === "active");
  // Never-engaged counts as idle: it is the worst case, not an exception.
  const isIdle = (program: ProgramView) =>
    program.status === "active" && (program.idleDays === null || program.idleDays >= IDLE_AFTER_DAYS);

  const soon = programs.filter(
    (program) =>
      program.ends_on !== null &&
      !program.evergreen &&
      program.status === "active" &&
      daysBetween(today, program.ends_on) <= 60,
  );

  const cost = (list: ProgramView[]) =>
    list.reduce((sum, program) => sum + Number(program.cost ?? 0), 0);

  // Idle first inside a bucket: the ones that need a decision lead, and the
  // rest keep the newest-first order the query gave them.
  const ranked = (list: ProgramView[]) =>
    [...list].sort((a, b) => Number(isIdle(b)) - Number(isIdle(a)));

  const groups: ProgramGroup[] = STATUS_ORDER.map((status) => {
    const mine = ranked(programs.filter((program) => program.status === status));
    return { status, programs: mine, invested: cost(mine) };
  });

  return {
    programs,
    groups,
    totalInvested: cost(programs),
    activeInvested: cost(live),
    parkedInvested: cost(programs.filter((program) => program.status !== "active")),
    idleInvested: cost(programs.filter(isIdle)),
    activeCount: live.length,
    idleCount: programs.filter(isIdle).length,
    monthlyCommitments: live.reduce(
      (sum, program) => sum + CADENCE_PER_MONTH[program.cadence],
      0,
    ),
    endingSoon: soon.sort((a, b) => (a.ends_on ?? "").localeCompare(b.ends_on ?? "")),
  };
}

export type HabitView = HabitRow & {
  categoryName: string | null;
  categorySlot: number | null;
  /** The macro goal it serves, if it has been pointed at one. */
  goalTitle: string | null;
  /** Reps logged today, against target_per_day. */
  todayCount: number;
  doneToday: boolean;
  dueToday: boolean;
  streak: number;
  longestStreak: number;
  /** Days met, days it asked, and the ratio, over the trailing window. */
  successDays: number;
  scheduledDays: number;
  missedDays: number;
  consistencyPct: number;
  totalLogged: number;
  /** Every logged date, newest first — the calendar and charts read from this. */
  loggedDates: string[];
  /** Each unbroken run, oldest first. */
  runs: StreakRun[];
};

/** One unbroken run of days, and whether it is the one you are still on. */
export type StreakRun = { start: string; end: string; length: number; ongoing: boolean };

const HABIT_WINDOW_DAYS = 365;

/**
 * Habit stats are computed against the days a habit actually asked for. A
 * three-days-a-week habit should not be scored as if it were daily.
 */
function summariseHabit(
  habit: Schedule & { target_per_day: number },
  logs: { logged_on: string; count: number }[],
  today: string,
): {
  streak: number;
  longestStreak: number;
  successDays: number;
  scheduledDays: number;
  missedDays: number;
  consistencyPct: number;
  runs: StreakRun[];
} {
  const met = new Set(
    logs.filter((log) => log.count >= habit.target_per_day).map((log) => log.logged_on),
  );

  const start =
    habit.started_on > recentDays(today, HABIT_WINDOW_DAYS)[0]
      ? habit.started_on
      : recentDays(today, HABIT_WINDOW_DAYS)[0];

  const days: string[] = [];
  const cursor = new Date(`${start}T00:00:00Z`);
  const end = new Date(`${today}T00:00:00Z`);
  while (cursor <= end) {
    const iso = cursor.toISOString().slice(0, 10);
    if (isDueOn(habit, iso)) days.push(iso);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  // Every unbroken run, in order. The lengths are what the streak chart
  // draws; keeping the dates makes each bar say when it happened.
  const runs: StreakRun[] = [];
  let open: StreakRun | null = null;
  for (const day of days) {
    if (met.has(day)) {
      if (open) {
        open.end = day;
        open.length += 1;
      } else {
        open = { start: day, end: day, length: 1, ongoing: false };
        runs.push(open);
      }
    } else if (day !== today) {
      // Today being unticked has not broken anything — the day isn't over.
      open = null;
    }
  }
  if (open) open.ongoing = true;

  const longestStreak = runs.reduce((best, run) => Math.max(best, run.length), 0);
  let streak = 0;

  // Count back from the most recent due day. Today not being done yet does not
  // break a streak — the day isn't over.
  for (let index = days.length - 1; index >= 0; index--) {
    const day = days[index];
    if (met.has(day)) streak += 1;
    else if (day === today) continue;
    else break;
  }

  const scheduledDays = days.filter((day) => day !== today || met.has(day)).length;
  const successDays = days.filter((day) => met.has(day)).length;

  return {
    streak,
    longestStreak,
    successDays,
    scheduledDays,
    missedDays: Math.max(0, scheduledDays - successDays),
    consistencyPct: scheduledDays === 0 ? 0 : Math.round((successDays / scheduledDays) * 100),
    runs,
  };
}

export async function getHabits(
  timeZone: string,
  includeArchived = false,
  on?: string,
): Promise<HabitView[]> {
  const db = supabaseAdmin();
  const actualToday = todayIn(timeZone);
  const today = on ?? actualToday;

  const habitQuery = db.from("habits").select("*").order("sort_order").order("created_at");
  const [habitsResult, logsResult, categories, goalsResult] = await Promise.all([
    includeArchived ? habitQuery : habitQuery.is("archived_at", null),
    db.from("habit_logs").select("*").order("logged_on", { ascending: false }),
    getCategories(),
    db.from("goals").select("id, title"),
  ]);
  fail("Loading habits", habitsResult.error);
  fail("Loading habit logs", logsResult.error);
  fail("Loading goal titles", goalsResult.error);

  const goalTitles = new Map(
    ((goalsResult.data ?? []) as { id: string; title: string }[]).map((goal) => [
      goal.id,
      goal.title,
    ]),
  );

  const byCategory = new Map(categories.map((category) => [category.id, category]));
  const logs = (logsResult.data ?? []) as HabitLogRow[];
  const byHabit = new Map<string, HabitLogRow[]>();
  for (const log of logs) {
    byHabit.set(log.habit_id, [...(byHabit.get(log.habit_id) ?? []), log]);
  }

  return ((habitsResult.data ?? []) as HabitRow[]).map((habit) => {
    const mine = byHabit.get(habit.id) ?? [];
    const todayLog = mine.find((log) => log.logged_on === today);
    const category = habit.category_id ? byCategory.get(habit.category_id) : undefined;

    return {
      ...habit,
      categoryName: category?.name ?? null,
      categorySlot: category?.color_slot ?? null,
      goalTitle: habit.goal_id ? goalTitles.get(habit.goal_id) ?? null : null,
      todayCount: todayLog?.count ?? 0,
      doneToday: (todayLog?.count ?? 0) >= habit.target_per_day,
      dueToday: isDueOn(habit, today),
      totalLogged: mine.reduce((sum, log) => sum + log.count, 0),
      loggedDates: mine
        .filter((log) => log.count >= habit.target_per_day)
        .map((log) => log.logged_on),
      // The streak and the rates are about where the habit stands now, not
      // about the day you happen to be filling in.
      ...summariseHabit(habit, mine, actualToday),
    };
  });
}

export async function getHabit(id: string, timeZone: string): Promise<HabitView | null> {
  const habits = await getHabits(timeZone, true);
  return habits.find((habit) => habit.id === id) ?? null;
}

export type NonNegotiableView = Labelled &
  Trackable & {
    doneToday: boolean;
    streak: number;
    longestStreak: number;
    successDays: number;
    scheduledDays: number;
    missedDays: number;
    consistencyPct: number;
    runs: StreakRun[];
  };

/**
 * A non-negotiable's history, in the same shape a habit reports. The floor is
 * daily by definition and asks for one tick, so the goal is adapted into a
 * schedule and its completions into logs — which lets the streak, consistency
 * and calendar views be the same code rather than a second implementation
 * that drifts.
 */
export async function getNonNegotiable(
  id: string,
  timeZone: string,
): Promise<NonNegotiableView | null> {
  const db = supabaseAdmin();
  const today = todayIn(timeZone);

  const [goalResult, completionsResult, categories] = await Promise.all([
    db.from("goals").select("*").eq("id", id).eq("tier", "atomic").maybeSingle(),
    db
      .from("goal_completions")
      .select("*")
      .eq("goal_id", id)
      .order("completed_on", { ascending: false }),
    getCategories(),
  ]);
  fail("Loading the non-negotiable", goalResult.error);
  fail("Loading its logged days", completionsResult.error);

  const goal = goalResult.data as GoalRow | null;
  if (!goal) return null;

  const loggedDates = ((completionsResult.data ?? []) as GoalCompletionRow[]).map(
    (completion) => completion.completed_on,
  );

  // History starts the day it was written down — or earlier, if a day was
  // logged back before that, which a backfill can do.
  const written = localDateOf(goal.created_at, timeZone);
  const earliest = loggedDates.length > 0 ? loggedDates[loggedDates.length - 1] : written;

  const schedule: Schedule = {
    repeat_kind: "daily",
    weekdays: [],
    started_on: earliest < written ? earliest : written,
    // A one-off stops asking after its day, so its record closes there
    // instead of accruing misses forever.
    ends_on: goal.one_off_on,
  };

  const category = goal.category_id ? categories.find((row) => row.id === goal.category_id) : null;

  return {
    ...goal,
    categoryName: category?.name ?? null,
    categorySlot: category?.color_slot ?? null,
    ...schedule,
    loggedDates,
    doneToday: loggedDates.includes(today),
    ...summariseHabit(
      { ...schedule, target_per_day: 1 },
      loggedDates.map((day) => ({ logged_on: day, count: 1 })),
      today,
    ),
  };
}

export type EvidenceStats = {
  total: number;
  /** Wins in the trailing 30 days, and in the 30 before that. */
  last30: number;
  prior30: number;
  /** Days with at least one win, over the same two windows. */
  activeLast30: number;
  activePrior30: number;
  /** Newest first, capped — the named wins the page leads with. */
  reel: EvidenceEntry[];
  /** One older win worth being reminded of, if there is one. */
  resurfaced: EvidenceEntry | null;
  /** Wins per day for the trailing 84 days, oldest first. */
  ribbon: { day: string; count: number }[];
  /** Every win carrying a photo, newest first — the wall. */
  withPhotos: EvidenceEntry[];
};

/**
 * The numbers the proof page leads with. Growth rather than accumulation: a
 * running total is static, whereas "forty-seven this month against two last
 * month" is the fact that actually lifts a bad day.
 */
export function summariseEvidence(entries: EvidenceEntry[], today: string): EvidenceStats {
  const last30Days = new Set(recentDays(today, 30));
  const prior30Days = new Set(recentDays(today, 60).slice(0, 30));

  const inLast30 = entries.filter((entry) => last30Days.has(entry.on));
  const inPrior30 = entries.filter((entry) => prior30Days.has(entry.on));

  const days = recentDays(today, 84);
  const perDay = new Map<string, number>();
  for (const entry of entries) perDay.set(entry.on, (perDay.get(entry.on) ?? 0) + 1);

  // Newest first, and never the same title twice — five variations of "Zn 2"
  // would waste the one part of the page that speaks in specifics.
  const seen = new Set<string>();
  const reel: EvidenceEntry[] = [];
  for (const entry of [...entries].sort((a, b) => b.on.localeCompare(a.on))) {
    if (seen.has(entry.title)) continue;
    seen.add(entry.title);
    reel.push(entry);
    if (reel.length === 6) break;
  }

  // Something from further back than a fortnight, so the pile is not just the
  // last two weeks read twice. A photo earns its place first.
  const candidates = entries.filter((entry) => !reel.includes(entry));
  const withPhoto = candidates.filter((entry) => entry.imageUrl);
  const pool = withPhoto.length > 0 ? withPhoto : candidates;

  return {
    total: entries.length,
    last30: inLast30.length,
    prior30: inPrior30.length,
    activeLast30: new Set(inLast30.map((entry) => entry.on)).size,
    activePrior30: new Set(inPrior30.map((entry) => entry.on)).size,
    reel,
    // Deterministic per day rather than random per render, so it does not
    // shuffle under you every time the page revalidates.
    resurfaced:
      pool.length === 0
        ? null
        : pool[Math.abs(hashOf(today)) % pool.length],
    ribbon: days.map((day) => ({ day, count: perDay.get(day) ?? 0 })),
    withPhotos: entries
      .filter((entry) => entry.imageUrl)
      .sort((a, b) => b.on.localeCompare(a.on)),
  };
}

function hashOf(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index++) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  return hash;
}

export type StravaBoard = {
  /** Whether the deployment has Strava credentials at all. */
  configured: boolean;
  athleteName: string | null;
  connectedOn: string | null;
  /** Sport type to whatever it ticks, as a "goal:<id>" / "habit:<id>" value. */
  links: Map<string, string>;
  /** Sport types that have actually turned up on this athlete's Strava. */
  seen: string[];
};

export async function getStravaBoard(): Promise<StravaBoard> {
  if (!stravaConfigured()) {
    return { configured: false, athleteName: null, connectedOn: null, links: new Map(), seen: [] };
  }

  const db = supabaseAdmin();
  const [account, linksResult, seenResult] = await Promise.all([
    getStravaAccount(),
    db.from("strava_links").select("*"),
    db.from("strava_activities").select("sport_type"),
  ]);
  fail("Loading the Strava links", linksResult.error);
  fail("Loading the seen sport types", seenResult.error);

  return {
    configured: true,
    athleteName: account?.athlete_name ?? null,
    connectedOn: account?.created_at ?? null,
    links: new Map(
      ((linksResult.data ?? []) as StravaLinkRow[]).map((link) => [
        link.sport_type,
        link.goal_id ? `goal:${link.goal_id}` : `habit:${link.habit_id}`,
      ]),
    ),
    seen: [
      ...new Set(
        ((seenResult.data ?? []) as { sport_type: string }[]).map((row) => row.sport_type),
      ),
    ],
  };
}

/** The activities already pulled in for a day, newest first. */
export async function getStravaDay(day: string): Promise<StravaActivityRow[]> {
  if (!stravaConfigured()) return [];
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("strava_activities")
    .select("*")
    .eq("local_date", day)
    .order("id", { ascending: false });
  fail("Loading the day's activities", error);
  return (data ?? []) as StravaActivityRow[];
}

/**
 * The day the rotation starts. The cycle is anchored to a fixed date rather
 * than the day of the year: day-of-year would show the same quote twice at
 * the end of a leap year and skip one at the start of the next.
 */
const QUOTE_EPOCH = "2026-11-30";

export type DailyQuote = DailyQuoteRow & {
  /** 1-based place in the rotation, for "Day 42 of 365". */
  day: number;
  cycleLength: number;
};

/**
 * The quote for a given day — the same one from midnight to midnight, the
 * same one on every device, and no scheduler anywhere. The row count is read
 * first so adding or removing quotes changes the cycle length on its own.
 */
export async function getQuoteOfDay(timeZone: string, on?: string): Promise<DailyQuote | null> {
  const db = supabaseAdmin();

  const { count, error: countError } = await db
    .from("daily_quotes")
    .select("id", { count: "exact", head: true });
  fail("Counting the daily quotes", countError);
  if (!count) return null;

  const elapsed = daysBetween(QUOTE_EPOCH, on ?? todayIn(timeZone));
  // Remainder, not modulo: JS keeps the sign, and a date before the epoch
  // would otherwise index backwards off the end of the table.
  const index = ((elapsed % count) + count) % count;

  const { data, error } = await db
    .from("daily_quotes")
    .select("*")
    .eq("sort_order", index)
    .maybeSingle();
  fail("Loading today's quote", error);
  if (!data) return null;

  return { ...(data as DailyQuoteRow), day: index + 1, cycleLength: count };
}

export type Win = {
  id: string;
  text: string;
  /** The day it happened, `YYYY-MM-DD` in the user's zone. */
  on: string;
  categoryName: string | null;
  categorySlot: number | null;
};

/**
 * Day-streak marks. Permanent once earned: they are read off the best run
 * ever, so a quiet fortnight cannot take one back.
 */
export const WIN_MILESTONES = [3, 7, 14, 30, 60, 100, 180, 365] as const;

export type WinStats = {
  total: number;
  /**
   * Consecutive days, counting back from today, with at least one win. A
   * today that has nothing on it yet does NOT break the run — the day is not
   * over, and a counter that reads zero every morning would be a lie that
   * punishes you for waking up early.
   */
  streak: number;
  /** Whether today is already on the board, so the hero can say which it is. */
  loggedToday: boolean;
  /** The longest run ever. Cannot go down, which is the point of it. */
  best: number;
  last30: number;
  prior30: number;
  /** Days carrying at least one win, over the last 30. */
  activeLast30: number;
  /** Wins per day for the trailing 84 days, oldest first. */
  ribbon: { day: string; count: number }[];
  /**
   * Where the good came from over the last 90 days, biggest first. Every
   * category is listed, including the ones sitting on nothing: a part of
   * your life that produced no wins in three months is the single most
   * useful thing on this chart, and leaving it out would hide it.
   */
  sources: { name: string; slot: number | null; count: number }[];
  /** Newest first, for the list. */
  recent: Win[];
  /** One from further back, worth being handed again. */
  resurfaced: Win | null;
  /** Milestones passed, and the next one with the distance left to it. */
  milestones: { reached: number[]; next: number | null; toGo: number };
};

export async function getWins(limit = 500): Promise<Win[]> {
  const db = supabaseAdmin();
  const [winsResult, categories] = await Promise.all([
    db
      .from("wins")
      .select("*")
      .order("happened_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit),
    getCategories(),
  ]);
  fail("Loading the winning streak", winsResult.error);

  const byId = new Map(categories.map((category) => [category.id, category]));
  return ((winsResult.data ?? []) as WinRow[]).map((row) => {
    const category = row.category_id ? byId.get(row.category_id) : undefined;
    return {
      id: row.id,
      text: row.text,
      on: row.happened_on,
      categoryName: category?.name ?? null,
      categorySlot: category?.color_slot ?? null,
    };
  });
}

/** Just the wins on one day, for the day screen. */
export async function getWinsOn(on: string): Promise<Win[]> {
  const wins = await getWins();
  return wins.filter((win) => win.on === on);
}

/** The longest run of consecutive days in a set of days. */
function longestRun(days: string[]): number {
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

/**
 * What the winning streak looks like from the outside. Charlie Rocket's
 * framing is that you are always on one and the work is noticing, so nothing
 * here is allowed to render as a failure: the streak never reads zero while
 * yesterday still counts, and when a run really has lapsed the page leads
 * with the total instead, which is a number that cannot fall.
 */
export function summariseWins(
  wins: Win[],
  today: string,
  categories: CategoryRow[] = [],
): WinStats {
  const onDays = new Set(wins.map((win) => win.on));

  const loggedToday = onDays.has(today);
  let streak = 0;
  // Start at today when it is already on the board, otherwise at yesterday:
  // an empty morning is not a broken streak.
  let cursor = loggedToday ? today : prevDay(today);
  while (onDays.has(cursor)) {
    streak++;
    cursor = prevDay(cursor);
  }

  const last30Days = new Set(recentDays(today, 30));
  const prior30Days = new Set(recentDays(today, 60).slice(0, 30));
  const last90Days = new Set(recentDays(today, 90));

  const inLast30 = wins.filter((win) => last30Days.has(win.on));

  const perDay = new Map<string, number>();
  for (const win of wins) perDay.set(win.on, (perDay.get(win.on) ?? 0) + 1);

  // Where the good has been coming from. Unsorted wins are kept rather than
  // dropped — a quarter of the good life arriving uncategorised is itself
  // worth seeing, and silently binning it would overstate the rest.
  const bySource = new Map<string, { name: string; slot: number | null; count: number }>();
  for (const category of categories) {
    bySource.set(category.name, { name: category.name, slot: category.color_slot, count: 0 });
  }
  for (const win of wins) {
    if (!last90Days.has(win.on)) continue;
    const name = win.categoryName ?? "Unsorted";
    const entry = bySource.get(name) ?? { name, slot: win.categorySlot, count: 0 };
    entry.count++;
    bySource.set(name, entry);
  }
  // An "Unsorted" bucket only when something actually landed in it.
  if (bySource.get("Unsorted")?.count === 0) bySource.delete("Unsorted");

  const best = Math.max(streak, longestRun([...onDays]));
  const reached = WIN_MILESTONES.filter((mark) => mark <= best);
  const next = WIN_MILESTONES.find((mark) => mark > streak) ?? null;

  // Older than a fortnight, so the reminder is not just this week read twice.
  const older = wins.filter((win) => daysBetween(win.on, today) > 14);

  return {
    total: wins.length,
    streak,
    loggedToday,
    best,
    last30: inLast30.length,
    prior30: wins.filter((win) => prior30Days.has(win.on)).length,
    activeLast30: new Set(inLast30.map((win) => win.on)).size,
    ribbon: recentDays(today, 84).map((day) => ({ day, count: perDay.get(day) ?? 0 })),
    sources: [...bySource.values()].sort((a, b) => b.count - a.count),
    recent: wins.slice(0, 60),
    // Deterministic per day rather than per render, so it holds still.
    resurfaced: older.length === 0 ? null : older[Math.abs(hashOf(today)) % older.length],
    milestones: { reached: [...reached], next, toGo: next === null ? 0 : next - streak },
  };
}

export async function getJournal(): Promise<Map<string, string>> {
  const db = supabaseAdmin();
  const { data, error } = await db.from("journal_entries").select("*");
  fail("Loading journal entries", error);
  return new Map(
    ((data ?? []) as JournalEntryRow[]).map((row) => [row.prompt_key, row.response ?? ""]),
  );
}

export async function getReadingList(): Promise<ReadingListRow[]> {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("reading_list")
    .select("*")
    .order("sort_order")
    .order("created_at");
  fail("Loading the reading list", error);
  return (data ?? []) as ReadingListRow[];
}
