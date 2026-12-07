"use client";

import { useState } from "react";

import { formatDay } from "@/lib/calendar";
import type { Milestone, MilestoneKind } from "@/lib/milestones";

/** A locked badge's ground: far enough from the card to be seen in either theme. */
const LOCKED = "color-mix(in srgb, var(--foreground) 11%, var(--surface))";

const KIND_ICON: Record<MilestoneKind, string> = {
  run: "M12.9 2.3c.4 3-1 4.700-2.600 6.300C8.600 10.300 7 12.100 7 14.800 7 18 9.400 20.500 12.500 20.500S18 18 18 14.800c0-2.400-1.100-4.200-2.300-5.500-.300 1.400-.900 2.300-1.900 2.900.500-3.600-.300-7.400-.900-9.900z",
  days: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4",
  goals: "M6 21V4M6 4h11l-2.500 4L17 12H6",
  proof:
    "M3 8a2 2 0 012-2h2l1.500-2h7L17 6h2a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2zM12 16a3.500 3.500 0 100-7 3.500 3.500 0 000 7z",
  return: "M9 14l-4-4 4-4M5 10h9a5 5 0 010 10h-3",
  // A sunrise: the good noticed before anything else is asked of you.
  notice: "M4 18h16M6.5 18a5.5 5.5 0 0111 0M12 4v2.5M5 7l1.5 1.5M19 7l-1.5 1.5",
};

const KIND_TINT: Record<MilestoneKind, [string, string]> = {
  run: ["var(--flame-b)", "var(--flame-a)"],
  days: ["var(--cat-1)", "var(--cat-1-b)"],
  goals: ["var(--cat-3)", "var(--cat-3-b)"],
  proof: ["var(--cat-5)", "var(--cat-5-b)"],
  return: ["var(--cat-7)", "var(--cat-7-b)"],
  notice: ["var(--cat-4)", "var(--cat-4-b)"],
};

/** One silhouette per ladder, so a badge is recognised before it is read. */
const SHAPES: Record<MilestoneKind, string> = {
  // A hexagon for runs, a shield for finished goals, a tile for days, a
  // lens for photos, a disc for coming back, and a rounded arch for the
  // winning streak — the shape of the sunrise it carries.
  run: "M32 6 55 19v26L32 58 9 45V19z",
  goals: "M32 6l22 7v20c0 12-9 20-22 25C19 53 10 45 10 33V13z",
  days: "M18 9h28a9 9 0 019 9v28a9 9 0 01-9 9H18a9 9 0 01-9-9V18a9 9 0 019-9z",
  proof: "M32 7a25 25 0 110 50 25 25 0 010-50z",
  return: "M32 7a25 25 0 110 50 25 25 0 010-50z",
  notice: "M32 6c14 0 23 10 23 23v20a5 5 0 01-5 5H14a5 5 0 01-5-5V29C9 16 18 6 32 6z",
};

/** 1000 → "1k", so four digits never have to fit on a badge. */
function compact(count: number): string {
  return count >= 1000 ? `${Math.round(count / 100) / 10}k` : String(count);
}

/**
 * A milestone, drawn. Earned, it is its ladder's shape in its ladder's
 * colour with the number it took. Not yet, it is the same shape embossed,
 * with how far along it is underneath — a thing to walk toward, not a lock.
 */
function Badge({
  milestone,
  selected,
  onSelect,
}: {
  milestone: Milestone;
  selected: boolean;
  onSelect: () => void;
}) {
  const [from, to] = KIND_TINT[milestone.kind];
  const numbered = milestone.need > 1;
  const id = `badge-${milestone.kind}`;

  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={`pressable flex w-full flex-col items-center rounded-2xl px-0.5 py-1.5 text-center ${
          selected ? "bg-surface-sunk" : ""
        }`}
      >
        <span className="relative grid h-16 w-16 place-items-center" aria-hidden>
          <svg viewBox="0 0 64 64" className="absolute inset-0 h-full w-full">
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor={from} />
                <stop offset="1" stopColor={to} />
              </linearGradient>
            </defs>
            <path
              d={SHAPES[milestone.kind]}
              fill={milestone.earned ? `url(#${id})` : LOCKED}
              stroke={milestone.earned ? `url(#${id})` : LOCKED}
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <path
              d={SHAPES[milestone.kind]}
              fill="none"
              stroke={milestone.earned ? "white" : "var(--foreground)"}
              strokeOpacity={milestone.earned ? 0.4 : 0.22}
              strokeWidth="1.5"
              strokeLinejoin="round"
              transform="translate(32 32) scale(0.86) translate(-32 -32)"
            />
          </svg>
          <span
            className={`relative flex flex-col items-center ${
              milestone.earned ? "text-white" : "text-muted"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className={numbered ? "h-3.5 w-3.5" : "h-6 w-6"}
              fill={milestone.kind === "run" ? "currentColor" : "none"}
              stroke={milestone.kind === "run" ? "none" : "currentColor"}
              strokeWidth={numbered ? 2.8 : 2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={KIND_ICON[milestone.kind]} />
            </svg>
            {numbered ? (
              <span className="font-display text-base font-bold leading-none tabular-nums">
                {compact(milestone.need)}
              </span>
            ) : null}
          </span>
        </span>
        <span
          className={`mt-1.5 text-xs font-semibold leading-tight text-balance ${
            milestone.earned ? "" : "text-muted"
          }`}
        >
          {milestone.title}
        </span>
        {milestone.earned ? null : (
          <span className="mt-1 w-10" title={`${milestone.have} of ${milestone.need}`}>
            <span className="block h-1 overflow-hidden rounded-full bg-surface-sunk">
              <span
                className="block h-full rounded-full bg-good"
                style={{ width: `${(milestone.have / milestone.need) * 100}%` }}
              />
            </span>
          </span>
        )}
        <span className="sr-only">
          {milestone.earned
            ? `Earned: ${milestone.detail}`
            : `${milestone.have} of ${milestone.need}: ${milestone.detail}`}
        </span>
      </button>
    </li>
  );
}

/**
 * Every milestone on one shelf: what has been earned in colour, what is
 * ahead in outline. The whole ladder is visible, so the next rung is a place
 * rather than a surprise — and tapping one says what it is and how far off.
 */
export function Badges({ milestones }: { milestones: Milestone[] }) {
  // Earned first, then the rest by how close they are.
  const ordered = [...milestones].sort(
    (a, b) => Number(b.earned) - Number(a.earned) || b.have / b.need - a.have / a.need,
  );
  // Opens on the nearest one still ahead: the thing to walk toward.
  const [selected, setSelected] = useState(
    () => ordered.find((milestone) => !milestone.earned)?.key ?? null,
  );
  const shown = ordered.find((milestone) => milestone.key === selected);

  return (
    <div className="card px-3 pb-3.5 pt-3">
      <ul className="grid grid-cols-4 gap-x-1 gap-y-2">
        {ordered.map((milestone) => (
          <Badge
            key={milestone.key}
            milestone={milestone}
            selected={milestone.key === selected}
            onSelect={() => setSelected(milestone.key)}
          />
        ))}
      </ul>
      {shown ? (
        <p
          className="mt-3 rounded-2xl bg-surface-sunk px-3.5 py-2.5 text-sm text-pretty"
          aria-live="polite"
        >
          <strong className="font-semibold">{shown.title}.</strong>{" "}
          <span className="text-muted">
            {shown.detail}
            {shown.earned
              ? shown.earnedOn
                ? ` — earned ${formatDay(shown.earnedOn)}.`
                : " — earned."
              : ` — ${shown.have} of ${shown.need} so far.`}
          </span>
        </p>
      ) : null}
    </div>
  );
}
