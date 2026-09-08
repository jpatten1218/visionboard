import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { STRAVA_STATE_COOKIE } from "@/app/api/strava/connect/route";
import { exchangeCode, stravaConfigured } from "@/lib/strava";

/** Where Strava sends the athlete back once they have said yes or no. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const back = (status: string) => NextResponse.redirect(`${url.origin}/compass?strava=${status}`);

  if (!stravaConfigured()) return back("unconfigured");

  const jar = await cookies();
  const expected = jar.get(STRAVA_STATE_COOKIE)?.value;
  jar.delete(STRAVA_STATE_COOKIE);

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (url.searchParams.get("error")) return back("denied");
  if (!code || !state || !expected || state !== expected) return back("mismatch");

  // The granted scopes are whatever the athlete actually ticked, which can be
  // less than was asked for.
  if (!(url.searchParams.get("scope") ?? "").includes("activity:read")) return back("noscope");

  try {
    await exchangeCode(code);
  } catch {
    return back("failed");
  }
  return back("connected");
}
