import { daysBetween, weekStartOf } from "@/lib/calendar";

/**
 * A season: twelve weeks with an end. Goals with no horizon pile up until
 * they feel forced and get dropped in a batch; a season ends on purpose, with
 * a look back and a fresh choice — so letting a goal go is a decision made at
 * a set point rather than a drift. Twelve weeks is long enough to finish
 * something real and short enough that the end is always in sight.
 */
export const SEASON_WEEKS = 12;

/** Journal keys: the season running now, and the ones that have closed. */
export const SEASON_KEY = "season";
export const PAST_SEASONS_KEY = "seasons_past";

export type Season = {
  /** The Monday it began. */
  start: string;
  /** What it is for, in a few words. Optional. */
  name: string | null;
};

/** What a closed season came to, kept so it can be read back later. */
export type PastSeason = Season & {
  end: string;
  wins: number;
  daysShownUp: number;
  commitmentsKept: number;
  commitmentsMade: number;
  finished: string[];
};

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Reads the stored season. Anything malformed reads as none. */
export function parseSeason(raw: string | null | undefined): Season | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as { start?: unknown; name?: unknown };
    if (typeof value.start !== "string" || !ISO.test(value.start)) return null;
    return {
      // Whatever was stored, a season starts on its Monday.
      start: weekStartOf(value.start),
      name: typeof value.name === "string" && value.name.trim() ? value.name.trim() : null,
    };
  } catch {
    return null;
  }
}

export function parsePastSeasons(raw: string | null | undefined): PastSeason[] {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw) as unknown;
    if (!Array.isArray(value)) return [];
    return value.filter(
      (entry): entry is PastSeason =>
        typeof entry === "object" &&
        entry !== null &&
        typeof (entry as PastSeason).start === "string" &&
        typeof (entry as PastSeason).end === "string",
    );
  } catch {
    return [];
  }
}

function shift(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The Sunday a season ends on. */
export function seasonEnd(season: Season): string {
  return shift(season.start, SEASON_WEEKS * 7 - 1);
}

export type SeasonStanding = {
  /** 1 to 12 while it runs; 12 once it is over. */
  week: number;
  /** Whole days left, today included. Zero once it is over. */
  daysLeft: number;
  end: string;
  /** Past its last day: time to look back and choose again. */
  over: boolean;
  /** The halfway week — worth a second look at what was chosen. */
  midway: boolean;
};

export function seasonStanding(season: Season, today: string): SeasonStanding {
  const end = seasonEnd(season);
  const elapsed = Math.max(0, daysBetween(season.start, today));
  const week = Math.floor(elapsed / 7) + 1;
  const over = today > end;
  return {
    week: Math.min(SEASON_WEEKS, week),
    daysLeft: over ? 0 : daysBetween(today, end) + 1,
    end,
    over,
    midway: !over && week === SEASON_WEEKS / 2 + 1,
  };
}
