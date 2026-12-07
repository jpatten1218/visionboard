/**
 * Generated from the Supabase schema. Regenerate after any migration rather
 * than hand-editing.
 */

export type GoalTier = "universal" | "macro" | "micro" | "mini" | "atomic";
export type GoalStatus = "active" | "done" | "archived";
export type GoalDomain = "general" | "spiritual" | "relational";
export type IdeaPriority = "low" | "medium" | "high";
export type GoalStage = "dream" | "focus" | "shelved";
export type ProgramCadence =
  | "daily"
  | "weekly"
  | "biweekly"
  | "monthly"
  | "quarterly"
  | "in_person"
  | "self_paced"
  | "none";
export type ProgramStatus = "active" | "completed" | "lapsed" | "not_started";
export type HabitRepeat = "daily" | "weekdays";
export type HabitSlot = "anytime" | "morning" | "afternoon" | "evening";
export type QuoteTheme =
  | "mindset"
  | "presence"
  | "growth"
  | "mystic"
  | "productivity"
  | "psychology"
  | "dreaming"
  | "aspiration";

export type HabitRow = {
  id: string;
  owner_id: string;
  name: string;
  detail: string | null;
  /** The moment that triggers it: "After school drop-off". */
  cue: string | null;
  category_id: string | null;
  /** The macro goal this habit serves, if any. */
  goal_id: string | null;
  repeat_kind: HabitRepeat;
  /** 0 = Sunday. Only meaningful when repeat_kind is "weekdays". */
  weekdays: number[];
  /** "N times a week, any days" (1–6). Null when the habit is tied to days. */
  weekly_target: number | null;
  target_per_day: number;
  slot: HabitSlot;
  started_on: string;
  ends_on: string | null;
  archived_at: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type HabitLogRow = {
  id: string;
  owner_id: string;
  habit_id: string;
  logged_on: string;
  count: number;
  note: string | null;
  created_at: string;
};

export type ProgramRow = {
  id: string;
  owner_id: string;
  name: string;
  provider: string | null;
  cost: number | null;
  cost_tier: number | null;
  cadence: ProgramCadence;
  commitment: string | null;
  goal_id: string | null;
  status: ProgramStatus;
  started_on: string | null;
  ends_on: string | null;
  /** Ongoing with no end date — deliberate, not a missing value. */
  evergreen: boolean;
  url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ProgramEngagementRow = {
  id: string;
  owner_id: string;
  program_id: string;
  engaged_on: string;
  note: string | null;
  created_at: string;
};
export type CheckRating = "low" | "mixed" | "high";

export type CategoryRow = {
  id: string;
  owner_id: string;
  name: string;
  sort_order: number;
  /** 1–8, indexing the fixed categorical palette in globals.css. */
  color_slot: number;
  created_at: string;
};

export type GoalRow = {
  id: string;
  owner_id: string;
  tier: GoalTier;
  parent_id: string | null;
  category_id: string | null;
  /** Optional target, never a deadline — see the workbook on fake timelines. */
  target_on: string | null;
  /** The day you committed to doing it, which is not the day it is due. */
  planned_on: string | null;
  /** The Monday of the week this step was committed to in the weekly review. */
  committed_week: string | null;
  /** The one number the goal is measured by: "workouts", out of a target. */
  measure_label: string | null;
  measure_target: number | null;
  /** The count, when it is kept by hand. */
  measure_value: number;
  /** "manual", or "habits" to count the days the goal's habits were done. */
  measure_source: string;
  /** The day counting began, for a habit-fed measure. */
  measure_since: string | null;
  title: string;
  detail: string | null;
  domain: GoalDomain;
  status: GoalStatus;
  /** Macro goals only: dreamt, in focus now, or waiting its turn. */
  stage: GoalStage;
  check_alignment: CheckRating | null;
  check_energy: CheckRating | null;
  check_impact: CheckRating | null;
  /** Macro goals: the one marked as the year's big one. At most one. */
  keystone: boolean;
  /** Another goal that has to happen first. */
  blocked_by: string | null;
  recommitted_at: string | null;
  dropped_reason: string | null;
  /** What you learned from dropping it, in your own words. */
  dropped_note: string | null;
  dropped_at: string | null;
  floor: string | null;
  ceiling: string | null;
  /** Atomic goals: the moment that triggers it — "After I pour coffee". */
  cue: string | null;
  /** Macro goals: why it matters, the likeliest obstacle, and the plan for it. */
  why: string | null;
  obstacle: string | null;
  obstacle_plan: string | null;
  is_recurring: boolean;
  /**
   * Atomic goals only. Set to a date, the habit belongs to that one day: it
   * shows on Today only then, while its completion stays evidence forever.
   * Null is a standing non-negotiable that comes back every morning.
   */
  one_off_on: string | null;
  board_x: number | null;
  board_y: number | null;
  sort_order: number;
  /** The picture of what you are aiming at. */
  image_path: string | null;
  /** The picture of it actually happening, attached when it was finished. */
  completion_image_path: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type EvidenceEntryRow = {
  id: string;
  owner_id: string;
  title: string;
  note: string | null;
  category_id: string | null;
  happened_on: string;
  /** Photo attached to the win. */
  image_path: string | null;
  created_at: string;
};

export type GoalCompletionRow = {
  id: string;
  owner_id: string;
  goal_id: string;
  completed_on: string;
  hit_ceiling: boolean;
  note: string | null;
  created_at: string;
};

export type AvoidanceItemRow = {
  id: string;
  owner_id: string;
  idea: string;
  priority: IdeaPriority;
  revisit_on: string | null;
  replaces: string | null;
  promoted_at: string | null;
  promoted_goal_id: string | null;
  created_at: string;
};

export type WeeklyReviewRow = {
  id: string;
  owner_id: string;
  week_start: string;
  note: string | null;
  consistency_pct: number | null;
  /** The three answers the review asks for. */
  biggest_win: string | null;
  lesson: string | null;
  next_change: string | null;
  created_at: string;
  updated_at: string;
};

export type JournalEntryRow = {
  id: string;
  owner_id: string;
  prompt_key: string;
  response: string | null;
  created_at: string;
  updated_at: string;
};

export type StravaAccountRow = {
  id: string;
  owner_id: string;
  athlete_id: number;
  athlete_name: string | null;
  access_token: string;
  refresh_token: string;
  expires_at: string;
  scope: string | null;
  created_at: string;
  updated_at: string;
};

/** What to tick when a given Strava sport type turns up. */
export type StravaLinkRow = {
  id: string;
  owner_id: string;
  sport_type: string;
  /** Exactly one of these is set — a non-negotiable, or a habit. */
  goal_id: string | null;
  habit_id: string | null;
  created_at: string;
};

export type StravaActivityRow = {
  /** Strava's own activity id, so re-syncing a day cannot log it twice. */
  id: number;
  owner_id: string;
  sport_type: string;
  name: string | null;
  local_date: string;
  distance_m: number | null;
  moving_s: number | null;
  /** Whether this one has already ticked whatever it is linked to. */
  applied: boolean;
  created_at: string;
};

/** A device that has asked for the evening reminder. */
export type PushSubscriptionRow = {
  id: string;
  owner_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  time_zone: string;
  created_at: string;
};

export type ReadingListRow = {
  id: string;
  owner_id: string;
  title: string;
  why_it_matters: string | null;
  finished_at: string | null;
  sort_order: number;
  created_at: string;
};

export type DailyQuoteRow = {
  id: string;
  owner_id: string;
  /** 0-based position in the 365-day cycle. Contiguous and never shuffled —
      the day index is taken modulo the row count, so a gap would skip a day. */
  sort_order: number;
  text: string;
  author: string | null;
  /** Where it is from, or how it is attributed. Shown small, under the name. */
  source: string | null;
  theme: QuoteTheme;
  created_at: string;
};

export type MomentRow = {
  id: string;
  owner_id: string;
  /** The good thing, in the user's own words. No status: it already happened. */
  note: string;
  category_id: string | null;
  /** The day it happened in the user's zone, so yesterday can be filled in. */
  happened_on: string;
  created_at: string;
};

type TableShape<Row, Required extends keyof Row> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      goals: TableShape<GoalRow, "tier" | "title">;
      categories: TableShape<CategoryRow, "name">;
      evidence_entries: TableShape<EvidenceEntryRow, "title">;
      programs: TableShape<ProgramRow, "name">;
      program_engagements: TableShape<ProgramEngagementRow, "program_id" | "engaged_on">;
      habits: TableShape<HabitRow, "name">;
      habit_logs: TableShape<HabitLogRow, "habit_id" | "logged_on">;
      goal_completions: TableShape<GoalCompletionRow, "goal_id">;
      avoidance_items: TableShape<AvoidanceItemRow, "idea">;
      weekly_reviews: TableShape<WeeklyReviewRow, "week_start">;
      journal_entries: TableShape<JournalEntryRow, "prompt_key">;
      reading_list: TableShape<ReadingListRow, "title">;
      moments: TableShape<MomentRow, "note" | "happened_on">;
      daily_quotes: TableShape<DailyQuoteRow, "sort_order" | "text" | "theme">;
      strava_accounts: TableShape<
        StravaAccountRow,
        "athlete_id" | "access_token" | "refresh_token" | "expires_at"
      >;
      strava_links: TableShape<StravaLinkRow, "sport_type">;
      push_subscriptions: TableShape<PushSubscriptionRow, "endpoint" | "p256dh" | "auth">;
      strava_activities: TableShape<StravaActivityRow, "id" | "sport_type" | "local_date">;
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: {
      goal_tier: GoalTier;
      goal_status: GoalStatus;
      goal_domain: GoalDomain;
      idea_priority: IdeaPriority;
    };
    CompositeTypes: Record<never, never>;
  };
};
