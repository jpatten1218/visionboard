"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { PALETTE_SLOTS } from "@/lib/category-color";
import type {
  GoalDomain,
  GoalTier,
  HabitRepeat,
  HabitSlot,
  IdeaPriority,
  ProgramCadence,
  ProgramStatus,
  StravaLinkRow,
} from "@/lib/database.types";
import {
  TIMEZONE_COOKIE,
  getTimezone,
  isValidTimezone,
  localNoonOf,
  todayIn,
  weekStartOf,
} from "@/lib/dates";
import { getAvoidanceBoard, getToday } from "@/lib/queries";
import { getSeasonReport } from "@/lib/scoreboard";
import { PAST_SEASONS_KEY, SEASON_KEY, type PastSeason, type Season } from "@/lib/season";
import { listActivitiesBetween, stravaConfigured } from "@/lib/strava";
import { IMAGE_BUCKET, supabaseAdmin } from "@/lib/supabase";
import { MAX_PAUSE_DAYS, PAUSES_KEY, parsePauses } from "@/lib/pause";
import { pushConfigured, sendPush } from "@/lib/push";
import {
  CUED_KEY,
  NORTH_STAR_KEY,
  PARTNER_NAME_KEY,
  PARTNER_PHONE_KEY,
  RIGHT_SIZED_KEY,
  WEEK_COMMITMENTS,
} from "@/lib/workbook";

const A_YEAR = 60 * 60 * 24 * 365;

function refresh() {
  // Every screen reads from the same handful of tables, so a mutation
  // anywhere can change what any of them render.
  revalidatePath("/", "layout");
}

function assertOk(context: string, error: { message: string } | null) {
  if (error) throw new Error(`${context}: ${error.message}`);
}

function text(value: FormDataEntryValue | null): string | null {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed === "" ? null : trimmed;
}

export async function rememberTimezone(timeZone: string) {
  if (!isValidTimezone(timeZone)) return;
  (await cookies()).set(TIMEZONE_COOKIE, timeZone, {
    maxAge: A_YEAR,
    sameSite: "lax",
    path: "/",
  });
}

export async function createGoal(formData: FormData) {
  const title = text(formData.get("title"));
  if (!title) return;

  const tier = formData.get("tier") as GoalTier;
  const parentId = text(formData.get("parent_id"));

  const db = supabaseAdmin();

  // A micro or mini goal with no date of its own inherits its parent's, so
  // the whole ladder is due by the date the thing above it is due. Because a
  // micro inherits before a mini is written under it, this cascades down from
  // the macro goal without needing to walk the tree.
  let targetOn = text(formData.get("target_on"));
  if (!targetOn && parentId) {
    const { data: parent, error: parentError } = await db
      .from("goals")
      .select("target_on")
      .eq("id", parentId)
      .maybeSingle();
    assertOk("Reading the parent goal's target", parentError);
    targetOn = parent?.target_on ?? null;
  }

  // "Just today" on an atomic habit: a kettlebell workout you actually did is
  // worth logging, but it is not a vow, and tomorrow it should not be on the
  // floor asking again. It is stamped with the day and written down already
  // done, because you only reach for this after the thing happened.
  let oneOffOn: string | null = null;
  if (tier === "atomic" && formData.get("recurrence") === "one_off") {
    const today = todayIn(await getTimezone());
    // Filling in a past day logs it on that day. Anything malformed, or in
    // the future, falls back to today rather than being trusted.
    const asked = text(formData.get("one_off_on"));
    oneOffOn = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked <= today ? asked : today;
  }

  // A step written from Today is written because it is today's work, so it
  // can arrive already picked.
  const plannedRaw = text(formData.get("planned_on"));
  const plannedAsked = plannedRaw && /^\d{4}-\d{2}-\d{2}$/.test(plannedRaw) ? plannedRaw : null;
  // A step that asks for a full day is still created — just not picked.
  const plannedOn = plannedAsked && (await chosenFor(plannedAsked)) < BIG_3 ? plannedAsked : null;

  const { data: created, error } = await db
    .from("goals")
    .insert({
      tier,
      title,
      parent_id: parentId,
      planned_on: tier === "micro" || tier === "mini" ? plannedOn : null,
      category_id: text(formData.get("category_id")),
      target_on: targetOn,
      // A new macro goal is a dream until it has been evaluated. Capturing must
      // be frictionless; committing must not be. The one exception is the
      // very first goal, set up from the start-here guide, which says so.
      stage: tier === "macro" && formData.get("stage") !== "focus" ? "dream" : "focus",
      detail: text(formData.get("detail")),
      floor: text(formData.get("floor")),
      ceiling: text(formData.get("ceiling")),
      cue: tier === "atomic" ? text(formData.get("cue")) : null,
      domain: (text(formData.get("domain")) as GoalDomain | null) ?? "general",
      // Atomic goals are habits: they are logged per day, never finished once.
      is_recurring: tier === "atomic",
      one_off_on: oneOffOn,
    })
    .select("id")
    .single();
  assertOk("Creating the goal", error);

  if (oneOffOn && created) {
    const { error: logError } = await db
      .from("goal_completions")
      .insert({ goal_id: created.id, completed_on: oneOffOn });
    assertOk("Logging the one-off", logError);
  }
  refresh();
}

export async function updateGoal(formData: FormData) {
  const id = text(formData.get("id"));
  const title = text(formData.get("title"));
  if (!id || !title) return;

  const db = supabaseAdmin();
  const { error } = await db
    .from("goals")
    .update({
      title,
      category_id: text(formData.get("category_id")),
      target_on: text(formData.get("target_on")),
      detail: text(formData.get("detail")),
      floor: text(formData.get("floor")),
      ceiling: text(formData.get("ceiling")),
      cue: text(formData.get("cue")),
    })
    .eq("id", id);
  assertOk("Updating the goal", error);
  refresh();
}

/**
 * The way into focus from the dream board. A goal comes in with a first
 * step, a why, and a plan for its likeliest obstacle — whichever of those it
 * does not already have arrives with the form. If focus is full, the form
 * also names the goal that makes room.
 */
export async function bringIntoFocus(formData: FormData) {
  const id = text(formData.get("id"));
  if (!id || !UUID.test(id)) return;
  const db = supabaseAdmin();

  const [{ data: goal, error: readError }, { data: openSteps, error: stepsError }] =
    await Promise.all([
      db
        .from("goals")
        .select("category_id, target_on, why, obstacle, obstacle_plan, stage")
        .eq("id", id)
        .eq("tier", "macro")
        .maybeSingle(),
      db.from("goals").select("id").eq("parent_id", id).eq("status", "active").limit(1),
    ]);
  assertOk("Finding the goal", readError);
  assertOk("Counting its steps", stepsError);
  // Already in: a second submit must not add a second first step.
  if (!goal || goal.stage === "focus") return;

  const firstStep = text(formData.get("first_step"));
  const why = text(formData.get("why")) ?? goal.why;
  const obstacle = text(formData.get("obstacle")) ?? goal.obstacle;
  const plan = text(formData.get("obstacle_plan")) ?? goal.obstacle_plan;
  // The form requires these; this is the same rule for anything that
  // arrives without having been through the form.
  if (!why || !obstacle || !plan || ((openSteps ?? []).length === 0 && !firstStep)) return;

  if (firstStep) {
    const { error } = await db.from("goals").insert({
      tier: "micro",
      title: firstStep,
      parent_id: id,
      category_id: goal.category_id,
      target_on: goal.target_on,
    });
    assertOk("Adding the first step", error);
  }

  const { error } = await db
    .from("goals")
    .update({ stage: "focus", why, obstacle, obstacle_plan: plan })
    .eq("id", id);
  assertOk("Moving the goal into focus", error);

  // Brought in first, room made second: if the second write fails the
  // board carries one too many for a moment, rather than one too few.
  const makeRoom = text(formData.get("make_room"));
  if (makeRoom && UUID.test(makeRoom)) {
    const { error } = await db
      .from("goals")
      .update({ stage: "shelved" })
      .eq("id", makeRoom)
      .eq("tier", "macro");
    assertOk("Setting aside the goal that makes room", error);
  }
  refresh();
}

/**
 * Names the big one — the single goal that would define the year. Setting it
 * clears any other, so there is only ever one; calling it on the goal that
 * already holds the title takes it away.
 */
export async function setKeystone(id: string, on: boolean) {
  const db = supabaseAdmin();
  // Set first, clear the others second: if the second write fails there are
  // briefly two, which the next change repairs — rather than none.
  const { error } = await db.from("goals").update({ keystone: on }).eq("id", id);
  assertOk("Naming the big one", error);
  if (on) {
    const { error: clearError } = await db
      .from("goals")
      .update({ keystone: false })
      .eq("tier", "macro")
      .eq("keystone", true)
      .neq("id", id);
    assertOk("Clearing the previous big one", clearError);
  }
  refresh();
}

/**
 * Moves a daily item one place up or down its list. Order on Today is the
 * order the day happens in, so it is yours to set. The whole list is
 * renumbered each time, which also repairs any ties left by rows that were
 * created with the same default position.
 */
export async function moveDailyItem(kind: "floor" | "habit", id: string, direction: -1 | 1) {
  const db = supabaseAdmin();
  const { data, error } =
    kind === "floor"
      ? await db
          .from("goals")
          .select("id, sort_order, created_at")
          .eq("tier", "atomic")
          .eq("status", "active")
          .is("one_off_on", null)
          .order("sort_order")
          .order("created_at")
      : await db
          .from("habits")
          .select("id, sort_order, created_at")
          .is("archived_at", null)
          .order("sort_order")
          .order("created_at");
  assertOk("Reading the order", error);

  const rows = (data ?? []) as { id: string; sort_order: number }[];
  const before = new Map(rows.map((row) => [row.id, row.sort_order]));
  const ids = rows.map((row) => row.id);
  const from = ids.indexOf(id);
  const to = from + direction;
  if (from === -1 || to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];

  const table = kind === "floor" ? "goals" : "habits";
  for (const [index, rowId] of ids.entries()) {
    // Usually two rows; more only when earlier rows shared a position.
    if (before.get(rowId) === index + 1) continue;
    const { error: writeError } = await db
      .from(table)
      .update({ sort_order: index + 1 })
      .eq("id", rowId);
    assertOk("Saving the order", writeError);
  }
  refresh();
}

export async function shelveGoal(id: string) {
  const db = supabaseAdmin();
  const { error } = await db.from("goals").update({ stage: "shelved" }).eq("id", id);
  assertOk("Shelving the goal", error);
  refresh();
}

/**
 * Why it matters, what will get in the way, and what you will do when it
 * does. The outcome picture alone is the weakest form of a goal; these three
 * sentences are what turn it into a plan.
 */
export async function saveGoalPlan(id: string, formData: FormData) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("goals")
    .update({
      why: text(formData.get("why")),
      obstacle: text(formData.get("obstacle")),
      obstacle_plan: text(formData.get("obstacle_plan")),
    })
    .eq("id", id);
  assertOk("Saving the plan", error);
  refresh();
}

/** The alignment, energy and impact checks from Section 05. */
export async function saveGoalChecks(id: string, formData: FormData) {
  const rating = (value: FormDataEntryValue | null) => {
    const raw = typeof value === "string" ? value : "";
    return raw === "low" || raw === "mixed" || raw === "high" ? raw : null;
  };

  const db = supabaseAdmin();
  const { error } = await db
    .from("goals")
    .update({
      check_alignment: rating(formData.get("check_alignment")),
      check_energy: rating(formData.get("check_energy")),
      check_impact: rating(formData.get("check_impact")),
    })
    .eq("id", id);
  assertOk("Saving the checks", error);
  refresh();
}

/**
 * Section 07. Recommitting restarts the stall clock honestly — it records the
 * decision rather than faking activity that never happened.
 */
export async function recommitGoal(id: string) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("goals")
    .update({ recommitted_at: new Date().toISOString() })
    .eq("id", id);
  assertOk("Recommitting to the goal", error);
  refresh();
}

/** Dropping on purpose is a decision worth recording, not a deletion. */
export async function dropGoal(id: string, formData: FormData) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("goals")
    .update({
      status: "archived",
      stage: "shelved",
      dropped_at: new Date().toISOString(),
      dropped_reason: text(formData.get("dropped_reason")),
      dropped_note: text(formData.get("dropped_note")),
    })
    .eq("id", id);
  assertOk("Dropping the goal", error);
  refresh();
}

/**
 * Changed your mind about letting it go. It comes back shelved rather than
 * straight onto the board — deciding to carry it again is its own decision,
 * made on the dream board where the others are weighed.
 */
export async function undropGoal(id: string) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("goals")
    .update({
      status: "active",
      stage: "shelved",
      dropped_at: null,
      dropped_reason: null,
      dropped_note: null,
    })
    .eq("id", id);
  assertOk("Picking the goal back up", error);
  refresh();
}

/**
 * Section 05's ordering question. Walks the chain before saving so two goals
 * cannot end up waiting on each other.
 */
export async function setBlockedBy(id: string, formData: FormData) {
  const blockedBy = text(formData.get("blocked_by"));
  const db = supabaseAdmin();

  if (blockedBy) {
    const { data: rows, error: readError } = await db
      .from("goals")
      .select("id, blocked_by")
      .eq("tier", "macro");
    assertOk("Checking the dependency chain", readError);

    const parent = new Map((rows ?? []).map((row) => [row.id, row.blocked_by]));
    let cursor: string | null = blockedBy;
    for (let depth = 0; cursor && depth < 20; depth++) {
      if (cursor === id) {
        throw new Error("That would leave the two goals waiting on each other.");
      }
      cursor = parent.get(cursor) ?? null;
    }
  }

  const { error } = await db.from("goals").update({ blocked_by: blockedBy }).eq("id", id);
  assertOk("Setting what this waits on", error);
  refresh();
}

/** Moves a one-time goal (macro, micro, mini) into the evidence pile. */
export async function completeGoal(id: string) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("goals")
    .update({ status: "done", completed_at: new Date().toISOString() })
    .eq("id", id)
    .eq("is_recurring", false);
  assertOk("Completing the goal", error);
  refresh();
}

/**
 * Marks a goal done as of a day that has already passed, for the evening you
 * finished something and forgot to say so. A separate action rather than an
 * optional argument on completeGoal: that one is bound with one argument and
 * handed the form data as its second, so an optional date there would be
 * filled with a FormData object.
 */
export async function completeGoalOn(id: string, day: string) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("goals")
    .update({
      status: "done",
      completed_at: localNoonOf(day, await getTimezone()),
      // Filed under the day it happened, so it shows there as closed work.
      planned_on: day,
    })
    .eq("id", id)
    .eq("is_recurring", false);
  assertOk("Completing the goal", error);
  refresh();
}

/** Pulls a goal onto a given day — the digital version of moving the sticky. */
/** How many steps a day holds. */
const BIG_3 = 3;

/**
 * Steps chosen for a day, finished or not — counted exactly as Today shows
 * them. A step under a goal that has since left focus is not on the screen,
 * so it must not hold a slot either.
 */
async function chosenFor(day: string): Promise<number> {
  const board = await getToday(await getTimezone(), day);
  return board.committed.length + board.closed.length;
}

/** Pulls a step onto a given day — the digital version of moving the sticky. */
export async function planForDay(id: string, day: string) {
  if (!UUID.test(id) || !/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day))) return;
  // The cap is held here rather than in each screen that can pick.
  if ((await chosenFor(day)) >= BIG_3) return;
  const db = supabaseAdmin();
  const { error } = await db
    .from("goals")
    .update({ planned_on: day })
    .eq("id", id)
    // Only a step is something to do on a day.
    .in("tier", ["micro", "mini"]);
  assertOk("Committing to the goal", error);
  refresh();
}

/**
 * Gives a goal its number: what is counted, the target, and whether it is
 * counted by hand or from the days the goal's habits are done. An empty
 * target takes the measure off again.
 */
export async function saveMeasure(formData: FormData) {
  const id = text(formData.get("id"));
  if (!id || !UUID.test(id)) return;
  // "1,000" and "1 000" are numbers to the person typing them.
  const typed = (text(formData.get("measure_target")) ?? "").replace(/[,\s]/g, "");
  const target = typed === "" ? Number.NaN : Number(typed);
  // Something was typed that is not a number: change nothing, rather than
  // read it as "take the measure off".
  if (typed !== "" && !(Number.isFinite(target) && target >= 1)) return;
  const source = formData.get("measure_source") === "habits" ? "habits" : "manual";
  const db = supabaseAdmin();

  const { data: goal, error: readError } = await db
    .from("goals")
    .select("measure_source, measure_since")
    .eq("id", id)
    .maybeSingle();
  assertOk("Finding the goal", readError);
  if (!goal) return;

  const valid = Number.isFinite(target) && target >= 1;
  const { error } = await db
    .from("goals")
    .update(
      valid
        ? {
            measure_label: text(formData.get("measure_label")),
            measure_target: Math.min(1_000_000, Math.round(target)),
            measure_source: source,
            // Counting from habits starts the day it is switched on, so the
            // number is about this goal and not the habit's whole past —
            // unless it was already counting.
            measure_since:
              source === "habits"
                ? goal.measure_source === "habits" && goal.measure_since
                  ? goal.measure_since
                  : (text(formData.get("measure_since")) ?? todayIn(await getTimezone()))
                : null,
          }
        : {
            measure_label: null,
            measure_target: null,
            measure_source: "manual",
            measure_since: null,
            // A measure added later starts from nothing, not the old count.
            measure_value: 0,
          },
    )
    .eq("id", id);
  assertOk("Saving the measure", error);
  refresh();
}

/** Moves a hand-counted measure by one, up or down, never below zero. */
export async function bumpMeasure(id: string, by: 1 | -1) {
  // Whatever arrives, it moves by one.
  if (!UUID.test(id) || (by !== 1 && by !== -1)) return;
  const db = supabaseAdmin();
  const { data: goal, error: readError } = await db
    .from("goals")
    .select("measure_value")
    .eq("id", id)
    .maybeSingle();
  assertOk("Finding the goal", readError);
  if (!goal) return;
  const { error } = await db
    .from("goals")
    .update({
      measure_value: Math.max(0, (goal.measure_value ?? 0) + by),
      // Counting one more is the goal moving: it restarts the "quiet" clock,
      // the same way finishing a step does.
      ...(by === 1 ? { recommitted_at: new Date().toISOString() } : {}),
    })
    .eq("id", id);
  assertOk("Counting", error);
  refresh();
}

/** Takes a step off the week it was committed to. The step itself stays. */
export async function uncommitGoal(id: string) {
  const db = supabaseAdmin();
  const { error } = await db.from("goals").update({ committed_week: null }).eq("id", id);
  assertOk("Taking it off the week", error);
  refresh();
}

export async function unplanGoal(id: string) {
  const db = supabaseAdmin();
  const { error } = await db.from("goals").update({ planned_on: null }).eq("id", id);
  assertOk("Putting the goal back", error);
  refresh();
}

export async function reopenGoal(id: string) {
  const db = supabaseAdmin();
  const today = todayIn(await getTimezone());
  const { data: goal, error: readError } = await db
    .from("goals")
    .select("planned_on, committed_week")
    .eq("id", id)
    .maybeSingle();
  assertOk("Finding the goal", readError);

  const { error } = await db
    .from("goals")
    .update({
      status: "active",
      completed_at: null,
      // A step marked done on a past day was filed under that day. Reopened,
      // it goes back to the pool rather than turning up as "picked earlier".
      // A week's commitment was filed under the day it was done; un-ticked,
      // it goes back to being the week's offer rather than a pick for today.
      ...(goal?.planned_on && (goal.planned_on < today || goal.committed_week)
        ? { planned_on: null }
        : {}),
    })
    .eq("id", id);
  assertOk("Reopening the goal", error);
  refresh();
}

export async function deleteGoal(id: string) {
  const db = supabaseAdmin();
  // Children cascade, which matches the board: pulling a macro pulls its
  // micros and minis with it.
  const { error } = await db.from("goals").delete().eq("id", id);
  assertOk("Deleting the goal", error);
  refresh();
}

/**
 * Deleting a goal from its own screen. The screen no longer exists once the
 * row is gone, so this leaves for the board rather than a not-found page.
 */
export async function deleteGoalAndLeave(id: string) {
  await deleteGoal(id);
  redirect("/vision");
}

/**
 * Logs (or un-logs) a habit for a single day. Idempotent per goal per day,
 * enforced by a unique constraint rather than a read-then-write race.
 */
export async function toggleHabitDay(goalId: string, day: string, hitCeiling = false) {
  const db = supabaseAdmin();
  const { data: existing, error: readError } = await db
    .from("goal_completions")
    .select("id, hit_ceiling")
    .eq("goal_id", goalId)
    .eq("completed_on", day)
    .maybeSingle();
  assertOk("Reading the day's log", readError);

  if (!existing) {
    const { error } = await db
      .from("goal_completions")
      .insert({ goal_id: goalId, completed_on: day, hit_ceiling: hitCeiling });
    assertOk("Logging the day", error);
  } else if (hitCeiling && !existing.hit_ceiling) {
    // Tapping again after clearing the floor promotes the day to the ceiling
    // rather than wiping the log.
    const { error } = await db
      .from("goal_completions")
      .update({ hit_ceiling: true })
      .eq("id", existing.id);
    assertOk("Marking the ceiling", error);
  } else {
    const { error } = await db.from("goal_completions").delete().eq("id", existing.id);
    assertOk("Clearing the day", error);
  }
  refresh();
}

/**
 * Marks a logged day as having reached the ceiling, or takes that back. A
 * separate action from the toggle so that un-marking the ceiling can never
 * clear the day itself — the floor was still held.
 */
export async function setCeiling(goalId: string, day: string, hit: boolean) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("goal_completions")
    .update({ hit_ceiling: hit })
    .eq("goal_id", goalId)
    .eq("completed_on", day);
  assertOk("Marking the ceiling", error);
  refresh();
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

/**
 * Attaches a picture to a macro goal. It is a vision board — a photo of the
 * thing does work that a sentence does not.
 */
function assertImage(file: File) {
  if (!IMAGE_TYPES.includes(file.type)) {
    throw new Error(`That file type isn't supported (${file.type || "unknown"}).`);
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("That image is over 8MB. Try a smaller one.");
  }
}

export async function uploadGoalImage(goalId: string, formData: FormData) {
  if (!UUID.test(goalId)) return;
  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return;
  assertImage(file);

  const db = supabaseAdmin();
  const { data: existing, error: readError } = await db
    .from("goals")
    .select("image_path")
    .eq("id", goalId)
    .maybeSingle();
  assertOk("Finding the goal", readError);
  // Nothing is stored for a goal that does not exist.
  if (!existing) return;

  const extension = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
  // Randomised name so replacing an image never collides with a cached URL.
  const path = `${goalId}/${crypto.randomUUID()}.${extension}`;

  const { error: uploadError } = await db.storage
    .from(IMAGE_BUCKET)
    .upload(path, file, { contentType: file.type });
  assertOk("Uploading the image", uploadError);

  const { error: updateError } = await db
    .from("goals")
    .update({ image_path: path })
    .eq("id", goalId);
  assertOk("Attaching the image", updateError);

  // Best effort: an orphaned old file is untidy, not broken.
  if (existing?.image_path) {
    await db.storage.from(IMAGE_BUCKET).remove([existing.image_path]);
  }
  refresh();
}

/** Where a proof photo lives for each kind of win. */
async function readProofPath(target: "goal" | "entry", id: string): Promise<string | null> {
  const db = supabaseAdmin();
  if (target === "goal") {
    const { data, error } = await db
      .from("goals")
      .select("completion_image_path")
      .eq("id", id)
      .maybeSingle();
    assertOk("Finding the goal", error);
    return data?.completion_image_path ?? null;
  }
  const { data, error } = await db
    .from("evidence_entries")
    .select("image_path")
    .eq("id", id)
    .maybeSingle();
  assertOk("Finding the win", error);
  return data?.image_path ?? null;
}

async function proofTargetExists(target: "goal" | "entry", id: string): Promise<boolean> {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from(target === "goal" ? "goals" : "evidence_entries")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  assertOk("Finding what the photo belongs to", error);
  return data !== null;
}

async function writeProofPath(target: "goal" | "entry", id: string, path: string | null) {
  const db = supabaseAdmin();
  const { error } =
    target === "goal"
      ? await db.from("goals").update({ completion_image_path: path }).eq("id", id)
      : await db.from("evidence_entries").update({ image_path: path }).eq("id", id);
  assertOk("Saving the photo", error);
}

/**
 * The photo of it actually happening. Kept apart from the vision image: one
 * is what you were aiming at, the other is proof you got there, and a goal
 * can carry both. Evidence entries take the same treatment, so a win that was
 * never on the board can carry a picture too.
 */
export async function attachProofPhoto(target: "goal" | "entry", id: string, formData: FormData) {
  if (!UUID.test(id)) return;
  // Nothing is stored for a win or goal that does not exist.
  if (!(await proofTargetExists(target, id))) return;
  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return;
  assertImage(file);

  const previous = await readProofPath(target, id);

  const extension = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
  const path = `proof/${id}/${crypto.randomUUID()}.${extension}`;

  const db = supabaseAdmin();
  const { error: uploadError } = await db.storage
    .from(IMAGE_BUCKET)
    .upload(path, file, { contentType: file.type });
  assertOk("Uploading the photo", uploadError);

  await writeProofPath(target, id, path);

  // Best effort: an orphaned old file is untidy, not broken.
  if (previous) await db.storage.from(IMAGE_BUCKET).remove([previous]);
  refresh();
}

export async function removeProofPhoto(target: "goal" | "entry", id: string) {
  const previous = await readProofPath(target, id);
  await writeProofPath(target, id, null);
  if (previous) await supabaseAdmin().storage.from(IMAGE_BUCKET).remove([previous]);
  refresh();
}

export async function removeGoalImage(goalId: string) {
  const db = supabaseAdmin();
  const { data: existing, error: readError } = await db
    .from("goals")
    .select("image_path")
    .eq("id", goalId)
    .maybeSingle();
  assertOk("Finding the goal", readError);
  if (!existing?.image_path) return;

  const { error } = await db.from("goals").update({ image_path: null }).eq("id", goalId);
  assertOk("Removing the image", error);
  await db.storage.from(IMAGE_BUCKET).remove([existing.image_path]);
  refresh();
}

/** A win that was never on the board. Part 05's pile takes those too. */
/**
 * A win that was never on the board. It can carry its photo from the start —
 * a trip you are writing down afterwards has its picture already, and making
 * you save first and attach second would be two steps for one thing.
 */
export async function addEvidenceEntry(formData: FormData) {
  const title = text(formData.get("title"));
  if (!title) return;

  const timeZone = await getTimezone();
  const db = supabaseAdmin();
  const { data: created, error } = await db
    .from("evidence_entries")
    .insert({
      title,
      note: text(formData.get("note")),
      category_id: text(formData.get("category_id")),
      happened_on: text(formData.get("happened_on")) ?? todayIn(timeZone),
    })
    .select("id")
    .single();
  assertOk("Adding the evidence", error);

  const file = formData.get("image");
  if (created && file instanceof File && file.size > 0) {
    // The win is already saved, so a photo that fails to upload costs the
    // picture rather than the entry.
    try {
      await attachProofPhoto("entry", created.id, formData);
    } catch {
      // Swallowed on purpose: reporting it would invite a retry that
      // stacks the same win twice. The photo can be added from the win.
    }
  }
  refresh();
}

/** Corrects a hand-written win: what it was, when, and where it belongs. */
export async function updateEvidenceEntry(id: string, formData: FormData) {
  const title = text(formData.get("title"));
  if (!title) return;

  const happenedOn = text(formData.get("happened_on"));
  const db = supabaseAdmin();
  const { error } = await db
    .from("evidence_entries")
    .update({
      title,
      note: text(formData.get("note")),
      category_id: text(formData.get("category_id")),
      // A cleared date keeps the one it had rather than failing the save.
      ...(happenedOn && /^\d{4}-\d{2}-\d{2}$/.test(happenedOn) ? { happened_on: happenedOn } : {}),
    })
    .eq("id", id);
  assertOk("Updating the win", error);
  refresh();
}

export async function deleteEvidenceEntry(id: string) {
  const db = supabaseAdmin();
  const { error } = await db.from("evidence_entries").delete().eq("id", id);
  assertOk("Removing the evidence", error);
  refresh();
}

function programFields(formData: FormData) {
  const number = (value: FormDataEntryValue | null) => {
    const raw = text(value);
    if (!raw) return null;
    // Strip currency formatting so "$1,200" is accepted as typed.
    const parsed = Number(raw.replace(/[^0-9.]/g, ""));
    return Number.isFinite(parsed) ? parsed : null;
  };

  const tier = number(formData.get("cost_tier"));
  const evergreen = formData.get("evergreen") === "on";
  return {
    name: text(formData.get("name")),
    provider: text(formData.get("provider")),
    cost: number(formData.get("cost")),
    cost_tier: tier ? Math.max(1, Math.min(5, Math.round(tier))) : null,
    cadence: (text(formData.get("cadence")) as ProgramCadence | null) ?? "self_paced",
    commitment: text(formData.get("commitment")),
    goal_id: text(formData.get("goal_id")),
    status: (text(formData.get("status")) as ProgramStatus | null) ?? "active",
    started_on: text(formData.get("started_on")),
    // The constraint rejects an evergreen program that also has an end date,
    // so the checkbox wins over whatever is left in the date field.
    ends_on: evergreen ? null : text(formData.get("ends_on")),
    evergreen,
    url: text(formData.get("url")),
    notes: text(formData.get("notes")),
  };
}

export async function addProgram(formData: FormData) {
  const fields = programFields(formData);
  if (!fields.name) return;

  const db = supabaseAdmin();
  const { error } = await db.from("programs").insert({ ...fields, name: fields.name });
  assertOk("Adding the program", error);
  refresh();
}

export async function updateProgram(id: string, formData: FormData) {
  const fields = programFields(formData);
  if (!fields.name) return;

  const db = supabaseAdmin();
  const { error } = await db
    .from("programs")
    .update({ ...fields, name: fields.name })
    .eq("id", id);
  assertOk("Updating the program", error);
  refresh();
}

/**
 * Attaching a program to a goal saves on its own rather than riding along
 * with the whole edit form. An uncontrolled select loses its selection to any
 * re-render, which made the pairing look like it simply refused to save.
 */
export async function setProgramGoal(id: string, goalId: string) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("programs")
    .update({ goal_id: goalId === "" ? null : goalId })
    .eq("id", id);
  assertOk("Attaching the program to a goal", error);
  refresh();
}

export async function deleteProgram(id: string) {
  const db = supabaseAdmin();
  const { error } = await db.from("programs").delete().eq("id", id);
  assertOk("Removing the program", error);
  refresh();
}

/**
 * The whole point of the tab: one tap records that you actually showed up,
 * which is what separates a program you're using from one you only bought.
 */
export async function logProgramEngagement(id: string, day: string) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("program_engagements")
    .upsert({ program_id: id, engaged_on: day }, { onConflict: "program_id,engaged_on" });
  assertOk("Logging the session", error);
  refresh();
}

function habitFields(formData: FormData) {
  // Day chips: only the ticked days come through.
  const weekdays = [
    ...new Set(
      formData
        .getAll("weekdays")
        .map((value) => Number(value))
        .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6),
    ),
  ].sort((a, b) => a - b);
  // Some days chosen is a schedule; none, or all seven, is simply every day.
  // (The database rejects a "chosen days" habit with no days.)
  // The form says which of the three rhythms was picked; the day chips and
  // the weekly number are both submitted regardless, so only the one that
  // belongs to the answer is read.
  const rhythm = text(formData.get("rhythm"));
  const chosenDays =
    rhythm !== "daily" && rhythm !== "week" && weekdays.length > 0 && weekdays.length < 7;
  const perWeek = Number(text(formData.get("weekly_target")) ?? "");
  const weeklyTarget =
    rhythm === "week" && Number.isInteger(perWeek) ? Math.max(1, Math.min(6, perWeek)) : null;

  const target = Number(text(formData.get("target_per_day")) ?? "1");

  return {
    name: text(formData.get("name")),
    detail: text(formData.get("detail")),
    cue: text(formData.get("cue")),
    category_id: text(formData.get("category_id")),
    goal_id: text(formData.get("goal_id")),
    repeat_kind: (chosenDays ? "weekdays" : "daily") as HabitRepeat,
    weekdays: chosenDays ? weekdays : [],
    weekly_target: weeklyTarget,
    target_per_day: Number.isFinite(target) ? Math.max(1, Math.min(50, Math.round(target))) : 1,
    slot: (text(formData.get("slot")) as HabitSlot | null) ?? "anytime",
    ends_on: text(formData.get("ends_on")),
  };
}

/**
 * Sets the rhythm of several habits at once: each is either every day or a
 * number of times a week. The fields are `rhythm:<habit id>`.
 */
export async function setHabitRhythms(formData: FormData) {
  const db = supabaseAdmin();
  for (const [field, value] of formData.entries()) {
    if (!field.startsWith("rhythm:")) continue;
    const id = field.slice("rhythm:".length);
    if (!UUID.test(id)) continue;
    const perWeek = Number(value);
    const weekly = Number.isInteger(perWeek) && perWeek >= 1 && perWeek <= 6 ? perWeek : null;
    const { error } = await db
      .from("habits")
      .update(
        weekly === null
          ? { weekly_target: null }
          : // A weekly number replaces any set days: it is one or the other.
            { weekly_target: weekly, repeat_kind: "daily" as HabitRepeat, weekdays: [] },
      )
      .eq("id", id);
    assertOk("Setting how often", error);
  }
  await saveJournalEntry(RIGHT_SIZED_KEY, todayIn(await getTimezone()));
  refresh();
}

/**
 * Ties several daily items to their moments at once. The fields are
 * `cue:<floor|habit>:<id>`; an item with nothing picked is left as it was.
 */
export async function setCues(formData: FormData) {
  const db = supabaseAdmin();
  for (const [field, value] of formData.entries()) {
    if (!field.startsWith("cue:")) continue;
    const [, kind, id] = field.split(":");
    const cue = text(value);
    if (!cue || !UUID.test(id ?? "")) continue;
    const { error } =
      kind === "habit"
        ? await db
            .from("habits")
            .update({ cue: cue.slice(0, 80) })
            .eq("id", id)
        : await db
            .from("goals")
            .update({ cue: cue.slice(0, 80) })
            .eq("id", id)
            .eq("tier", "atomic");
    assertOk("Saving the moment", error);
  }
  // A floor item's bad-day version, where one was written.
  for (const [field, value] of formData.entries()) {
    if (!field.startsWith("small:")) continue;
    const id = field.slice("small:".length);
    const small = text(value);
    if (!small || !UUID.test(id)) continue;
    const { error } = await db
      .from("goals")
      .update({ floor: small.slice(0, 120) })
      .eq("id", id)
      .eq("tier", "atomic");
    assertOk("Saving the bad-day version", error);
  }
  // Asked once: whatever was skipped was skipped on purpose.
  await saveJournalEntry(CUED_KEY, todayIn(await getTimezone()));
  refresh();
}

export async function addHabit(formData: FormData) {
  const { name, ...fields } = habitFields(formData);
  if (!name) return;

  const db = supabaseAdmin();
  const { error } = await db.from("habits").insert({
    ...fields,
    name,
    // The database's own "today" is UTC, which in the Americas is tomorrow
    // by early evening — and a habit added then would not be due until then.
    started_on: todayIn(await getTimezone()),
  });
  assertOk("Adding the habit", error);
  refresh();
}

export async function updateHabit(id: string, formData: FormData) {
  const { name, ...fields } = habitFields(formData);
  if (!name) return;

  const db = supabaseAdmin();
  const { error } = await db
    .from("habits")
    .update({ ...fields, name })
    .eq("id", id);
  assertOk("Updating the habit", error);
  refresh();
}

/** Archiving keeps the history; deleting would throw away the streak. */
/** Puts a floor item that was let go back on the floor. */
export async function restoreFloorItem(id: string) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("goals")
    .update({ status: "active" })
    .eq("id", id)
    .eq("tier", "atomic");
  assertOk("Bringing the floor item back", error);
  refresh();
}

export async function archiveHabit(id: string, archived: boolean) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("habits")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id);
  assertOk("Archiving the habit", error);
  refresh();
}

export async function deleteHabit(id: string) {
  const db = supabaseAdmin();
  const { error } = await db.from("habits").delete().eq("id", id);
  assertOk("Removing the habit", error);
  refresh();
}

/**
 * Steps a habit's count for a day. Habits asking for one rep toggle; habits
 * asking for several count up and wrap back to zero once the target is met.
 */
export async function stepHabitLog(id: string, day: string, target: number) {
  const db = supabaseAdmin();
  const { data: existing, error: readError } = await db
    .from("habit_logs")
    .select("id, count")
    .eq("habit_id", id)
    .eq("logged_on", day)
    .maybeSingle();
  assertOk("Reading the day's log", readError);

  const next = (existing?.count ?? 0) + 1;

  if (!existing) {
    const { error } = await db
      .from("habit_logs")
      .insert({ habit_id: id, logged_on: day, count: 1 });
    assertOk("Logging the habit", error);
  } else if (next > target) {
    const { error } = await db.from("habit_logs").delete().eq("id", existing.id);
    assertOk("Clearing the day", error);
  } else {
    const { error } = await db.from("habit_logs").update({ count: next }).eq("id", existing.id);
    assertOk("Updating the count", error);
  }
  refresh();
}

/**
 * Logs a day without the toggle. `toggleHabitDay` and `stepHabitLog` are for
 * a finger on a button, where tapping twice should undo; a sync runs whenever
 * the app opens, so it has to be able to say "this day is logged" repeatedly
 * without the second run clearing the first.
 */
async function ensureGoalDayLogged(goalId: string, day: string) {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("goal_completions")
    .select("id")
    .eq("goal_id", goalId)
    .eq("completed_on", day)
    .maybeSingle();
  assertOk("Reading the day's log", error);
  if (data) return;

  const { error: insertError } = await db
    .from("goal_completions")
    .insert({ goal_id: goalId, completed_on: day });
  assertOk("Logging the day", insertError);
}

async function ensureHabitDayLogged(habitId: string, day: string, target: number) {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("habit_logs")
    .select("id, count")
    .eq("habit_id", habitId)
    .eq("logged_on", day)
    .maybeSingle();
  assertOk("Reading the day's log", error);

  if (!data) {
    const { error: insertError } = await db
      .from("habit_logs")
      .insert({ habit_id: habitId, logged_on: day, count: target });
    assertOk("Logging the habit", insertError);
    return;
  }
  // An existing partial count is topped up to the target rather than
  // replaced, so a manual tap is never undone by a later sync.
  if (data.count >= target) return;
  const { error: updateError } = await db
    .from("habit_logs")
    .update({ count: target })
    .eq("id", data.id);
  assertOk("Updating the count", updateError);
}

/**
 * Pulls a day's Strava activities in and ticks whatever they are linked to.
 * Safe to run on every page load: an activity is recorded by its Strava id
 * and only ever applied once, so nothing is double-logged and a day you
 * cleared by hand stays cleared.
 */
export async function syncStravaDay(day: string): Promise<number> {
  if (!stravaConfigured()) return 0;

  const activities = await listActivitiesBetween(day, day);
  if (activities === null) return 0;

  const db = supabaseAdmin();
  const [seenResult, linksResult, habitsResult] = await Promise.all([
    db.from("strava_activities").select("id, applied").eq("local_date", day),
    db.from("strava_links").select("*"),
    db.from("habits").select("id, target_per_day"),
  ]);
  assertOk("Reading synced activities", seenResult.error);
  assertOk("Reading the Strava links", linksResult.error);
  assertOk("Reading habits", habitsResult.error);

  const applied = new Set(
    ((seenResult.data ?? []) as { id: number; applied: boolean }[])
      .filter((row) => row.applied)
      .map((row) => row.id),
  );
  const links = (linksResult.data ?? []) as StravaLinkRow[];
  const targets = new Map(
    ((habitsResult.data ?? []) as { id: string; target_per_day: number }[]).map((habit) => [
      habit.id,
      habit.target_per_day,
    ]),
  );

  let logged = 0;
  for (const activity of activities) {
    // Already ticked what it points at. Leave it alone — re-applying would
    // undo a day you had cleared by hand.
    if (applied.has(activity.id)) continue;

    const link = links.find((row) => row.sport_type === activity.sportType);
    if (link?.goal_id) {
      await ensureGoalDayLogged(link.goal_id, activity.localDate);
      logged += 1;
    } else if (link?.habit_id) {
      await ensureHabitDayLogged(
        link.habit_id,
        activity.localDate,
        targets.get(link.habit_id) ?? 1,
      );
      logged += 1;
    }

    const { error } = await db.from("strava_activities").upsert(
      {
        id: activity.id,
        sport_type: activity.sportType,
        name: activity.name,
        local_date: activity.localDate,
        distance_m: activity.distanceM,
        moving_s: activity.movingS,
        // An unlinked activity is recorded but not marked applied, so it is
        // shown on the day and picked up by the next sync once you do point
        // its sport type at something.
        applied: link !== undefined,
      },
      { onConflict: "id" },
    );
    assertOk("Recording the activity", error);
  }

  if (logged > 0) refresh();
  return logged;
}

/** Points a sport type at a non-negotiable, a habit, or nothing. */
export async function setStravaLink(sportType: string, formData: FormData) {
  const target = text(formData.get("target"));
  const db = supabaseAdmin();

  if (!target) {
    const { error } = await db.from("strava_links").delete().eq("sport_type", sportType);
    assertOk("Clearing the link", error);
    refresh();
    return;
  }

  const [kind, id] = target.split(":");
  const { error } = await db.from("strava_links").upsert(
    {
      sport_type: sportType,
      goal_id: kind === "goal" ? id : null,
      habit_id: kind === "habit" ? id : null,
    },
    { onConflict: "owner_id,sport_type" },
  );
  assertOk("Saving the link", error);
  refresh();
}

export async function disconnectStrava() {
  const db = supabaseAdmin();
  const { error } = await db
    .from("strava_accounts")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");
  assertOk("Disconnecting Strava", error);
  // The links and the activity history are kept: reconnecting should not mean
  // setting the mapping up again, and the log entries already made stand on
  // their own.
  refresh();
}

export async function addCategory(formData: FormData) {
  const name = text(formData.get("name"));
  if (!name) return;

  const db = supabaseAdmin();
  const { data: existing, error: readError } = await db
    .from("categories")
    .select("sort_order, color_slot")
    .order("sort_order", { ascending: false });
  assertOk("Reading category order", readError);

  const rows = existing ?? [];
  // Slots are handed out in the palette's fixed order. Past eight categories
  // they repeat — the name is always shown alongside, so colour is never the
  // only thing telling two apart.
  const used = new Set(rows.map((row) => row.color_slot));
  const nextSlot =
    [1, 2, 3, 4, 5, 6, 7, 8].find((slot) => !used.has(slot)) ?? (rows.length % PALETTE_SLOTS) + 1;

  const { error } = await db.from("categories").insert({
    name,
    sort_order: (rows[0]?.sort_order ?? 0) + 1,
    color_slot: nextSlot,
  });
  // A duplicate name is a slip, not a failure worth throwing an error page for.
  if (error && !error.message.includes("duplicate key")) {
    assertOk("Adding the category", error);
  }
  refresh();
}

export async function renameCategory(id: string, formData: FormData) {
  const name = text(formData.get("name"));
  if (!name) return;

  const db = supabaseAdmin();
  const { error } = await db.from("categories").update({ name }).eq("id", id);
  assertOk("Renaming the category", error);
  refresh();
}

/** Goals keep their place on the board; they just lose the label. */
export async function deleteCategory(id: string) {
  const db = supabaseAdmin();
  const { error } = await db.from("categories").delete().eq("id", id);
  assertOk("Removing the category", error);
  refresh();
}

export async function addAvoidanceItem(formData: FormData) {
  const idea = text(formData.get("idea"));
  if (!idea) return;

  const db = supabaseAdmin();
  const { error } = await db.from("avoidance_items").insert({
    idea,
    priority: (text(formData.get("priority")) as IdeaPriority | null) ?? "medium",
    revisit_on: text(formData.get("revisit_on")),
    replaces: text(formData.get("replaces")),
  });
  assertOk("Parking the idea", error);
  refresh();
}

/**
 * Part 04's rule, enforced rather than trusted: an idea only leaves the list
 * when a finished macro goal has paid for it.
 */
export async function promoteAvoidanceItem(id: string) {
  const { creditsAvailable } = await getAvoidanceBoard();
  if (creditsAvailable < 1) {
    throw new Error("Finish a macro goal before pulling anything off the Avoidance List.");
  }

  const db = supabaseAdmin();
  const { data: item, error: readError } = await db
    .from("avoidance_items")
    .select("*")
    .eq("id", id)
    .is("promoted_at", null)
    .maybeSingle();
  assertOk("Finding the parked idea", readError);
  if (!item) return;

  const { data: goal, error: insertError } = await db
    .from("goals")
    .insert({ tier: "macro", title: item.idea, detail: item.replaces })
    .select("id")
    .single();
  assertOk("Promoting the idea to a macro goal", insertError);

  const { error: updateError } = await db
    .from("avoidance_items")
    .update({ promoted_at: new Date().toISOString(), promoted_goal_id: goal!.id })
    .eq("id", id);
  assertOk("Marking the idea promoted", updateError);
  refresh();
}

export async function deleteAvoidanceItem(id: string) {
  const db = supabaseAdmin();
  const { error } = await db.from("avoidance_items").delete().eq("id", id);
  assertOk("Removing the parked idea", error);
  refresh();
}

export async function saveJournalEntry(promptKey: string, response: string) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("journal_entries")
    .upsert(
      { prompt_key: promptKey, response: response.trim() || null },
      { onConflict: "owner_id,prompt_key" },
    );
  assertOk("Saving the journal entry", error);
  refresh();
}

/**
 * Starts a twelve-week season from this week's Monday. A season already
 * standing is closed first and what it came to is kept, so starting the next
 * one never throws the last one away.
 */
export async function startSeason(formData: FormData) {
  const timeZone = await getTimezone();
  const report = await getSeasonReport(timeZone);
  const start = weekStartOf(todayIn(timeZone));
  // Restarted in the week it began, there is nothing behind it to file.
  if (report && report.season.start < start) {
    const lastDay = new Date(`${start}T00:00:00Z`);
    lastDay.setUTCDate(lastDay.getUTCDate() - 1);
    const closed: PastSeason = {
      ...report.season,
      // Filed for the days it actually ran, not the twelve weeks it planned.
      end: report.standing.over ? report.standing.end : lastDay.toISOString().slice(0, 10),
      wins: report.wins,
      daysShownUp: report.daysShownUp,
      commitmentsKept: report.commitmentsKept,
      commitmentsMade: report.commitmentsMade,
      finished: report.finished,
    };
    // Oldest first in storage; a couple of years of seasons is plenty.
    const past = [...report.past].reverse();
    await saveJournalEntry(PAST_SEASONS_KEY, JSON.stringify([...past, closed].slice(-8)));
  }
  const season: Season = {
    start,
    name: (text(formData.get("season_name")) ?? "").slice(0, 60) || null,
  };
  await saveJournalEntry(SEASON_KEY, JSON.stringify(season));
}

/**
 * Names the one person the week is sent to. A phone number is optional: with
 * one, "send" opens a message already addressed to them.
 */
export async function saveWeekPartner(formData: FormData) {
  const name = (text(formData.get("partner_name")) ?? "").slice(0, 60);
  // Digits and a leading plus only — it ends up in a link.
  const phone = (text(formData.get("partner_phone")) ?? "").replace(/[^\d+]/g, "").slice(0, 20);
  await saveJournalEntry(PARTNER_NAME_KEY, name);
  await saveJournalEntry(PARTNER_PHONE_KEY, name ? phone : "");
}

/** The identity statement, saved from a form rather than on blur. */
export async function saveNorthStar(formData: FormData) {
  await saveJournalEntry(NORTH_STAR_KEY, String(formData.get("north_star") ?? ""));
}

export async function saveWeeklyReview(formData: FormData) {
  const timeZone = await getTimezone();
  const asked = text(formData.get("week_start"));
  // Whatever arrives is snapped to its Monday, so a week has one review.
  const weekStart = weekStartOf(
    asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : todayIn(timeZone),
  );
  const sunday = new Date(`${weekStart}T00:00:00Z`);
  sunday.setUTCDate(sunday.getUTCDate() + 6);
  const weekOver = sunday.toISOString().slice(0, 10) < todayIn(timeZone);
  const rawScore = text(formData.get("consistency_pct"));
  const score = rawScore === null ? Number.NaN : Number(rawScore);

  const db = supabaseAdmin();
  const { error } = await db.from("weekly_reviews").upsert(
    {
      week_start: weekStart,
      biggest_win: text(formData.get("biggest_win")),
      lesson: text(formData.get("lesson")),
      next_change: text(formData.get("next_change")),
      // Kept only once the week is over: closed on a Saturday, the figure
      // would be six days' worth, frozen. Until then the live count is shown.
      consistency_pct:
        Number.isFinite(score) && weekOver ? Math.max(0, Math.min(100, Math.round(score))) : null,
    },
    { onConflict: "owner_id,week_start" },
  );
  assertOk("Saving the weekly review", error);

  // An item that kept slipping got one question, and this is its answer.
  for (const [field, value] of formData.entries()) {
    if (!field.startsWith("fix:")) continue;
    const [, kind, id] = field.split(":");
    if (!UUID.test(id ?? "")) continue;
    const answer = String(value);
    if (kind === "floor") {
      const small = text(formData.get(`small:${id}`));
      if (answer === "smaller" && small) {
        const { error: fixError } = await db.from("goals").update({ floor: small }).eq("id", id);
        assertOk("Saving the smaller version", fixError);
      } else if (answer === "drop") {
        const { error: fixError } = await db
          .from("goals")
          .update({ status: "archived" })
          .eq("id", id)
          .eq("tier", "atomic");
        assertOk("Letting the floor item go", fixError);
      }
    } else if (kind === "habit") {
      const perWeek = Number(answer);
      if (Number.isInteger(perWeek) && perWeek >= 1 && perWeek <= 6) {
        const { error: fixError } = await db
          .from("habits")
          .update({ weekly_target: perWeek, repeat_kind: "daily" as HabitRepeat, weekdays: [] })
          .eq("id", id);
        assertOk("Making the habit smaller", fixError);
      } else if (answer === "drop") {
        const { error: fixError } = await db
          .from("habits")
          .update({ archived_at: new Date().toISOString() })
          .eq("id", id);
        assertOk("Letting the habit go", fixError);
      }
    }
  }

  // The review ends in next week's commitments: at most three steps, each
  // either picked from a goal's open steps or written on the spot. Only a
  // form that asked the question changes them.
  if (formData.get("plans") !== null) {
    const planDate = new Date(`${weekStart}T00:00:00Z`);
    planDate.setUTCDate(planDate.getUTCDate() + 7);
    const planWeek = planDate.toISOString().slice(0, 10);

    // "Still want it?" answered no: the goal goes back to waiting its turn.
    const shelved = formData
      .getAll("shelve")
      .map(String)
      .filter((id) => UUID.test(id));
    if (shelved.length > 0) {
      const { error: shelveError } = await db
        .from("goals")
        .update({ stage: "shelved" })
        .in("id", shelved)
        .eq("tier", "macro");
      assertOk("Setting the goal down", shelveError);
    }

    const picked = formData
      .getAll("commit")
      .map(String)
      .filter((id) => UUID.test(id));

    for (const [field, value] of formData.entries()) {
      if (!field.startsWith("new_step:")) continue;
      const parentId = field.slice("new_step:".length);
      const title = text(value);
      if (!title || !UUID.test(parentId)) continue;
      const { data: parent, error: parentError } = await db
        .from("goals")
        .select("category_id, target_on")
        .eq("id", parentId)
        // A step is written under a goal, never under another step.
        .eq("tier", "macro")
        .maybeSingle();
      assertOk("Reading the goal", parentError);
      if (!parent) continue;
      const { data: created, error: createError } = await db
        .from("goals")
        .insert({
          tier: "micro",
          title,
          parent_id: parentId,
          category_id: parent.category_id,
          target_on: parent.target_on,
        })
        .select("id")
        .single();
      assertOk("Adding the step", createError);
      if (created) picked.push(created.id);
    }

    // A commitment already kept stays kept: only open ones are replaced by
    // what the form says, and the kept ones count toward the three.
    const { data: keptRows, error: keptError } = await db
      .from("goals")
      .select("id")
      .eq("committed_week", planWeek)
      .eq("status", "done");
    assertOk("Counting commitments already kept", keptError);
    const kept = (keptRows ?? []).length;
    const commitments = [...new Set(picked)].slice(0, Math.max(0, WEEK_COMMITMENTS - kept));
    // Clear first, so un-ticking one in an edited review takes it off the week.
    const { error: clearError } = await db
      .from("goals")
      .update({ committed_week: null })
      .eq("committed_week", planWeek)
      .eq("status", "active");
    assertOk("Clearing the week's commitments", clearError);
    if (commitments.length > 0) {
      const { error: commitError } = await db
        .from("goals")
        .update({ committed_week: planWeek })
        .in("id", commitments)
        // Only a step can be committed to, whatever id arrives.
        .in("tier", ["micro", "mini"]);
      assertOk("Committing to the week", commitError);
    }
  }

  refresh();
  // Closing last week's review moves the default on to the new week, so the
  // screen is pointed back at the one just closed — where "Week closed" and
  // the share button are.
  redirect(`/review?week=${weekStart}`);
}

/**
 * Sends one notification to the device asking for it, straight away. The
 * evening reminder only arrives when there is something to say, which makes
 * it hard to tell "nothing to say" from "not working"; this settles it.
 */
export async function sendTestReminder(endpoint: string): Promise<"sent" | "gone" | "failed"> {
  if (!pushConfigured() || typeof endpoint !== "string") return "failed";
  const db = supabaseAdmin();
  const { data: subscription, error } = await db
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("endpoint", endpoint)
    .maybeSingle();
  assertOk("Finding this device", error);
  if (!subscription) return "gone";
  const origin = (await headers()).get("origin") ?? `https://${(await headers()).get("host")}`;
  try {
    const delivered = await sendPush(
      subscription,
      {
        title: "Reminders are working",
        body: "This is where the evening reminder will arrive.",
        url: "/more",
      },
      origin,
    );
    if (!delivered) {
      await db.from("push_subscriptions").delete().eq("id", subscription.id);
      return "gone";
    }
    return "sent";
  } catch {
    return "failed";
  }
}

const PUSH_HOSTS = [
  "push.apple.com",
  "fcm.googleapis.com",
  "push.services.mozilla.com",
  "notify.windows.com",
];
const MAX_DEVICES = 5;

/**
 * Remembers a device for the evening reminder. Keyed by the endpoint the
 * browser was given, so turning reminders on twice is the same as once.
 */
export async function savePushSubscription(
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
  timeZone: string,
) {
  // Only the push services browsers actually use. The reminder run posts to
  // whatever is stored here, so it must not be an address of someone's choosing.
  let host: string;
  try {
    host = new URL(subscription.endpoint).hostname;
  } catch {
    return;
  }
  if (
    !subscription.endpoint.startsWith("https://") ||
    !PUSH_HOSTS.some((ok) => host === ok || host.endsWith(`.${ok}`))
  ) {
    return;
  }
  if (!subscription.keys?.p256dh || !subscription.keys.auth) return;

  const db = supabaseAdmin();
  // A handful of devices at most. Past that, the oldest are let go.
  const { data: existing } = await db
    .from("push_subscriptions")
    .select("id, endpoint")
    .order("created_at", { ascending: false });
  const stale = (existing ?? [])
    .filter((row) => row.endpoint !== subscription.endpoint)
    .slice(MAX_DEVICES - 1);
  for (const row of stale) await db.from("push_subscriptions").delete().eq("id", row.id);

  const { error } = await db.from("push_subscriptions").upsert(
    {
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
      time_zone: isValidTimezone(timeZone) ? timeZone : "UTC",
    },
    { onConflict: "endpoint" },
  );
  assertOk("Turning reminders on", error);
}

export async function removePushSubscription(endpoint: string) {
  const db = supabaseAdmin();
  const { error } = await db.from("push_subscriptions").delete().eq("endpoint", endpoint);
  assertOk("Turning reminders off", error);
}

/**
 * Takes days off on purpose — sick, travelling, resting. A paused day is not
 * asked for: it neither spends a reserve nor ends the run. Pauses are kept as
 * a list so that past ones go on being honoured when the run is recounted.
 */
export async function startPause(formData: FormData) {
  const today = todayIn(await getTimezone());
  const asked = text(formData.get("until"));
  // No date, or one that makes no sense, means "tomorrow too": the tap was
  // still a request to pause, and doing nothing would look like a failure.
  const tomorrow = new Date(`${today}T00:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const until =
    asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked >= today
      ? asked
      : tomorrow.toISOString().slice(0, 10);

  // Capped: past a month this is not a pause, and the run should say so.
  const limit = new Date(`${today}T00:00:00Z`);
  limit.setUTCDate(limit.getUTCDate() + MAX_PAUSE_DAYS - 1);
  const to = until > limit.toISOString().slice(0, 10) ? limit.toISOString().slice(0, 10) : until;

  const db = supabaseAdmin();
  const { data, error } = await db
    .from("journal_entries")
    .select("response")
    .eq("prompt_key", PAUSES_KEY)
    .maybeSingle();
  assertOk("Reading pauses", error);

  // A new pause takes over from one already running. The days that one has
  // already covered are kept — dropping them would turn rest into misses.
  const dayBefore = new Date(`${today}T00:00:00Z`);
  dayBefore.setUTCDate(dayBefore.getUTCDate() - 1);
  const yesterday = dayBefore.toISOString().slice(0, 10);
  const earlier = parsePauses(data?.response)
    .map((pause) => (pause.to >= today ? { ...pause, to: yesterday } : pause))
    .filter((pause) => pause.from <= pause.to);
  const pauses = [...earlier, { from: today, to, why: text(formData.get("why")) }];
  await saveJournalEntry(PAUSES_KEY, JSON.stringify(pauses));
}

/** Ends the running pause as of yesterday, so today is asked for again. */
export async function endPause() {
  const today = todayIn(await getTimezone());
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("journal_entries")
    .select("response")
    .eq("prompt_key", PAUSES_KEY)
    .maybeSingle();
  assertOk("Reading pauses", error);

  const yesterday = new Date(`${today}T00:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const until = yesterday.toISOString().slice(0, 10);

  const pauses = parsePauses(data?.response)
    .map((pause) => (pause.from <= today && today <= pause.to ? { ...pause, to: until } : pause))
    // A pause started and ended on the same day never covered a full day.
    .filter((pause) => pause.from <= pause.to);
  await saveJournalEntry(PAUSES_KEY, JSON.stringify(pauses));
}

/**
 * A moment on the winning streak. Not a goal and not a task — there is
 * nothing to finish, so it goes straight down against the day it happened
 * and never comes back as work.
 */
export async function addMoment(formData: FormData) {
  const note = text(formData.get("note"));
  if (!note) return;

  const timeZone = await getTimezone();
  const db = supabaseAdmin();
  const { error } = await db.from("moments").insert({
    note,
    category_id: text(formData.get("category_id")),
    // The day being filled in, when one was passed. Backdating has to date
    // the moment to that day or the streak counts a day that was empty.
    happened_on: text(formData.get("happened_on")) ?? todayIn(timeZone),
  });
  assertOk("Writing the moment down", error);
  refresh();
}

export async function deleteMoment(id: string) {
  const db = supabaseAdmin();
  const { error } = await db.from("moments").delete().eq("id", id);
  assertOk("Removing the moment", error);
  refresh();
}
