import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { authorizeUrl, stravaConfigured } from "@/lib/strava";

export const STRAVA_STATE_COOKIE = "vb_strava_state";

/** Starts the Strava consent flow. */
export async function GET(request: Request) {
  if (!stravaConfigured()) {
    return NextResponse.json({ error: "Strava is not configured." }, { status: 501 });
  }

  // A one-shot value echoed back by Strava, so a callback that was not
  // started from this browser is rejected rather than acted on.
  const state = randomUUID();
  (await cookies()).set(STRAVA_STATE_COOKIE, state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  const origin = new URL(request.url).origin;
  return NextResponse.redirect(authorizeUrl(origin, state));
}
