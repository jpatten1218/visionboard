import type { Level, Milestone, MilestoneKind } from "@/lib/milestones";
import type { Momentum } from "@/lib/momentum";

/**
 * The lead number on the proof page: every win, the level that count has
 * reached, and how far the next one is. The trend line only ever reports a
 * climb — a quieter month is described by what still stands, never as a drop.
 */
export function LevelCard({
  wins,
  level,
  last30,
  prior30,
}: {
  wins: number;
  level: Level;
  last30: number;
  prior30: number;
}) {
  const climbing = last30 > prior30 && prior30 > 0;

  return (
    <section className="card relative overflow-hidden p-5" aria-label="Wins and level">
      <span
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-gold/20 blur-3xl"
      />
      <div className="relative flex items-start justify-between gap-3">
        <span className="rounded-full bg-gold/15 px-3 py-1 font-display text-sm font-bold text-gold">
          Level {level.level}
        </span>
        {climbing ? (
          <span className="rounded-full bg-good-soft px-3 py-1 text-xs font-semibold text-good">
            ↑ {last30 - prior30} on last month
          </span>
        ) : null}
      </div>

      <p className="relative mt-3 flex items-baseline gap-2">
        <span className="font-display text-[4rem] font-bold leading-none tracking-tight tabular-nums">
          {wins.toLocaleString("en-US")}
        </span>
        <span className="text-[15px] font-medium text-muted">
          {wins === 1 ? "win" : "wins"} stacked
        </span>
      </p>

      <div
        className="relative mt-4 h-2.5 overflow-hidden rounded-full bg-surface-sunk"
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
      <p className="relative mt-2 text-[13px] text-muted">
        {level.next === null
          ? "Top of the ladder. Keep stacking."
          : `${level.toGo} to Level ${level.level + 1}`}
        {last30 > 0 ? ` · ${last30} in the last 30 days` : ""}
      </p>
    </section>
  );
}

export function RunTiles({ momentum }: { momentum: Momentum }) {
  const tiles = [
    {
      label: "Current run",
      value: momentum.run,
      unit: momentum.run === 1 ? "day" : "days",
      lit: momentum.run > 0,
    },
    {
      label: "Best run",
      value: momentum.bestRun,
      unit: momentum.bestRun === 1 ? "day" : "days",
      lit: false,
    },
    { label: "Days banked", value: momentum.daysBanked, unit: "total", lit: false },
  ];

  return (
    <div className="mt-3">
      <ul className="grid grid-cols-3 gap-2.5">
        {tiles.map((tile) => (
          <li key={tile.label} className="card px-3.5 py-3">
            <p
              className={`font-display text-[1.75rem] font-bold leading-none tabular-nums ${tile.lit ? "text-accent" : ""}`}
            >
              {tile.value}
            </p>
            <p className="mt-1.5 text-[12px] font-medium leading-tight text-muted">{tile.label}</p>
          </li>
        ))}
      </ul>
      <p className="mt-2 px-1 text-[13px] text-muted text-pretty">
        {momentum.run > 0
          ? `${momentum.reservesLeft} reserve ${momentum.reservesLeft === 1 ? "day" : "days"} left this week. A missed day spends one; the run holds.`
          : "A run starts with one tick. Two reserve days a week keep it alive through the bad ones."}
      </p>
    </div>
  );
}

/**
 * Seventeen weeks, a column each, Monday at the top. One hue in four steps —
 * magnitude is the only thing being shown, so colour has no second job.
 */
export function Heatmap({ heat }: { heat: { day: string; count: number; reserve: boolean }[] }) {
  // Pad the first column so every row is one weekday.
  const lead = (new Date(`${heat[0].day}T00:00:00Z`).getUTCDay() + 6) % 7;
  const active = heat.filter((cell) => cell.count > 0).length;

  const shade = (count: number) => {
    if (count === 0) return "var(--surface-sunk)";
    const strength = count >= 7 ? 100 : count >= 4 ? 78 : count >= 2 ? 54 : 32;
    return `color-mix(in srgb, var(--accent) ${strength}%, var(--surface-sunk))`;
  };

  return (
    <figure className="card p-4">
      <div className="grid grid-flow-col grid-rows-7 gap-[3px]">
        {Array.from({ length: lead }, (_, index) => (
          <span key={`lead-${index}`} />
        ))}
        {heat.map((cell) => (
          <span
            key={cell.day}
            title={`${cell.day}: ${cell.count}`}
            className="aspect-square rounded-[4px]"
            style={{
              background: shade(cell.count),
              // A reserve day is outlined: nothing was done, and the run held.
              boxShadow: cell.reserve ? "inset 0 0 0 1.5px var(--calm)" : undefined,
            }}
          />
        ))}
      </div>
      <figcaption className="mt-3 flex items-center justify-between gap-3 text-[13px] text-muted">
        <span>
          <strong className="font-semibold text-foreground">{active}</strong> active days in 17
          weeks
        </span>
        <span className="flex items-center gap-1" aria-hidden>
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

const KIND_ICON: Record<MilestoneKind, string> = {
  wins: "M5 12.5l4.5 4.5L19 7.500",
  run: "M12.9 2.3c.4 3-1 4.700-2.600 6.300C8.600 10.300 7 12.100 7 14.800 7 18 9.400 20.500 12.500 20.500S18 18 18 14.800c0-2.400-1.100-4.200-2.300-5.500-.300 1.400-.900 2.300-1.900 2.900.500-3.600-.300-7.400-.900-9.900z",
  days: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4",
  goals: "M6 21V4M6 4h11l-2.500 4L17 12H6",
  proof:
    "M3 8a2 2 0 012-2h2l1.500-2h7L17 6h2a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2zM12 16a3.500 3.500 0 100-7 3.500 3.500 0 000 7z",
  return: "M9 14l-4-4 4-4M5 10h9a5 5 0 010 10h-3",
};

const KIND_TINT: Record<MilestoneKind, [string, string]> = {
  wins: ["var(--flame-a)", "var(--gold)"],
  run: ["var(--flame-b)", "var(--flame-a)"],
  days: ["var(--cat-1)", "var(--cat-1-b)"],
  goals: ["var(--cat-3)", "var(--cat-3-b)"],
  proof: ["var(--cat-5)", "var(--cat-5-b)"],
  return: ["var(--cat-7)", "var(--cat-7-b)"],
};

/** 1000 → "1k", so four digits never have to fit in a medal. */
function compact(count: number): string {
  return count >= 1000 ? `${Math.round(count / 100) / 10}k` : String(count);
}

/**
 * A rung of a ladder carries its number, so "Album" (5 photos) and "Proof"
 * (the first) are different objects rather than the same camera twice. The
 * first rung of each ladder is the plain symbol.
 */
function Medal({ milestone, size = 60 }: { milestone: Milestone; size?: number }) {
  const [from, to] = KIND_TINT[milestone.kind];
  const filled = milestone.kind === "run";
  const numbered = milestone.need > 1;
  const icon = size * (numbered ? 0.24 : 0.42);
  return (
    <span
      aria-hidden
      className="flex shrink-0 flex-col items-center justify-center rounded-full text-white"
      style={{
        width: size,
        height: size,
        background: milestone.earned
          ? `linear-gradient(135deg, ${from}, ${to})`
          : "var(--surface-sunk)",
        color: milestone.earned ? "white" : "var(--muted)",
        boxShadow: milestone.earned ? "inset 0 1px 0 rgb(255 255 255 / 0.35)" : undefined,
      }}
    >
      <svg
        viewBox="0 0 24 24"
        style={{ width: icon, height: icon }}
        fill={filled ? "currentColor" : "none"}
        stroke={filled ? "none" : "currentColor"}
        strokeWidth={numbered ? 2.6 : 2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={KIND_ICON[milestone.kind]} />
      </svg>
      {numbered ? (
        <span
          className="font-display font-bold leading-none tabular-nums"
          style={{ fontSize: size * 0.3, marginTop: size * 0.03 }}
        >
          {compact(milestone.need)}
        </span>
      ) : null}
    </span>
  );
}

/** What has been earned, as a shelf; what is nearest, as bars. */
export function Milestones({ earned, next }: { earned: Milestone[]; next: Milestone[] }) {
  return (
    <div>
      {earned.length > 0 ? (
        <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
          {earned.map((milestone) => (
            <li
              key={milestone.key}
              className="flex w-[4.75rem] shrink-0 flex-col items-center text-center"
            >
              <Medal milestone={milestone} />
              <span className="mt-1.5 text-[12px] font-semibold leading-tight">
                {milestone.title}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {next.length > 0 ? (
        <ul className={`card divide-y divide-hairline ${earned.length > 0 ? "mt-3" : ""}`}>
          {next.map((milestone) => (
            <li key={milestone.key} className="flex items-center gap-3.5 px-4 py-3">
              <Medal milestone={milestone} size={44} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-[15px] font-medium">{milestone.detail}</span>
                  <span className="shrink-0 font-display text-sm font-semibold tabular-nums text-muted">
                    {milestone.have}/{milestone.need}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-sunk">
                  <span
                    className="block h-full rounded-full bg-accent"
                    style={{ width: `${(milestone.have / milestone.need) * 100}%` }}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
