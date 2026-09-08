"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { syncStravaDay } from "@/lib/actions";

/**
 * Checks Strava for the day when the screen opens, so a ride or a lift does
 * not have to be entered twice. It runs from an effect rather than during the
 * render because it writes; a page load should never mutate on its own.
 *
 * Once per day per browser tab. Strava rate-limits, the answer rarely changes
 * within a session, and re-syncing on every navigation between tabs would
 * burn the quota for nothing. The button is there for when it does change.
 */
export function StravaSync({ day, isToday }: { day: string; isToday: boolean }) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const router = useRouter();

  function run(force: boolean) {
    const key = `vb:strava:${day}`;
    if (!force) {
      try {
        if (sessionStorage.getItem(key)) return;
      } catch {
        // Private browsing can throw on access; a sync then just runs again.
      }
    }
    try {
      sessionStorage.setItem(key, "1");
    } catch {
      /* Nothing to remember it with — harmless. */
    }

    startTransition(async () => {
      try {
        await syncStravaDay(day);
        setFailed(false);
        router.refresh();
      } catch {
        setFailed(true);
      }
    });
  }

  // Only today syncs on its own. Stepping back through old days should not
  // fire a request per day you look at.
  useEffect(() => {
    if (isToday) run(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, isToday]);

  return (
    <button
      type="button"
      onClick={() => run(true)}
      disabled={pending}
      className="inline-flex min-h-8 items-center gap-1.5 text-xs text-muted disabled:opacity-60"
    >
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor" aria-hidden>
        <path d="M13.8 2 7.2 14.6h3.9L13.8 9l2.7 5.6h3.9L13.8 2zM16.5 14.6 14.9 18l-1.6-3.4h-2.4L14.9 22l3.9-7.4h-2.3z" />
      </svg>
      {pending
        ? "Checking Strava…"
        : failed
          ? "Strava didn't answer — tap to retry"
          : "Check Strava again"}
    </button>
  );
}
