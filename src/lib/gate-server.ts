import "server-only";

import { cookies } from "next/headers";

import { GATE_COOKIE, gateToken, safeEqual } from "@/lib/gate";

/**
 * Whether this request has been let in. With no passcode configured the
 * board runs open and everyone is.
 *
 * The proxy already turns away page requests without the cookie, but it does
 * not see everything: the unlock screen is outside it by necessity, and it
 * shares a layout — and therefore the layout's data and server actions — with
 * the rest of the app. So the layout asks before it loads anything, and every
 * server action asks before it does anything.
 */
export async function isUnlocked(): Promise<boolean> {
  const passcode = process.env.VISION_BOARD_PASSCODE;
  if (!passcode) return true;
  const presented = (await cookies()).get(GATE_COOKIE)?.value ?? "";
  return safeEqual(presented, await gateToken(passcode));
}

/** For the top of a server action: refuses to run for a request not let in. */
export async function requireUnlocked(): Promise<void> {
  if (!(await isUnlocked())) throw new Error("Locked.");
}
