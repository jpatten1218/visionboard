import { formatDay, recentDays } from "@/lib/dates";
import { DAY_NAMES, isDueOn, type Trackable } from "@/lib/habits";
import type { StreakRun } from "@/lib/queries";

/**
 * A rolling hit-rate over the days the habit actually asked for. It is drawn
 * as a line rather than a bar chart because the question is which way the
 * trend is going, not what any single day was.
 */
export function HabitConsistency({ habit, today }: { habit: Trackable; today: string }) {
  const width = 320;
  const height = 90;
  const days = recentDays(today, 84).filter((day) => day >= habit.started_on);
  const hit = new Set(habit.loggedDates);

  // Rolling 14-day window, so one bad week bends the line instead of erasing it.
  const points: { day: string; pct: number }[] = [];
  for (let index = 0; index < days.length; index++) {
    const window = days.slice(Math.max(0, index - 13), index + 1).filter((d) => isDueOn(habit, d));
    if (window.length === 0) continue;
    const met = window.filter((d) => hit.has(d)).length;
    points.push({ day: days[index], pct: (met / window.length) * 100 });
  }

  if (points.length < 2) {
    return (
      <p className="rounded-3xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted text-pretty">
        Not enough history yet. A few more days and the trend shows up here.
      </p>
    );
  }

  const inset = 6;
  const x = (index: number) => inset + (index / (points.length - 1)) * (width - inset * 2);
  const y = (pct: number) => height - 6 - (pct / 100) * (height - 16);

  const line = points
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(point.pct).toFixed(1)}`,
    )
    .join(" ");
  const area = `${line} L${x(points.length - 1)},${height} L${x(0)},${height} Z`;
  const current = Math.round(points.at(-1)!.pct);

  return (
    <figure>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Rolling consistency, currently ${current} percent`}
      >
        {/* One hairline at 100% gives the curve something to be measured against. */}
        <line
          x1={inset}
          x2={width - inset}
          y1={y(100)}
          y2={y(100)}
          stroke="var(--border)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path d={area} fill="var(--accent)" fillOpacity="0.1" />
        <path
          d={line}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <circle
          cx={x(points.length - 1)}
          cy={y(points.at(-1)!.pct)}
          r="4"
          fill="var(--accent)"
          stroke="var(--surface)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="mt-1 flex items-baseline justify-between text-xs text-muted">
        <span>{formatDay(points[0].day)}</span>
        <span className="text-foreground">now · {current}%</span>
      </div>
      <figcaption className="mt-1.5 text-xs text-muted text-pretty">
        Share of the last fourteen due days you hit, tracked forward. A rough week bends it; it
        recovers as soon as you do.
      </figcaption>
    </figure>
  );
}

/**
 * A month at a glance: hit, missed, or never asked. Defaults to the month
 * today is in; pass `month` as YYYY-MM to draw an earlier one, which is how a
 * page shows history that started before the first of the month.
 */
export function HabitCalendar({
  habit,
  today,
  month: inMonth,
  legend = true,
}: {
  habit: Trackable;
  today: string;
  month?: string;
  /** Off for all but the last of a stack of months, so it is said once. */
  legend?: boolean;
}) {
  const [year, month] = (inMonth ?? today.slice(0, 7)).split("-").map(Number);
  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const hit = new Set(habit.loggedDates);

  const cells: ({ iso: string; day: number } | null)[] = [];
  // Blank leading cells so the first of the month lands on its weekday.
  for (let i = 0; i < firstOfMonth.getUTCDay(); i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      iso: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      day,
    });
  }

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-muted">
        {DAY_NAMES.map((name) => (
          <div key={name}>{name.slice(0, 1)}</div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((cell, index) => {
          if (!cell) return <div key={`pad-${index}`} />;
          const done = hit.has(cell.iso);
          const due = isDueOn(habit, cell.iso);
          const future = cell.iso > today;

          return (
            <div
              key={cell.iso}
              title={`${formatDay(cell.iso)} — ${done ? "done" : due && !future ? "missed" : "not due"}`}
              className={`grid aspect-square place-items-center rounded-lg text-[11px] tabular-nums ${
                done
                  ? "bg-accent text-accent-fg"
                  : future || !due
                    ? "text-muted/40"
                    : "border border-tier-atomic/30 text-danger"
              }`}
            >
              {cell.day}
            </div>
          );
        })}
      </div>
      {legend ? (
        <p className="mt-2 text-xs text-muted text-pretty">
          Filled is done, outlined is a day it asked and you missed, faded is a day it never asked
          for.
        </p>
      ) : null}
    </div>
  );
}

/**
 * Every unbroken run you have put together, longest first. One bar per run,
 * all measured from the same left edge — the version that centres its bars
 * makes two similar runs impossible to compare, which is the one thing this
 * chart exists to do.
 *
 * A single hue throughout: length already carries the magnitude, so colour has
 * no second job. The run you are still on is named in words rather than given
 * a colour of its own.
 */
/** How many runs get a bar before the rest fold into a list. */
const TOP_RUNS = 5;

export function StreakRuns({ runs }: { runs: StreakRun[] }) {
  if (runs.length === 0) {
    return (
      <p className="rounded-3xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted text-pretty">
        No runs yet. Tick it once and the first one starts today.
      </p>
    );
  }

  // Longest first, so the best run you have ever put together leads. Five is
  // what a phone can hold without the section turning into a wall; the rest
  // fold away rather than being thrown out, because a year of ticking would
  // otherwise bury everything under it.
  const ranked = [...runs].sort((a, b) => b.length - a.length);
  const shown = ranked.slice(0, TOP_RUNS);
  const rest = ranked.slice(TOP_RUNS);
  const longest = ranked[0].length;
  const shortest = ranked[ranked.length - 1].length;

  return (
    <figure>
      <ul className="space-y-2.5">
        {shown.map((run) => (
          <li key={run.start}>
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <span className="min-w-0 truncate text-muted">
                {run.length === 1
                  ? formatDay(run.start)
                  : `${formatDay(run.start)} – ${formatDay(run.end)}`}
                {run.ongoing ? " · still going" : ""}
              </span>
              <span className="shrink-0 tabular-nums">
                {run.length}
                <span className="text-muted"> {run.length === 1 ? "day" : "days"}</span>
              </span>
            </div>
            {/* The track is the surface, not a stroke — a border around every
                bar would out-weigh the data it holds. */}
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-sunk">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${Math.max(4, (run.length / longest) * 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      {rest.length > 0 ? (
        <details className="group mt-2.5">
          <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-xs text-muted marker:hidden">
            <svg
              viewBox="0 0 24 24"
              className="h-3 w-3 shrink-0 transition-transform group-open:rotate-90"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M9 5l7 7-7 7" />
            </svg>
            {rest.length} shorter {rest.length === 1 ? "run" : "runs"}
            {shortest === 1 ? "" : ` · down to ${shortest} days`}
          </summary>
          {/* The tail is a list, not more bars. Past the top five the length
              is the only thing worth reading, and forty near-identical stubs
              would say less than the number does. */}
          <ul className="mt-1 space-y-1 text-xs text-muted">
            {rest.map((run) => (
              <li key={run.start} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate">
                  {run.length === 1
                    ? formatDay(run.start)
                    : `${formatDay(run.start)} – ${formatDay(run.end)}`}
                </span>
                <span className="shrink-0 tabular-nums">
                  {run.length} {run.length === 1 ? "day" : "days"}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </figure>
  );
}
