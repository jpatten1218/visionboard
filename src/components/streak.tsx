import { ConfirmButton } from "@/components/confirm-button";
import { deleteMoment } from "@/lib/actions";
import { daysBetween, formatDay } from "@/lib/calendar";
import { MOMENT_LADDER, type Moment, type MomentStats } from "@/lib/moments";

/**
 * The declaration, in Charlie Rocket's own words. The practice is that you
 * are already on a winning streak and the work is noticing it, so the figure
 * is never allowed to read as a failure: a day not yet written on does not
 * break it, and a run that has genuinely lapsed hands over to the total,
 * which is a number that cannot fall.
 */
export function StreakHero({ stats, compact }: { stats: MomentStats; compact?: boolean }) {
  const figure = compact ? "text-[2.75rem]" : "text-[4rem]";

  if (stats.streak === 0) {
    return (
      <div>
        <div className="flex items-baseline gap-2">
          <span className={`font-display ${figure} font-bold leading-none tabular-nums`}>
            {stats.total}
          </span>
          <span className="text-sm text-muted">
            {stats.total === 1 ? "moment written down" : "moments written down"}
          </span>
        </div>
        <p className="mt-2 text-sm text-muted text-pretty">
          {stats.total === 0
            ? "Nothing here yet. One good thing from today starts it, and it does not have to be big."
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
        <span className={`font-display ${figure} font-bold leading-none tabular-nums`}>
          {stats.streak}
        </span>
        <span className="text-sm text-muted">-day winning streak</span>
      </div>
      <p className="mt-2 text-sm text-pretty">
        {stats.loggedToday ? (
          <>
            Today is on the board.{" "}
            <span className="text-muted">
              {stats.total} noticed all time
              {stats.best > stats.streak ? `, best run ${stats.best}` : ""}.
            </span>
          </>
        ) : (
          <>
            Yesterday closed it out.{" "}
            <span className="text-muted">Write one down and it&apos;s {stats.streak + 1}.</span>
          </>
        )}
      </p>
    </div>
  );
}

/**
 * The ladder. Marks are read off the best run ever rather than the current
 * one, so they are permanent: a quiet fortnight costs momentum, never a
 * thing you already did.
 */
export function StreakLadder({ stats }: { stats: MomentStats }) {
  const reached = new Set(stats.ladder.reached);

  return (
    <div className="card p-4">
      <ul className="flex flex-wrap gap-1.5">
        {MOMENT_LADDER.map((mark) => {
          const earned = reached.has(mark);
          return (
            <li
              key={mark}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums ${
                earned ? "bg-accent-soft text-accent" : "bg-surface-sunk text-muted"
              }`}
            >
              {earned ? "✓ " : ""}
              {mark}d
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-muted text-pretty">
        {stats.streak === 0
          ? "Day one puts you back on the ladder. Marks are kept on your best run, so none of the ones already lit can be taken back."
          : stats.ladder.next === null
            ? "Every mark on the ladder. A full year of noticing."
            : `${stats.ladder.toGo} ${
                stats.ladder.toGo === 1 ? "day" : "days"
              } to the ${stats.ladder.next}-day mark. Marks are kept on your best run, so none of them can be taken back.`}
      </p>
    </div>
  );
}

/**
 * Twelve weeks of the shape. One hue in four steps: magnitude is the only
 * thing varying here, so a sequential ramp is the right instrument and
 * colour has no second job.
 */
export function StreakRibbon({ stats, today }: { stats: MomentStats; today: string }) {
  const busiest = Math.max(1, ...stats.ribbon.map((cell) => cell.count));
  const shade = (count: number) => {
    if (count === 0) return "var(--surface-sunk)";
    const strength = count >= busiest ? 100 : count >= busiest * 0.6 ? 70 : 42;
    return `color-mix(in srgb, var(--accent) ${strength}%, var(--surface-sunk))`;
  };

  return (
    <figure className="card p-4">
      {/* A week per column, seven rows deep. The other way round it is twelve
          rows of finger-sized squares — a wall rather than a shape. */}
      <div className="grid grid-flow-col grid-rows-7 gap-[3px]">
        {stats.ribbon.map((cell) => (
          <span
            key={cell.day}
            title={`${formatDay(cell.day)} — ${cell.count} ${cell.count === 1 ? "moment" : "moments"}`}
            className="aspect-square rounded-[3px]"
            style={{ background: cell.day > today ? "transparent" : shade(cell.count) }}
          />
        ))}
      </div>
      <figcaption className="mt-3 text-xs text-muted text-pretty">
        Twelve weeks, a column each. You found something good on{" "}
        <strong className="font-semibold text-foreground">{stats.activeLast30}</strong> of the last
        30 days. Darker is a day that carried more than one.
      </figcaption>
    </figure>
  );
}

/** One moment on a list. Removable, because a typo should not cost a day. */
export function MomentRow({
  moment,
  today,
  showDay,
}: {
  moment: Moment;
  today: string;
  showDay?: boolean;
}) {
  const ago = daysBetween(moment.on, today);

  return (
    <li className="card flex items-center gap-3 py-3 pl-4 pr-1">
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-snug text-pretty">{moment.note}</span>
        {showDay ? (
          <span className="mt-0.5 block text-2xs text-muted">
            {ago === 0 ? "Today" : ago === 1 ? "Yesterday" : `${ago} days ago`}
          </span>
        ) : null}
      </span>
      <form action={deleteMoment.bind(null, moment.id)} className="shrink-0">
        <ConfirmButton
          aria-label={`Remove "${moment.note}"`}
          confirm="Remove?"
          className="pressable min-h-10 px-3 text-sm text-muted"
        >
          ×
        </ConfirmButton>
      </form>
    </li>
  );
}

/**
 * The one the screen hands back to you. On a flat day an aggregate reaches
 * nobody and a named good thing from three months ago does.
 */
export function ResurfacedMoment({ moment, today }: { moment: Moment; today: string }) {
  return (
    <div className="card bg-accent-soft p-4">
      <p className="eyebrow text-accent">Remember this</p>
      <p className="mt-1.5 leading-snug text-pretty">{moment.note}</p>
      <p className="mt-1.5 text-2xs text-muted">
        {daysBetween(moment.on, today)} days ago
      </p>
    </div>
  );
}
