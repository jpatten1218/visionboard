import type { Level, Milestone, MilestoneKind } from "@/lib/milestones";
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
            <span className="mt-1 block text-[15px] font-medium text-muted">
              {wins === 1 ? "win" : "wins"} stacked
              {climbing ? (
                <span className="block text-[13px] font-semibold text-good">
                  ↑ {last30 - prior30} on last month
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
        <p className="mt-2 text-[13px] text-muted">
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
            <dt className="mt-1.5 text-[12px] font-medium leading-tight text-muted">
              {figure.label}
            </dt>
          </div>
        ))}
      </dl>
      <p className="relative border-t border-hairline px-5 py-3 text-[13px] text-muted text-pretty">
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
          d={SHAPES.goals}
          fill="url(#level-emblem)"
          stroke="url(#level-emblem)"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path
          d={SHAPES.goals}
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
        <span className="block font-display text-[1.6rem] font-bold leading-none tabular-nums">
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
        className="mb-1.5 grid gap-[3px] text-[10px] font-semibold text-muted"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        aria-hidden
      >
        {labels.map((label, index) => (
          <span key={index} className="overflow-visible whitespace-nowrap">
            {label}
          </span>
        ))}
      </div>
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
              boxShadow:
                cell.day === today
                  ? "0 0 0 1.5px var(--background), 0 0 0 3px var(--foreground)"
                  : // A reserve day is outlined: nothing was done, and the run held.
                    cell.reserve
                    ? "inset 0 0 0 1.5px var(--calm)"
                    : undefined,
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
  run: "M12.9 2.3c.4 3-1 4.700-2.600 6.300C8.600 10.300 7 12.100 7 14.800 7 18 9.400 20.500 12.500 20.500S18 18 18 14.800c0-2.400-1.100-4.200-2.300-5.500-.300 1.400-.900 2.300-1.900 2.900.500-3.600-.300-7.400-.900-9.900z",
  days: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4",
  goals: "M6 21V4M6 4h11l-2.500 4L17 12H6",
  proof:
    "M3 8a2 2 0 012-2h2l1.500-2h7L17 6h2a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2zM12 16a3.500 3.500 0 100-7 3.500 3.500 0 000 7z",
  return: "M9 14l-4-4 4-4M5 10h9a5 5 0 010 10h-3",
};

const KIND_TINT: Record<MilestoneKind, [string, string]> = {
  run: ["var(--flame-b)", "var(--flame-a)"],
  days: ["var(--cat-1)", "var(--cat-1-b)"],
  goals: ["var(--cat-3)", "var(--cat-3-b)"],
  proof: ["var(--cat-5)", "var(--cat-5-b)"],
  return: ["var(--cat-7)", "var(--cat-7-b)"],
};

/** One silhouette per ladder, so a badge is recognised before it is read. */
const SHAPES: Record<MilestoneKind, string> = {
  // A hexagon for runs, a shield for finished goals, a tile for days, a
  // lens for photos, a disc for coming back.
  run: "M32 6 55 19v26L32 58 9 45V19z",
  goals: "M32 6l22 7v20c0 12-9 20-22 25C19 53 10 45 10 33V13z",
  days: "M18 9h28a9 9 0 019 9v28a9 9 0 01-9 9H18a9 9 0 01-9-9V18a9 9 0 019-9z",
  proof: "M32 7a25 25 0 110 50 25 25 0 010-50z",
  return: "M32 7a25 25 0 110 50 25 25 0 010-50z",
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
function Badge({ milestone }: { milestone: Milestone }) {
  const [from, to] = KIND_TINT[milestone.kind];
  const numbered = milestone.need > 1;
  const id = `badge-${milestone.kind}`;

  return (
    <li className="flex flex-col items-center text-center">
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
            fill={milestone.earned ? `url(#${id})` : "var(--surface-sunk)"}
            stroke={milestone.earned ? `url(#${id})` : "var(--surface-sunk)"}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d={SHAPES[milestone.kind]}
            fill="none"
            stroke={milestone.earned ? "white" : "var(--hairline)"}
            strokeOpacity={milestone.earned ? 0.4 : 1}
            strokeWidth="1.5"
            strokeLinejoin="round"
            transform="translate(32 32) scale(0.86) translate(-32 -32)"
          />
        </svg>
        <span
          className={`relative flex flex-col items-center ${
            milestone.earned ? "text-white" : "text-muted/70"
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
            <span className="font-display text-[17px] font-bold leading-none tabular-nums">
              {compact(milestone.need)}
            </span>
          ) : null}
        </span>
      </span>
      <span
        className={`mt-1.5 text-[12px] font-semibold leading-tight text-balance ${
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
    </li>
  );
}

/**
 * Every milestone on one shelf: what has been earned in colour, what is
 * ahead in outline. The whole ladder is visible, so the next rung is a place
 * rather than a surprise.
 */
export function Badges({ milestones }: { milestones: Milestone[] }) {
  // Earned first, then the rest by how close they are.
  const ordered = [...milestones].sort(
    (a, b) => Number(b.earned) - Number(a.earned) || b.have / b.need - a.have / a.need,
  );
  return (
    <ul className="card grid grid-cols-4 gap-x-2 gap-y-4 px-3 py-4">
      {ordered.map((milestone) => (
        <Badge key={milestone.key} milestone={milestone} />
      ))}
    </ul>
  );
}
