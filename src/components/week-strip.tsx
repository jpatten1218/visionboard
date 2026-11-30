import Link from "next/link";

import type { DayDot } from "@/lib/scoreboard";

const letter = (isoDate: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "narrow" }).format(
    new Date(`${isoDate}T12:00:00Z`),
  );

const SIZE = 38;
const STROKE = 4;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * The last two weeks as a row of small rings. It does two jobs with one
 * object: it shows the shape of the fortnight, and each ring is the way back
 * to that day to fill in what was forgotten.
 *
 * The row is laid out right-to-left so it opens scrolled to today without any
 * script; each cell flips back to left-to-right for its own contents.
 */
export function WeekStrip({ strip, on, today }: { strip: DayDot[]; on: string; today: string }) {
  return (
    <nav
      aria-label="Recent days"
      dir="rtl"
      className="no-scrollbar @container -mx-4 mb-3 flex snap-x snap-mandatory gap-1 overflow-x-auto px-4"
      // Earlier days fade out at the edge instead of being cut by it: a hint
      // that the row scrolls, not a ring that looks sliced.
      style={{
        maskImage: "linear-gradient(to right, transparent, black 1.75rem)",
        WebkitMaskImage: "linear-gradient(to right, transparent, black 1.75rem)",
      }}
    >
      {[...strip].reverse().map((dot, index, newestFirst) => {
        const selected = dot.day === on;
        // The run, drawn: a day that counts is joined to the next one that
        // does, so a run is a chain you can see growing — and a reserve day
        // is visibly the link that held it.
        const counts = (day: DayDot) => day.active || day.reserve || day.rest;
        const next = index > 0 ? newestFirst[index - 1] : null;
        const linked = next !== null && counts(dot) && counts(next);
        const held = linked && !(dot.active && next.active);
        const isToday = dot.day === today;
        const fraction = dot.asked === 0 ? (dot.active ? 1 : 0) : dot.closed / dot.asked;
        const full = fraction >= 1;

        return (
          <Link
            key={dot.day}
            dir="ltr"
            href={isToday ? "/" : `/?on=${dot.day}`}
            aria-current={selected ? "date" : undefined}
            aria-label={`${dot.day}: ${dot.closed} of ${dot.asked} done${dot.rest ? ", rest day" : dot.reserve || dot.rest ? ", reserve day" : ""}`}
            // Seven to a screen: the gaps are part of the sum.
            className={`pressable flex w-[calc((100%-1.5rem)/7)] shrink-0 snap-end flex-col items-center gap-1.5 rounded-2xl py-2 ${
              selected ? "bg-surface shadow-card ring-1 ring-hairline" : ""
            }`}
          >
            <span className={`text-2xs font-semibold ${isToday ? "text-accent" : "text-muted"}`}>
              {letter(dot.day)}
            </span>
            <span
              className="relative grid place-items-center"
              style={{ width: SIZE, height: SIZE }}
            >
              {linked ? (
                <span
                  aria-hidden
                  className={`pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ${
                    held
                      ? "h-0 border-t-[3px] border-dotted border-calm/70"
                      : "h-[3px] rounded-full bg-accent/45"
                  }`}
                  // From this ring's edge to the next one's: a cell and its
                  // gap, less the ring itself.
                  style={{ width: `calc((100cqw - 1.5rem) / 7 + 0.25rem - ${SIZE}px)` }}
                />
              ) : null}
              <svg
                viewBox={`0 0 ${SIZE} ${SIZE}`}
                className="absolute inset-0 -rotate-90"
                aria-hidden
              >
                <circle
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  // Everything asked for, done: the day is drawn in gold.
                  fill={full ? "var(--day-gold)" : "none"}
                  stroke={
                    full
                      ? "var(--day-gold)"
                      : dot.reserve || dot.rest
                        ? "var(--calm)"
                        : "var(--accent)"
                  }
                  strokeOpacity={dot.reserve || dot.rest ? 0.7 : full ? 1 : 0.16}
                  strokeWidth={STROKE}
                  // A reserve day is drawn dashed: held, not earned.
                  strokeDasharray={dot.reserve || dot.rest ? "3 4" : undefined}
                />
                {!full && fraction > 0 ? (
                  <circle
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={RADIUS}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth={STROKE}
                    strokeLinecap="round"
                    strokeDasharray={CIRCUMFERENCE}
                    strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
                  />
                ) : null}
              </svg>
              <span
                className={`relative font-display text-xs font-semibold tabular-nums ${
                  full ? "text-[#2b1600]" : dot.active || isToday ? "" : "text-muted"
                }`}
              >
                {Number(dot.day.slice(8))}
              </span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

/** The run lengths that are marked, in order. The chip counts toward the next. */
const RUNGS = [3, 7, 14, 30, 60, 100, 200, 365];

/**
 * The run, as an object rather than a number: the flame and its count, the
 * week's two reserve days as tokens — whole when in hand, hollow when spent —
 * and a line along the foot filling toward the next length that is marked.
 * Lit when there is a run; quiet, not red, when there isn't.
 */
export function RunChip({
  run,
  doneToday,
  reservesLeft,
}: {
  run: number;
  doneToday: boolean;
  /** Reserve days still in hand this week, out of two. */
  reservesLeft: number;
}) {
  const lit = run > 0;
  // Never a zero: with no run standing, the chip says what today would be.
  const label = lit ? String(run) : "Day 1";
  const next = RUNGS.find((rung) => rung > run) ?? null;
  const before = [...RUNGS].reverse().find((rung) => rung <= run) ?? 0;
  const toward = next === null ? 1 : (run - before) / (next - before);

  return (
    <Link
      href="/wins"
      aria-label={
        lit
          ? `${run}-day run${doneToday ? ", today counted" : ""}. ${reservesLeft} of 2 reserve days left this week.${
              next ? ` ${next - run} to a ${next}-day run.` : ""
            }`
          : "No run yet: today is day 1"
      }
      className={`pressable relative flex min-h-11 items-center gap-1 overflow-hidden rounded-full px-3.5 font-display text-lg font-bold tabular-nums ${
        lit ? "bg-accent-soft text-accent" : "bg-surface text-muted ring-1 ring-hairline"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
        <defs>
          <linearGradient id="flame" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="var(--flame-b)" />
            <stop offset="1" stopColor="var(--flame-a)" />
          </linearGradient>
        </defs>
        <path
          d="M12.9 2.3c.4 3-1 4.700-2.600 6.300C8.600 10.300 7 12.100 7 14.800 7 18 9.400 20.500 12.500 20.500S18 18 18 14.800c0-2.400-1.100-4.200-2.300-5.500-.300 1.400-.900 2.300-1.900 2.900.500-3.600-.300-7.400-.900-9.900z"
          fill={lit ? "url(#flame)" : "currentColor"}
          opacity={lit ? 1 : 0.5}
        />
      </svg>
      {label}
      {lit ? (
        <>
          <span className="ml-1 flex flex-col gap-[3px]" aria-hidden>
            {[0, 1].map((token) => (
              <span
                key={token}
                className={`h-[7px] w-[7px] rounded-full ${
                  token < reservesLeft ? "bg-calm" : "ring-[1.5px] ring-inset ring-calm/50"
                }`}
              />
            ))}
          </span>
          {next !== null ? (
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-accent/15">
              <span
                className="block h-full rounded-r-full bg-accent"
                style={{ width: `${Math.max(6, toward * 100)}%` }}
              />
            </span>
          ) : null}
        </>
      ) : null}
    </Link>
  );
}
