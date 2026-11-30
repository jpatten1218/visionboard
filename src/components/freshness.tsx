"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** How long the app must have been away before it is worth re-reading. */
const STALE_AFTER_MS = 60_000;

/**
 * An installed app is not reopened, it is brought back — sometimes days
 * later, still showing the screen it was left on. Whenever it returns after
 * more than a minute away, the current screen is re-read from the server, so
 * Today is today and the rings are right without anything being pulled.
 */
export function Freshness() {
  const router = useRouter();

  useEffect(() => {
    let hiddenAt: number | null = null;

    function onChange() {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt !== null && Date.now() - hiddenAt > STALE_AFTER_MS) router.refresh();
      hiddenAt = null;
    }

    // Restored from the back/forward cache: the page was frozen, not rendered.
    function onShow(event: PageTransitionEvent) {
      if (event.persisted) router.refresh();
    }

    document.addEventListener("visibilitychange", onChange);
    window.addEventListener("pageshow", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onChange);
      window.removeEventListener("pageshow", onShow);
    };
  }, [router]);

  return null;
}
