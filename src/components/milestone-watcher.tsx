"use client";

import { useEffect } from "react";

import { celebrate } from "@/components/celebration";

const STORE = "vb:milestones-seen";

type Seen = { level: number; keys: string[] };

/**
 * Notices when a level or milestone has just been reached, and says so once.
 *
 * What has already been announced is remembered on the device. The first
 * time this runs there is nothing to compare against, so it records where
 * things stand and stays quiet — a board with history should not open on a
 * dozen stale celebrations. If storage is unavailable it simply never fires.
 */
export function MilestoneWatcher({
  level,
  earned,
}: {
  level: number;
  earned: { key: string; title: string; detail: string }[];
}) {
  const signature = `${level}|${earned.map((milestone) => milestone.key).join(",")}`;

  useEffect(() => {
    let seen: Seen | null = null;
    try {
      const raw = window.localStorage.getItem(STORE);
      seen = raw ? (JSON.parse(raw) as Seen) : null;
    } catch {
      return;
    }

    const now: Seen = { level, keys: earned.map((milestone) => milestone.key) };
    const remember = () => {
      try {
        window.localStorage.setItem(STORE, JSON.stringify(now));
      } catch {
        // Nothing to do: without storage this simply never announces.
      }
    };

    const fresh = seen ? earned.filter((milestone) => !seen.keys.includes(milestone.key)) : [];
    const levelUp = seen !== null && level > seen.level;
    if (!seen || (fresh.length === 0 && !levelUp)) {
      remember();
      return;
    }

    // What was seen is only updated once the announcement has actually been
    // made, so an effect that is torn down and re-run before the timer fires
    // announces once rather than never.
    const timer = window.setTimeout(() => {
      remember();
      // One announcement at a time: the milestone if there is one, since it
      // is the more specific fact; otherwise the level.
      if (fresh.length > 0) {
        const latest = fresh[fresh.length - 1];
        celebrate({ size: "burst", title: `Milestone: ${latest.title}`, detail: latest.detail });
      } else {
        celebrate({
          size: "burst",
          title: `Level ${level}`,
          detail: "Counted in wins that actually happened.",
        });
      }
    }, 900);
    return () => window.clearTimeout(timer);
    // The signature stands in for both props, which are new arrays each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  return null;
}
