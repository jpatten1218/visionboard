"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const KEY = "vb_trail";

function readTrail(): string[] {
  try {
    const value = JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as unknown;
    return Array.isArray(value) ? value.filter((entry) => typeof entry === "string") : [];
  } catch {
    return [];
  }
}

function writeTrail(trail: string[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(trail.slice(-20)));
  } catch {
    // Private mode, storage full: the back link falls back to its parent.
  }
}

/** What a screen is called when it is where "back" leads. */
function nameOf(path: string): string | null {
  if (path === "/") return "Quote";
  if (path.startsWith("/today")) return "Today";
  const names: [string, string][] = [
    ["/vision", "Vision"],
    ["/wins/year", "The year"],
    ["/wins", "Wins"],
    ["/more", "More"],
    ["/daily", "Daily setup"],
    ["/dreams", "Dream board"],
    ["/review", "Review"],
    ["/season", "Season"],
    ["/goal/", "Goal"],
    ["/compass", "Compass"],
    ["/programs", "Programs"],
  ];
  return names.find(([prefix]) => path.startsWith(prefix))?.[1] ?? null;
}

/**
 * Remembers the screens passed through in this visit, so "back" can mean
 * back. Mounted once, in the layout.
 */
export function RouteTrail() {
  const pathname = usePathname();
  useEffect(() => {
    const trail = readTrail();
    if (trail.at(-1) !== pathname) writeTrail([...trail, pathname]);
  }, [pathname]);
  return null;
}

/**
 * The way back from a sub-screen. It goes to the screen you came from — a
 * habit opened from Today returns to Today, not to wherever that habit is
 * filed — and says so. Arrived at directly, it goes to the screen's parent.
 */
export function BackLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [from, setFrom] = useState<string | null>(null);

  useEffect(() => {
    // The last screen in the trail that is not this one.
    const before = readTrail()
      .filter((entry) => entry !== pathname)
      .at(-1);
    // Read after mount: the trail lives in the browser, not on the server.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFrom(before && nameOf(before) ? before : null);
  }, [pathname]);

  return (
    <Link
      href={from ?? href}
      onClick={(event) => {
        if (!from) return;
        event.preventDefault();
        // Step the trail back with the history, so it stays a trail.
        const trail = readTrail();
        const index = trail.lastIndexOf(from);
        writeTrail(index >= 0 ? trail.slice(0, index) : trail);
        router.back();
      }}
      className="pressable -ml-1.5 inline-flex min-h-11 items-center gap-0.5 pr-3 text-sm font-medium text-accent"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M15 5l-7 7 7 7" />
      </svg>
      {from ? (nameOf(from) ?? label) : label}
    </Link>
  );
}
