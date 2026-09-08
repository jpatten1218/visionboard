import Link from "next/link";

import { formatDay } from "@/lib/dates";

/**
 * Stepping back a day. Plain links rather than a picker: the day you forgot
 * is almost always yesterday, and one tap should get you there. The window is
 * bounded at both ends — there is nothing to fill in tomorrow.
 */
export function DayNav({
  on,
  previous,
  following,
  isToday,
}: {
  on: string;
  previous: string | null;
  following: string | null;
  isToday: boolean;
}) {
  const href = (day: string) => `/today?on=${day}`;

  return (
    <nav aria-label="Choose a day" className="mb-6">
      <div className="flex items-center gap-2">
        <Arrow href={previous ? href(previous) : null} back label="Previous day" />
        <span className="min-w-0 flex-1 text-center text-sm">
          {isToday ? "Today" : formatDay(on)}
        </span>
        <Arrow href={following ? href(following) : null} label="Next day" />
      </div>

      {/* An unmistakable marker that ticking things here does not touch
          today. Without it a checked box is ambiguous at a glance. */}
      {isToday ? null : (
        <div className="mt-2 flex items-center gap-3 rounded-2xl border border-accent/40 bg-accent/5 px-4 py-2.5">
          <p className="min-w-0 flex-1 text-sm text-pretty">
            Anything you tick here is logged on this day, not today.
          </p>
          <Link href="/today" className="shrink-0 text-sm font-medium text-accent">
            Today
          </Link>
        </div>
      )}
    </nav>
  );
}

function Arrow({
  href,
  back,
  label,
}: {
  href: string | null;
  back?: boolean;
  label: string;
}) {
  const path = back ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7";
  const glyph = (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={path} />
    </svg>
  );

  if (!href) {
    return (
      <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center text-muted/30">
        {glyph}
      </span>
    );
  }

  return (
    <Link
      href={href}
      aria-label={label}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border text-muted"
    >
      {glyph}
    </Link>
  );
}
