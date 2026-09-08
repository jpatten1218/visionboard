import type { ProgramCadence, ProgramStatus } from "@/lib/database.types";

/** A program untouched for this long has quietly become a sunk cost. */
export const IDLE_AFTER_DAYS = 30;

export const CADENCE_LABEL: Record<ProgramCadence, string> = {
  daily: "Daily",
  weekly: "Weekly call",
  biweekly: "Every two weeks",
  monthly: "Monthly",
  quarterly: "Quarterly",
  in_person: "Retreat / in person",
  self_paced: "Self-paced",
  none: "No set commitment",
};

/** Roughly how many times a month the commitment asks something of you. */
export const CADENCE_PER_MONTH: Record<ProgramCadence, number> = {
  daily: 30,
  weekly: 4,
  biweekly: 2,
  monthly: 1,
  quarterly: 0.33,
  in_person: 0.25,
  self_paced: 0,
  none: 0,
};

export const STATUS_LABEL: Record<ProgramStatus, string> = {
  active: "Active",
  completed: "Completed",
  lapsed: "Lapsed",
  not_started: "Never started",
};

/**
 * Reading order on the page. What you are running leads; what you paid for
 * and never opened comes next, because that is the sharpest question on the
 * screen. Completed sits last — it is the one section that is good news, and
 * good news does not need to interrupt.
 */
export const STATUS_ORDER: ProgramStatus[] = ["active", "not_started", "lapsed", "completed"];

export const STATUS_BLURB: Record<ProgramStatus, string> = {
  active: "Running now. Log a session every time you actually show up.",
  not_started: "Paid for and never opened. Start one, or let it go on purpose.",
  lapsed: "You stopped. Worth knowing what it cost and why.",
  completed: "Finished. This is what the money was for.",
};

/** "$30.8k" — a figure for a tile, where the cents are noise. */
export function formatMoneyShort(amount: number): string {
  return amount >= 1000 ? `$${(amount / 1000).toFixed(1)}k` : `$${Math.round(amount)}`;
}

/** `$$$` — the shorthand for "it hurt this much" when the receipt is gone. */
export function costTierLabel(tier: number | null): string {
  if (!tier) return "";
  return "$".repeat(Math.max(1, Math.min(5, tier)));
}

export function formatMoney(amount: number | null): string {
  if (amount === null) return "";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}
