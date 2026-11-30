"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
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
import { getAvoidanceBoard } from "@/lib/queries";
import { listActivitiesBetween, stravaConfigured } from "@/lib/strava";
import { requireUnlocked } from "@/lib/gate-server";
import { IMAGE_BUCKET, supabaseAdmin } from "@/lib/supabase";
import { MAX_PAUSE_DAYS, PAUSES_KEY, parsePauses } from "@/lib/pause";
import { NORTH_STAR_KEY } from "@/lib/workbook";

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
  await requireUnlocked();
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
  await requireUnlocked();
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
 * No cap. The counts on the dream board show what you are carrying and you
 * make the call — a tool that refuses is a tool you route around.
 */
export async function promoteToFocus(id: string) {
  await requireUnlocked();
  const db = supabaseAdmin();
  const { error } = await db.from("goals").update({ stage: "focus" }).eq("id", id);
  assertOk("Moving the goal into focus", error);
  refresh();
}

/**
 * One in, one out. Bringing a goal into focus while the board is full means
 * naming the one that makes room for it — both halves of the trade in one
 * decision, so focus cannot grow by accident.
 */
export async function swapIntoFocus(inId: string, outId: string) {
  await requireUnlocked();
  const db = supabaseAdmin();
  const { error: outError } = await db.from("goals").update({ stage: "shelved" }).eq("id", outId);
  assertOk("Shelving the goal that makes room", outError);
  const { error: inError } = await db.from("goals").update({ stage: "focus" }).eq("id", inId);
  assertOk("Moving the goal into focus", inError);
  refresh();
}

/**
 * Names the big one — the single goal that would define the year. Setting it
 * clears any other, so there is only ever one; calling it on the goal that
 * already holds the title takes it away.
 */
export async function setKeystone(id: string, on: boolean) {
  await requireUnlocked();
  const db = supabaseAdmin();
  const { error: clearError } = await db
    .from("goals")
    .update({ keystone: false })
    .eq("tier", "macro")
    .eq("keystone", true);
  assertOk("Clearing the big one", clearError);
  if (on) {
    const { error } = await db.from("goals").update({ keystone: true }).eq("id", id);
    assertOk("Naming the big one", error);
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
  await requireUnlocked();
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

  const ids = (data ?? []).map((row) => row.id);
  const from = ids.indexOf(id);
  const to = from + direction;
  if (from === -1 || to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];

  const table = kind === "floor" ? "goals" : "habits";
  for (const [index, rowId] of ids.entries()) {
    const { error: writeError } = await db
      .from(table)
      .update({ sort_order: index + 1 })
      .eq("id", rowId);
    assertOk("Saving the order", writeError);
  }
  refresh();
}

export async function shelveGoal(id: string) {
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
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

/** Steps already chosen for a day, finished or not. */
async function chosenFor(day: string): Promise<number> {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("goals")
    .select("id")
    .eq("planned_on", day)
    .in("tier", ["micro", "mini"])
    .neq("status", "archived");
  assertOk("Counting the day's work", error);
  return (data ?? []).length;
}

export async function planForDay(id: string, day: string) {
  await requireUnlocked();
  // The cap is held here rather than in each screen that can pick.
  if ((await chosenFor(day)) >= BIG_3) return;
  const db = supabaseAdmin();
  const { error } = await db.from("goals").update({ planned_on: day }).eq("id", id);
  assertOk("Committing to the goal", error);
  refresh();
}

export async function unplanGoal(id: string) {
  await requireUnlocked();
  const db = supabaseAdmin();
  const { error } = await db.from("goals").update({ planned_on: null }).eq("id", id);
  assertOk("Putting the goal back", error);
  refresh();
}

export async function reopenGoal(id: string) {
  await requireUnlocked();
  const db = supabaseAdmin();
  const { error } = await db
    .from("goals")
    .update({ status: "active", completed_at: null })
    .eq("id", id);
  assertOk("Reopening the goal", error);
  refresh();
}

export async function deleteGoal(id: string) {
  await requireUnlocked();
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
  await requireUnlocked();
  await deleteGoal(id);
  redirect("/vision");
}

/**
 * Logs (or un-logs) a habit for a single day. Idempotent per goal per day,
 * enforced by a unique constraint rather than a read-then-write race.
 */
export async function toggleHabitDay(goalId: string, day: string, hitCeiling = false) {
  await requireUnlocked();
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
  await requireUnlocked();
  const db = supabaseAdmin();
  const { error } = await db
    .from("goal_completions")
    .update({ hit_ceiling: hit })
    .eq("goal_id", goalId)
    .eq("completed_on", day);
  assertOk("Marking the ceiling", error);
  refresh();
}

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
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
  const previous = await readProofPath(target, id);
  await writeProofPath(target, id, null);
  if (previous) await supabaseAdmin().storage.from(IMAGE_BUCKET).remove([previous]);
  refresh();
}

export async function removeGoalImage(goalId: string) {
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
  const fields = programFields(formData);
  if (!fields.name) return;

  const db = supabaseAdmin();
  const { error } = await db.from("programs").insert({ ...fields, name: fields.name });
  assertOk("Adding the program", error);
  refresh();
}

export async function updateProgram(id: string, formData: FormData) {
  await requireUnlocked();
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
  await requireUnlocked();
  const db = supabaseAdmin();
  const { error } = await db
    .from("programs")
    .update({ goal_id: goalId === "" ? null : goalId })
    .eq("id", id);
  assertOk("Attaching the program to a goal", error);
  refresh();
}

export async function deleteProgram(id: string) {
  await requireUnlocked();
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
  await requireUnlocked();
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
  const chosenDays = weekdays.length > 0 && weekdays.length < 7;

  const target = Number(text(formData.get("target_per_day")) ?? "1");

  return {
    name: text(formData.get("name")),
    detail: text(formData.get("detail")),
    cue: text(formData.get("cue")),
    category_id: text(formData.get("category_id")),
    goal_id: text(formData.get("goal_id")),
    repeat_kind: (chosenDays ? "weekdays" : "daily") as HabitRepeat,
    weekdays: chosenDays ? weekdays : [],
    target_per_day: Number.isFinite(target) ? Math.max(1, Math.min(50, Math.round(target))) : 1,
    slot: (text(formData.get("slot")) as HabitSlot | null) ?? "anytime",
    ends_on: text(formData.get("ends_on")),
  };
}

export async function addHabit(formData: FormData) {
  await requireUnlocked();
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
  await requireUnlocked();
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
export async function archiveHabit(id: string, archived: boolean) {
  await requireUnlocked();
  const db = supabaseAdmin();
  const { error } = await db
    .from("habits")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id);
  assertOk("Archiving the habit", error);
  refresh();
}

export async function deleteHabit(id: string) {
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
  const name = text(formData.get("name"));
  if (!name) return;

  const db = supabaseAdmin();
  const { error } = await db.from("categories").update({ name }).eq("id", id);
  assertOk("Renaming the category", error);
  refresh();
}

/** Goals keep their place on the board; they just lose the label. */
export async function deleteCategory(id: string) {
  await requireUnlocked();
  const db = supabaseAdmin();
  const { error } = await db.from("categories").delete().eq("id", id);
  assertOk("Removing the category", error);
  refresh();
}

export async function addAvoidanceItem(formData: FormData) {
  await requireUnlocked();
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
  await requireUnlocked();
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
  await requireUnlocked();
  const db = supabaseAdmin();
  const { error } = await db.from("avoidance_items").delete().eq("id", id);
  assertOk("Removing the parked idea", error);
  refresh();
}

export async function saveJournalEntry(promptKey: string, response: string) {
  await requireUnlocked();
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

/** The identity statement, saved from a form rather than on blur. */
export async function saveNorthStar(formData: FormData) {
  await requireUnlocked();
  await saveJournalEntry(NORTH_STAR_KEY, String(formData.get("north_star") ?? ""));
}

export async function saveWeeklyReview(formData: FormData) {
  await requireUnlocked();
  const timeZone = await getTimezone();
  const asked = text(formData.get("week_start"));
  // Whatever arrives is snapped to its Monday, so a week has one review.
  const weekStart = weekStartOf(
    asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : todayIn(timeZone),
  );
  const rawScore = text(formData.get("consistency_pct"));
  const score = rawScore === null ? Number.NaN : Number(rawScore);

  const db = supabaseAdmin();
  const { error } = await db.from("weekly_reviews").upsert(
    {
      week_start: weekStart,
      biggest_win: text(formData.get("biggest_win")),
      lesson: text(formData.get("lesson")),
      next_change: text(formData.get("next_change")),
      consistency_pct: Number.isFinite(score)
        ? Math.max(0, Math.min(100, Math.round(score)))
        : null,
    },
    { onConflict: "owner_id,week_start" },
  );
  assertOk("Saving the weekly review", error);
  refresh();
}

export async function addBook(formData: FormData) {
  await requireUnlocked();
  const title = text(formData.get("title"));
  if (!title) return;

  const db = supabaseAdmin();
  const { error } = await db
    .from("reading_list")
    .insert({ title, why_it_matters: text(formData.get("why_it_matters")) });
  assertOk("Adding the book", error);
  refresh();
}

export async function toggleBookFinished(id: string, finished: boolean) {
  await requireUnlocked();
  const db = supabaseAdmin();
  const { error } = await db
    .from("reading_list")
    .update({ finished_at: finished ? new Date().toISOString() : null })
    .eq("id", id);
  assertOk("Updating the book", error);
  refresh();
}

export async function deleteBook(id: string) {
  await requireUnlocked();
  const db = supabaseAdmin();
  const { error } = await db.from("reading_list").delete().eq("id", id);
  assertOk("Removing the book", error);
  refresh();
}

/**
 * Remembers a device for the evening reminder. Keyed by the endpoint the
 * browser was given, so turning reminders on twice is the same as once.
 */
export async function savePushSubscription(
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
  timeZone: string,
) {
  await requireUnlocked();
  if (!subscription?.endpoint?.startsWith("https://")) return;
  const db = supabaseAdmin();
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
  await requireUnlocked();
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
  await requireUnlocked();
  const today = todayIn(await getTimezone());
  const until = text(formData.get("until"));
  if (!until || !/^\d{4}-\d{2}-\d{2}$/.test(until) || until < today) return;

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

  // A new pause replaces one already running rather than stacking on it.
  const earlier = parsePauses(data?.response).filter((pause) => pause.to < today);
  const pauses = [...earlier, { from: today, to, why: text(formData.get("why")) }];
  await saveJournalEntry(PAUSES_KEY, JSON.stringify(pauses));
}

/** Ends the running pause as of yesterday, so today is asked for again. */
export async function endPause() {
  await requireUnlocked();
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
