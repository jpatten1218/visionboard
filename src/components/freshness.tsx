"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** How long the app must have been away before it is worth re-reading. */
const STALE_AFTER_MS = 60_000;

/** The device's calendar date, as a comparable string. */
const localDate = () => new Date().toDateString();

/**
 * An installed app is not reopened, it is brought back — sometimes days
 * later, still showing the screen it was left on. This keeps what is on
 * screen true without anything being pulled:
 *
 * - back after more than a minute away → the screen is re-read;
 * - the date has changed, whether the app was away or open the whole time →
 *   re-read at once, so a tick can never land on yesterday;
 * - no connection → nothing is attempted until there is one, because a
 *   failed re-read would replace a readable screen with the browser's
 *   offline page.
 */
export function Freshness() {
  const router = useRouter();

  // The worker that stands in when the phone is offline. Registered for
  // everyone, not only for those who turned reminders on — and only in a
  // real build, so it never gets between a developer and the dev server.
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // No worker is no harm: the app works the same, less the offline page.
    });
  }, []);

  useEffect(() => {
    let hiddenAt: number | null = null;
    let shownOn = localDate();
    let owed = false;
    let midnight: number | undefined;

    function reread() {
      if (!navigator.onLine) {
        owed = true;
        return;
      }
      owed = false;
      shownOn = localDate();
      router.refresh();
    }

    // One timer to the next midnight, re-armed each time it fires, for the
    // app that is simply left open.
    function armMidnight() {
      window.clearTimeout(midnight);
      const next = new Date();
      next.setHours(24, 0, 5, 0);
      midnight = window.setTimeout(() => {
        if (document.visibilityState === "visible") reread();
        armMidnight();
      }, next.getTime() - Date.now());
    }

    function onVisibility() {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      const away = hiddenAt === null ? 0 : Date.now() - hiddenAt;
      hiddenAt = null;
      if (localDate() !== shownOn || away > STALE_AFTER_MS) reread();
    }

    // Restored from the back/forward cache: the page was frozen, not rendered.
    function onShow(event: PageTransitionEvent) {
      if (event.persisted) reread();
    }

    function onOnline() {
      if (owed) reread();
    }

    armMidnight();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", onShow);
    window.addEventListener("online", onOnline);
    return () => {
      window.clearTimeout(midnight);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("online", onOnline);
    };
  }, [router]);

  return null;
}
