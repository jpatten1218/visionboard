import Link from "next/link";

import { BACKFILL_DAYS } from "@/lib/calendar";
import type { Level } from "@/lib/milestones";
import type { Momentum } from "@/lib/momentum";

/**
 * The lead card on the proof page, and the only one of its kind: every win,
 * the level that count has reached, and the run — what has been stacked, and
 * what is standing. The trend only ever reports a climb; a quieter month is
 * described by what still stands, never as a drop.
 */
export function WinsHero({
  wins,
  level,
  last30,
  prior30,
  momentum,
}: {
  wins: number;
  level: Level;
  last30: number;
  prior30: number;
  momentum: Momentum;
}) {
  const climbing = last30 > prior30 && prior30 > 0;
  const figures = [
    { label: "Current run", value: momentum.run, lit: momentum.run > 0 },
    { label: "Best run", value: momentum.bestRun, lit: false },
    { label: "Days banked", value: momentum.daysBanked, lit: false },
  ];

  // Nothing yet is said as an invitation, never as a row of zeros.
  if (wins === 0 && momentum.daysBanked === 0) {
    return (
      <section className="card relative overflow-hidden p-5" aria-label="Wins, level and run">
        <span
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-gold/20 blur-3xl"
        />
        <div className="relative flex items-center gap-4">
          <LevelEmblem level={1} />
          <p className="min-w-0 flex-1">
            <span className="block font-display text-2xl font-bold leading-tight tracking-tight">
              Your first win goes here
            </span>
            <span className="mt-1 block text-sm text-muted text-pretty">
              Finish a step, or write down something that went right. Three takes you to Level 2.
            </span>
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="card relative overflow-hidden" aria-label="Wins, level and run">
      <span
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-gold/20 blur-3xl"
      />
      <div className="relative p-5">
        <div className="flex items-center gap-4">
          <LevelEmblem level={level.level} />
          <p className="min-w-0 flex-1">
            <span className="block font-display text-[3.5rem] font-bold leading-none tracking-tight tabular-nums">
              {wins.toLocaleString("en-US")}
            </span>
            <span className="mt-1 block text-sm font-medium text-muted">
              {wins === 1 ? "win" : "wins"} stacked
              {climbing ? (
                <span className="block text-xs font-semibold text-good">
                  {last30 - prior30} more than the month before
                </span>
              ) : null}
            </span>
          </p>
        </div>

        <div
          className="mt-4 h-2.5 overflow-hidden rounded-full bg-surface-sunk"
          role="progressbar"
          aria-valuemin={level.from}
          aria-valuemax={level.next ?? wins}
          aria-valuenow={wins}
          aria-label={`Progress to level ${level.level + 1}`}
        >
          <span
            className="block h-full rounded-full"
            style={{
              // Never fully empty: a new level still shows the bar has begun.
              width: `${Math.max(4, level.progress * 100)}%`,
              background: "linear-gradient(90deg, var(--flame-a), var(--gold))",
            }}
          />
        </div>
        <p className="mt-2 text-xs text-muted">
          {level.next === null
            ? "Top of the ladder. Keep stacking."
            : `${level.toGo} to Level ${level.level + 1}`}
          {last30 > 0 ? ` · ${last30} in the last 30 days` : ""}
        </p>
      </div>

      <dl className="relative grid grid-cols-3 divide-x divide-hairline border-t border-hairline">
        {figures.map((figure) => (
          <div key={figure.label} className="px-4 py-3.5">
            <dd
              className={`font-display text-[1.75rem] font-bold leading-none tabular-nums ${
                figure.lit ? "text-accent" : ""
              }`}
            >
              {figure.value}
            </dd>
            <dt className="mt-1.5 text-xs font-medium leading-tight text-muted">{figure.label}</dt>
          </div>
        ))}
      </dl>
      <p className="relative border-t border-hairline px-5 py-3 text-xs text-muted text-pretty">
        {momentum.run > 0
          ? `${momentum.reservesLeft} reserve ${momentum.reservesLeft === 1 ? "day" : "days"} left this week. A missed day spends one; the run holds.`
          : "A run starts with one tick. Two reserve days a week carry it through the bad ones."}
      </p>
    </section>
  );
}

/** The level as an object rather than a label: a gold shield with its number. */
function LevelEmblem({ level }: { level: number }) {
  return (
    <span
      className="relative grid h-[4.5rem] w-[4.5rem] shrink-0 place-items-center"
      role="img"
      aria-label={`Level ${level}`}
    >
      <svg viewBox="0 0 64 64" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="level-emblem" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--flame-a)" />
            <stop offset="1" stopColor="#ffc53d" />
          </linearGradient>
        </defs>
        <path
          d={SHIELD}
          fill="url(#level-emblem)"
          stroke="url(#level-emblem)"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path
          d={SHIELD}
          fill="none"
          stroke="white"
          strokeOpacity="0.35"
          strokeWidth="1.5"
          strokeLinejoin="round"
          transform="translate(32 32) scale(0.84) translate(-32 -32)"
        />
      </svg>
      <span className="relative text-center text-[#2b1600]">
        <span className="block text-[9px] font-bold uppercase leading-none tracking-wider">
          Level
        </span>
        <span className="block font-display text-2xl font-bold leading-none tabular-nums">
          {level}
        </span>
      </span>
    </span>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Seventeen weeks, a column each, Monday at the top. One hue in four steps —
 * magnitude is the only thing being shown — and that hue is green, the
 * colour of things done everywhere else in the app.
 */
export function Heatmap({ heat }: { heat: { day: string; count: number; reserve: boolean }[] }) {
  // Pad the first column so every row is one weekday.
  const lead = (new Date(`${heat[0].day}T00:00:00Z`).getUTCDay() + 6) % 7;
  const active = heat.filter((cell) => cell.count > 0).length;
  const columns = Math.ceil((lead + heat.length) / 7);
  const today = heat[heat.length - 1].day;

  // A month is named over the first column that begins in it.
  const labels = Array.from({ length: columns }, (_, column) => {
    const first = heat[Math.max(0, column * 7 - lead)];
    const before = column === 0 ? null : heat[Math.max(0, (column - 1) * 7 - lead)];
    const month = first.day.slice(5, 7);
    return before && before.day.slice(5, 7) === month ? "" : MONTHS[Number(month) - 1];
  });

  const shade = (count: number) => {
    if (count === 0) return "var(--surface-sunk)";
    const strength = count >= 7 ? 100 : count >= 4 ? 76 : count >= 2 ? 52 : 30;
    return `color-mix(in srgb, var(--good) ${strength}%, var(--surface-sunk))`;
  };

  return (
    <figure className="card p-4">
      <div
        className="mb-1.5 ml-[calc(0.6rem+6px)] grid gap-[3px] text-2xs font-semibold text-muted"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        aria-hidden
      >
        {labels.map((label, index) => (
          <span key={index} className="overflow-visible whitespace-nowrap">
            {label}
          </span>
        ))}
      </div>
      <div className="flex gap-1.5">
        <div
          className="grid shrink-0 grid-rows-7 gap-[3px] text-[9px] font-semibold leading-none text-muted"
          aria-hidden
        >
          {["M", "", "W", "", "F", "", ""].map((letter, index) => (
            <span key={index} className="grid place-items-center">
              {letter}
            </span>
          ))}
        </div>
        <div className="grid min-w-0 flex-1 grid-flow-col grid-rows-7 gap-[3px]">
          {Array.from({ length: lead }, (_, index) => (
            <span key={`lead-${index}`} />
          ))}
          {heat.map((cell, index) => {
            // The last thirty days can still be filled in, so those squares
            // are the way to them; older ones are the record, and stay put.
            const open = heat.length - 1 - index < BACKFILL_DAYS;
            const Cell = open ? Link : "span";
            return (
              <Cell
                key={cell.day}
                {...(open
                  ? {
                      href: cell.day === today ? "/today" : `/today?on=${cell.day}`,
                      "aria-label": `${cell.day}: ${cell.count} done`,
                    }
                  : ({} as { href: string }))}
                title={`${cell.day}: ${cell.count}`}
                className="aspect-square rounded-[4px]"
                style={{
                  background: shade(cell.count),
                  boxShadow:
                    cell.day === today
                      ? "0 0 0 1.5px var(--background), 0 0 0 3px var(--foreground)"
                      : // A reserve day is outlined: nothing was done, and the run held.
                        cell.reserve
                        ? "inset 0 0 0 1.5px var(--calm)"
                        : undefined,
                }}
              />
            );
          })}
        </div>
      </div>
      <figcaption className="mt-3 flex items-center justify-between gap-3 text-xs text-muted">
        <span>
          <strong className="font-semibold text-foreground">{active}</strong> active days in 17
          weeks
        </span>
        <span className="flex items-center gap-1" aria-hidden>
          {/* The outlined square: a day nothing was done and the run held. */}
          <span
            className="mr-0.5 h-2.5 w-2.5 rounded-[3px]"
            style={{ boxShadow: "inset 0 0 0 1.5px var(--calm)" }}
          />
          <span className="mr-2">reserve</span>
          {[0, 1, 2, 4, 7].map((count) => (
            <span
              key={count}
              className="h-2.5 w-2.5 rounded-[3px]"
              style={{ background: shade(count) }}
            />
          ))}
        </span>
      </figcaption>
    </figure>
  );
}

/** The shield the level is drawn on; finished-goal badges share the shape. */
const SHIELD = "M32 6l22 7v20c0 12-9 20-22 25C19 53 10 45 10 33V13z";
