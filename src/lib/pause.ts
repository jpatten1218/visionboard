import { nextDay } from "@/lib/calendar";

/** Journal key the pauses are kept under, as a JSON list. */
export const PAUSES_KEY = "pauses";

/** The longest a single pause can run. Longer than this is not a pause. */
export const MAX_PAUSE_DAYS = 30;

export type Pause = { from: string; to: string; why: string | null };

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Reads the stored list, dropping anything malformed rather than throwing. */
export function parsePauses(raw: string | null | undefined): Pause[] {
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (entry): entry is Pause =>
          entry !== null &&
          typeof entry === "object" &&
          ISO.test(entry.from) &&
          ISO.test(entry.to) &&
          entry.from <= entry.to,
      )
      .map((entry) => ({ from: entry.from, to: entry.to, why: entry.why ?? null }));
  } catch {
    return [];
  }
}

/** Every day covered by a pause. */
export function restDaysOf(pauses: Pause[]): Set<string> {
  const days = new Set<string>();
  for (const pause of pauses) {
    let guard = 0;
    for (let day = pause.from; day <= pause.to && guard < MAX_PAUSE_DAYS + 1; day = nextDay(day)) {
      days.add(day);
      guard += 1;
    }
  }
  return days;
}

/** The pause that covers `today`, if there is one. */
export function activePause(pauses: Pause[], today: string): Pause | null {
  return pauses.find((pause) => pause.from <= today && today <= pause.to) ?? null;
}
