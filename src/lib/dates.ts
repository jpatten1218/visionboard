import "server-only";

import { cookies } from "next/headers";

export const TIMEZONE_COOKIE = "vb_tz";

/**
 * Vercel runs in UTC, so a naive `new Date()` would roll the board over to a
 * new day in the late afternoon for anyone in the Americas. The browser writes
 * its IANA zone to a cookie on first load and every "today" is resolved
 * against that instead.
 */
export async function getTimezone(): Promise<string> {
  const raw = (await cookies()).get(TIMEZONE_COOKIE)?.value;
  return isValidTimezone(raw) ? raw : "UTC";
}

export function isValidTimezone(tz: string | undefined): tz is string {
  if (!tz) return false;
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export * from "@/lib/calendar";
