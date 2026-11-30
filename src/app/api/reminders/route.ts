import { NextResponse, type NextRequest } from "next/server";

import { isValidTimezone, todayIn } from "@/lib/dates";
import { pushConfigured, sendPush } from "@/lib/push";
import { chooseReminder } from "@/lib/reminders";
import { getMomentum, getWeekReview } from "@/lib/scoreboard";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/**
 * The evening reminder, run once a day by a scheduled job (see vercel.json).
 *
 * Guarded by CRON_SECRET, which Vercel sends as a bearer token on scheduled
 * calls. Without the secret or the push keys this answers 404 and does
 * nothing, so an unconfigured deployment has no reminder endpoint at all.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !pushConfigured()) return new NextResponse(null, { status: 404 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse(null, { status: 404 });
  }

  const db = supabaseAdmin();
  const { data, error } = await db.from("push_subscriptions").select("*");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // The smallest thing that would count: the first floor item, in its
  // bad-day version when it has one. A reminder that names it is an ask; one
  // that doesn't is a nag.
  const { data: first } = await db
    .from("goals")
    .select("title, floor")
    .eq("tier", "atomic")
    .eq("status", "active")
    .is("one_off_on", null)
    .order("sort_order")
    .order("created_at")
    .limit(1)
    .maybeSingle();
  const floor = first ? (first.floor ?? first.title) : null;

  let sent = 0;
  let quiet = 0;
  let removed = 0;
  let failed = 0;

  for (const subscription of data ?? []) {
    const timeZone = isValidTimezone(subscription.time_zone) ? subscription.time_zone : "UTC";
    const [momentum, week] = await Promise.all([getMomentum(timeZone, 1), getWeekReview(timeZone)]);

    // Rest means rest: nothing is sent while a pause is running.
    if (momentum.pause) {
      quiet += 1;
      continue;
    }

    const reminder = chooseReminder({
      today: todayIn(timeZone),
      doneToday: momentum.doneToday,
      run: momentum.run,
      awayDays: momentum.awayDays,
      floor,
      reviewDue: week.due,
    });
    if (!reminder) {
      quiet += 1;
      continue;
    }

    let delivered: boolean;
    try {
      delivered = await sendPush(subscription, reminder, request.nextUrl.origin);
    } catch {
      // A rejected key, a rate limit, a push service having a bad night:
      // this device misses tonight, and the others are still tried.
      failed += 1;
      continue;
    }
    if (delivered) sent += 1;
    else {
      // The device unsubscribed or was wiped. Forget it.
      await db.from("push_subscriptions").delete().eq("id", subscription.id);
      removed += 1;
    }
  }

  return NextResponse.json({ sent, quiet, removed, failed });
}
