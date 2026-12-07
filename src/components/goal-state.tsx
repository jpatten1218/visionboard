import Link from "next/link";

import { undropGoal } from "@/lib/actions";
import { formatDay, localDateOf } from "@/lib/dates";
import type { GoalRow } from "@/lib/database.types";

/** Where the goal stands, when that is anywhere other than live on the board. */
export function StateBanner({ goal, timeZone }: { goal: GoalRow; timeZone: string }) {
  const dropped = goal.status === "archived" && goal.dropped_at !== null;
  const shelved = goal.status === "active" && goal.stage === "shelved";

  if (goal.status === "done") {
    return (
      <p className="rounded-3xl bg-good-soft px-5 py-4 text-sm font-medium text-pretty">
        <span className="text-good">Finished</span>
        {goal.completed_at ? ` ${formatDay(localDateOf(goal.completed_at, timeZone))}` : ""}. It is
        stacked on Wins.
      </p>
    );
  }

  if (dropped) {
    return (
      <div className="card px-5 py-4">
        <p className="text-sm text-pretty">
          <strong className="font-medium">Dropped</strong>{" "}
          {formatDay(localDateOf(goal.dropped_at!, timeZone))} — {goal.dropped_reason}
        </p>
        {goal.dropped_note ? (
          <p className="mt-1 text-sm text-muted text-pretty">&ldquo;{goal.dropped_note}&rdquo;</p>
        ) : null}
        <p className="mt-1.5 text-xs text-muted text-pretty">
          It is off the board and filed under Let go on the dream board.
        </p>
        <form action={undropGoal.bind(null, goal.id)} className="mt-2">
          <button
            type="submit"
            className="pressable min-h-11 rounded-full bg-surface-sunk px-4 text-sm font-medium"
          >
            Pick it back up
          </button>
        </form>
      </div>
    );
  }

  if (shelved) {
    return (
      <div className="card px-5 py-4">
        <p className="text-sm text-pretty">
          <strong className="font-medium">Set aside.</strong> Off the board, kept on the dream
          board.
        </p>
        {/* Back into focus goes through the dream board, like any goal:
            that is where it is asked for its step, its why and its plan. */}
        <Link
          href="/dreams"
          className="pressable mt-2 inline-flex min-h-11 items-center rounded-full bg-accent px-4 text-sm font-semibold text-accent-fg"
        >
          Bring it back from the dream board
        </Link>
      </div>
    );
  }

  return null;
}

/**
 * The learning. One drop is an event; the same reason three times is a
 * pattern about what you keep taking on. Only drawn once there is more than
 * one, because a tally of one is just the row above repeated.
 */
export function ReasonTally({ dropped }: { dropped: GoalRow[] }) {
  if (dropped.length < 2) return null;

  const counts = new Map<string, number>();
  for (const goal of dropped) {
    const reason = goal.dropped_reason ?? "No reason recorded";
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const [topReason, topCount] = ranked[0];

  return (
    <div className="card px-4 py-3.5">
      <ul className="space-y-1.5">
        {ranked.map(([reason, count]) => (
          <li key={reason} className="flex items-baseline gap-3 text-sm">
            <span className="min-w-0 flex-1 text-pretty">{reason}</span>
            <span className="shrink-0 tabular-nums text-muted">{count}</span>
          </li>
        ))}
      </ul>
      {/* Said plainly rather than left for you to spot. A list of counts is
          data; the sentence is the thing worth reading. */}
      {topCount > 1 ? (
        <p className="mt-2.5 border-t border-hairline pt-2.5 text-sm text-pretty">
          {topCount} of {dropped.length} came down to{" "}
          <strong className="font-medium">{topReason.toLowerCase()}</strong>. Worth asking before
          the next one goes on the board.
        </p>
      ) : null}
    </div>
  );
}
