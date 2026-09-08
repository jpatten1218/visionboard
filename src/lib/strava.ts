import "server-only";

import type { StravaAccountRow } from "@/lib/database.types";
import { supabaseAdmin } from "@/lib/supabase";

/**
 * The sport types worth offering. Strava has dozens; these are the ones that
 * plausibly map to something on a board, and an unlisted type simply arrives
 * unlinked rather than being dropped.
 */
export const SPORT_TYPES = [
  "Run",
  "Ride",
  "WeightTraining",
  "Workout",
  "Walk",
  "Hike",
  "Swim",
  "Yoga",
  "Rowing",
  "StairStepper",
  "Elliptical",
  "VirtualRide",
  "VirtualRun",
  "Crossfit",
  "HighIntensityIntervalTraining",
] as const;

export const SPORT_LABEL: Record<string, string> = {
  Run: "Run",
  Ride: "Ride",
  WeightTraining: "Weight training",
  Workout: "Workout",
  Walk: "Walk",
  Hike: "Hike",
  Swim: "Swim",
  Yoga: "Yoga",
  Rowing: "Rowing",
  StairStepper: "Stair stepper",
  Elliptical: "Elliptical",
  VirtualRide: "Virtual ride",
  VirtualRun: "Virtual run",
  Crossfit: "CrossFit",
  HighIntensityIntervalTraining: "HIIT",
};

export function sportLabel(sportType: string): string {
  // Unlisted types still read properly: "TrailRun" becomes "Trail run".
  return (
    SPORT_LABEL[sportType] ??
    sportType.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase())
  );
}

/** Whether the deployment has Strava credentials at all. */
export function stravaConfigured(): boolean {
  return Boolean(process.env.STRAVA_CLIENT_ID && process.env.STRAVA_CLIENT_SECRET);
}

function credentials(): { id: string; secret: string } {
  const id = process.env.STRAVA_CLIENT_ID;
  const secret = process.env.STRAVA_CLIENT_SECRET;
  if (!id || !secret) {
    throw new Error("Strava is not configured. Set STRAVA_CLIENT_ID and STRAVA_CLIENT_SECRET.");
  }
  return { id, secret };
}

export function redirectUri(origin: string): string {
  return `${origin}/api/strava/callback`;
}

/**
 * `activity:read_all` rather than `activity:read`, so private activities are
 * seen too — a workout marked private is still a workout you did.
 */
export function authorizeUrl(origin: string, state: string): string {
  const params = new URLSearchParams({
    client_id: credentials().id,
    redirect_uri: redirectUri(origin),
    response_type: "code",
    approval_prompt: "auto",
    scope: "activity:read_all",
    state,
  });
  return `https://www.strava.com/oauth/authorize?${params}`;
}

type TokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  scope?: string;
  athlete?: { id: number; firstname?: string; lastname?: string };
};

async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  const { id, secret } = credentials();
  const response = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ client_id: id, client_secret: secret, ...body }),
    cache: "no-store",
  });
  if (!response.ok) {
    // Never echo the response body: a token exchange failure can carry the
    // secret back in the error payload.
    throw new Error(`Strava rejected the token request (${response.status}).`);
  }
  return (await response.json()) as TokenResponse;
}

export async function exchangeCode(code: string): Promise<void> {
  const token = await tokenRequest({ code, grant_type: "authorization_code" });
  const name = [token.athlete?.firstname, token.athlete?.lastname].filter(Boolean).join(" ");

  const db = supabaseAdmin();
  const { error } = await db.from("strava_accounts").upsert(
    {
      owner_id: "00000000-0000-0000-0000-000000000001",
      athlete_id: token.athlete?.id ?? 0,
      athlete_name: name || null,
      access_token: token.access_token,
      refresh_token: token.refresh_token,
      expires_at: new Date(token.expires_at * 1000).toISOString(),
      scope: token.scope ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "owner_id" },
  );
  if (error) throw new Error(`Saving the Strava connection: ${error.message}`);
}

export async function getStravaAccount(): Promise<StravaAccountRow | null> {
  const db = supabaseAdmin();
  const { data, error } = await db.from("strava_accounts").select("*").maybeSingle();
  if (error) throw new Error(`Reading the Strava connection: ${error.message}`);
  return (data as StravaAccountRow | null) ?? null;
}

/**
 * A usable access token, refreshed when it is close to expiring. Strava's
 * tokens last six hours; the one-minute margin covers a request that starts
 * just before the boundary.
 */
async function accessToken(): Promise<string | null> {
  const account = await getStravaAccount();
  if (!account) return null;

  if (Date.parse(account.expires_at) - Date.now() > 60_000) return account.access_token;

  const token = await tokenRequest({
    grant_type: "refresh_token",
    refresh_token: account.refresh_token,
  });

  const db = supabaseAdmin();
  const { error } = await db
    .from("strava_accounts")
    .update({
      access_token: token.access_token,
      refresh_token: token.refresh_token,
      expires_at: new Date(token.expires_at * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", account.id);
  if (error) throw new Error(`Refreshing the Strava token: ${error.message}`);

  return token.access_token;
}

export type StravaActivity = {
  id: number;
  sportType: string;
  name: string | null;
  /** The calendar date the activity started, in the athlete's own zone. */
  localDate: string;
  distanceM: number | null;
  movingS: number | null;
};

type RawActivity = {
  id: number;
  name?: string;
  sport_type?: string;
  type?: string;
  start_date_local?: string;
  distance?: number;
  moving_time?: number;
};

/**
 * Activities that started within a window of calendar days. Strava's filter
 * works in epoch seconds against the activity's UTC start, so the window is
 * padded by a day at each end and the exact date is taken afterwards from
 * `start_date_local` — which is already the athlete's own wall clock, and so
 * is the only trustworthy source of "which day was this".
 */
export async function listActivitiesBetween(
  fromDate: string,
  toDate: string,
): Promise<StravaActivity[] | null> {
  const token = await accessToken();
  if (!token) return null;

  const after = Math.floor(Date.parse(`${fromDate}T00:00:00Z`) / 1000) - 86_400;
  const before = Math.floor(Date.parse(`${toDate}T00:00:00Z`) / 1000) + 2 * 86_400;

  const params = new URLSearchParams({
    after: String(after),
    before: String(before),
    per_page: "100",
  });
  const response = await fetch(`https://www.strava.com/api/v3/athlete/activities?${params}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Strava returned ${response.status} listing activities.`);

  const raw = (await response.json()) as RawActivity[];
  return raw
    .map((activity) => ({
      id: activity.id,
      // sport_type is the modern field; type is the legacy one it replaced.
      sportType: activity.sport_type ?? activity.type ?? "Workout",
      name: activity.name ?? null,
      localDate: (activity.start_date_local ?? "").slice(0, 10),
      distanceM: activity.distance ?? null,
      movingS: activity.moving_time ?? null,
    }))
    .filter(
      (activity) =>
        activity.localDate >= fromDate && activity.localDate <= toDate,
    );
}

/** "5.2 mi · 45 min", or just the duration for something with no distance. */
export function describeActivity(activity: {
  distance_m: number | null;
  moving_s: number | null;
}): string {
  const parts: string[] = [];
  if (activity.distance_m && activity.distance_m > 0) {
    parts.push(`${(activity.distance_m / 1609.344).toFixed(1)} mi`);
  }
  if (activity.moving_s && activity.moving_s > 0) {
    parts.push(`${Math.round(activity.moving_s / 60)} min`);
  }
  return parts.join(" · ");
}
