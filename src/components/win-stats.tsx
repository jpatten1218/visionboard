import Link from "next/link";

import { deleteWin } from "@/lib/actions";
import { categoryColor } from "@/lib/category-color";
import { daysBetween, formatDay } from "@/lib/dates";
import { WIN_MILESTONES, type Win, type WinStats } from "@/lib/queries";

/**
 * The declaration, in Charlie Rocket's own words. The practice is that you
 * are already on a winning streak and the work is noticing, so the number is
 * never allowed to read as a failure: a day that has not been written on yet
 * does not break it, and a run that has genuinely lapsed hands over to the
 * running total, which is a figure that cannot fall.
 */
export function StreakHero({ stats, compact }: { stats: WinStats; compact?: boolean }) {
  const figure = compact ? "text-4xl" : "text-6xl";

  if (stats.streak === 0) {
    return (
      <div>
        <div className="flex items-baseline gap-2">
          <span className={`${figure} font-semibold tabular-nums`}>{stats.total}</span>
          <span className="text-sm text-muted">
            {stats.total === 1 ? "win written down" : "wins written down"}
          </span>
        </div>
        <p className="mt-1.5 text-sm text-muted text-pretty">
          {stats.total === 0
            ? "Nothing here yet. One good thing from today starts it — it does not have to be big."
            : `Between runs. Your best was ${stats.best} ${
                stats.best === 1 ? "day" : "days"
              } — today is day one of the next.`}
        </p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-muted">I&apos;m on a</p>
      <div className="flex items-baseline gap-2">
        <span className={`${figure} font-semibold tabular-nums`}>{stats.streak}</span>
        <span className="text-sm text-muted">-day winning streak</span>
      </div>
      <p className="mt-1.5 text-sm text-pretty">
        {stats.loggedToday ? (
          <>
            Today is on the board.{" "}
            <span className="text-muted">
              {stats.total} stacked all time{stats.best > stats.streak ? `, best run ${stats.best}` : ""}.
            </span>
          </>
        ) : (
          <>
            Yesterday closed it out.{" "}
            <span className="text-muted">
              Write one down and it&apos;s {stats.streak + 1}.
            </span>
          </>
        )}
      </p>
    </div>
  );
}

/**
 * The ladder. Marks are read off the best run ever rather than the current
 * one, so they are permanent: a quiet fortnight costs you momentum, never a
 * thing you already did.
 */
export function MilestoneRail({ stats }: { stats: WinStats }) {
  const reached = new Set(stats.milestones.reached);

  return (
    <div>
      <ul className="flex flex-wrap gap-1.5">
        {WIN_MILESTONES.map((mark) => {
          const earned = reached.has(mark);
          return (
            <li
              key={mark}
              className={`rounded-full border px-2.5 py-1 text-xs tabular-nums ${
                earned
                  ? "border-accent bg-accent/15 text-foreground"
                  : "border-border text-muted"
              }`}
            >
              {earned ? "✓ " : ""}
              {mark}d
            </li>
          );
        })}
      </ul>
      {stats.streak === 0 ? (
        <p className="mt-2 text-xs text-muted text-pretty">
          Day one puts you back on the ladder. Marks are kept on your best run, so none of the ones
          already lit can be taken back.
        </p>
      ) : stats.milestones.next !== null ? (
        <p className="mt-2 text-xs text-muted text-pretty">
          <strong className="font-medium text-foreground">{stats.milestones.toGo}</strong>{" "}
          {stats.milestones.toGo === 1 ? "day" : "days"} to the {stats.milestones.next}-day mark.
          Marks are kept on your best run, so none of them can be taken back.
        </p>
      ) : (
        <p className="mt-2 text-xs text-muted text-pretty">
          Every mark on the ladder. A full year of noticing.
        </p>
      )}
    </div>
  );
}

/**
 * Twelve weeks of the shape. One hue in four steps: magnitude is the only
 * thing varying, so a sequential ramp is the right instrument and colour has
 * no second job here.
 */
export function WinRibbon({ stats, today }: { stats: WinStats; today: string }) {
  const busiest = Math.max(1, ...stats.ribbon.map((cell) => cell.count));
  const shade = (count: number) => {
    if (count === 0) return "bg-foreground/6";
    const step = Math.ceil((count / busiest) * 3);
    return ["bg-accent/30", "bg-accent/60", "bg-accent"][Math.min(2, step - 1)];
  };

  return (
    <figure>
      <div className="grid grid-flow-col grid-rows-7 gap-1">
        {stats.ribbon.map((cell) => (
          <span
            key={cell.day}
            title={`${formatDay(cell.day)} — ${cell.count} ${cell.count === 1 ? "win" : "wins"}`}
            className={`aspect-square rounded-[2px] ${
              cell.day > today ? "bg-transparent" : shade(cell.count)
            }`}
          />
        ))}
      </div>
      <figcaption className="mt-2 text-xs text-muted text-pretty">
        Twelve weeks, a column each. You found something good on{" "}
        <strong className="font-medium text-foreground">{stats.activeLast30}</strong> of the last 30
        days. Darker is a day that carried more than one.
      </figcaption>
    </figure>
  );
}

/**
 * Where the good is coming from. Length carries the count and the category's
 * own colour carries identity — the same colour it wears everywhere else on
 * the board — and every bar is named, so nothing is told by colour alone.
 */
export function WinSources({ stats }: { stats: WinStats }) {
  const total = stats.sources.reduce((sum, source) => sum + source.count, 0);
  if (stats.sources.length < 2 || total === 0) return null;
  const busiest = Math.max(...stats.sources.map((source) => source.count));

  return (
    <figure>
      <ul className="space-y-2">
        {stats.sources.map((source) => (
          <li key={source.name} className="flex items-center gap-3">
            <span className="w-28 shrink-0 truncate text-xs text-muted">{source.name}</span>
            <span aria-hidden className="h-2.5 min-w-0 flex-1 rounded-full bg-foreground/6">
              <span
                className="block h-full rounded-full"
                style={{
                  width: source.count === 0 ? 0 : `${Math.max(4, (source.count / busiest) * 100)}%`,
                  background: categoryColor(source.slot),
                }}
              />
            </span>
            <span className="w-6 shrink-0 text-right text-xs tabular-nums">{source.count}</span>
          </li>
        ))}
      </ul>
      <figcaption className="mt-2.5 text-xs text-muted text-pretty">
        {total} {total === 1 ? "win" : "wins"} in the last 90 days, by where it came from. An
        empty bar is not a bad score — it is the part of your life asking for attention.
      </figcaption>
    </figure>
  );
}

/** One win on a list. Deletable, because a typo should not cost a day. */
export function WinItem({
  win,
  today,
  showDay,
}: {
  win: Win;
  today: string;
  showDay?: boolean;
}) {
  const ago = daysBetween(win.on, today);

  return (
    <li className="relative flex items-center gap-3 overflow-hidden rounded-xl border border-border bg-surface py-2.5 pl-4 pr-2">
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-1"
        style={{ background: categoryColor(win.categorySlot) }}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-snug text-pretty">{win.text}</span>
        {showDay || win.categoryName ? (
          <span className="mt-0.5 block text-xs text-muted">
            {showDay ? (ago === 0 ? "Today" : ago === 1 ? "Yesterday" : `${ago} days ago`) : null}
            {showDay && win.categoryName ? " · " : ""}
            {win.categoryName ?? ""}
          </span>
        ) : null}
      </span>
      <form action={deleteWin.bind(null, win.id)}>
        <button
          type="submit"
          aria-label={`Remove "${win.text}"`}
          className="min-h-9 shrink-0 px-2 text-xs text-muted"
        >
          ×
        </button>
      </form>
    </li>
  );
}

/**
 * The one the page hands back to you. On a flat day an aggregate does not
 * reach anybody and a named good thing from three months ago does.
 */
export function ResurfacedWin({ win, today }: { win: Win; today: string }) {
  const ago = daysBetween(win.on, today);

  return (
    <div className="rounded-2xl border border-accent/30 bg-accent/5 px-4 py-3">
      <p className="text-[10px] uppercase tracking-wider text-accent">Remember this</p>
      <p className="mt-1 leading-snug text-pretty">{win.text}</p>
      <p className="mt-1 text-xs text-muted">
        {ago} days ago{win.categoryName ? ` · ${win.categoryName}` : ""}
      </p>
    </div>
  );
}

/** The quiet line on Today that opens the full picture. */
export function WinsLink({ label }: { label: string }) {
  return (
    <Link href="/wins" className="flex min-h-11 items-center gap-2 text-sm text-muted">
      <span>{label}</span>
      <span aria-hidden>→</span>
    </Link>
  );
}
