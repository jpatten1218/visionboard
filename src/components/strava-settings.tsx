import { EmptyState } from "@/components/screen";
import { StravaLinkSelect } from "@/components/strava-link-select";
import { disconnectStrava } from "@/lib/actions";
import { formatDay, localDateOf } from "@/lib/dates";
import type { HabitView, Labelled, StravaBoard } from "@/lib/queries";
import { SPORT_TYPES, sportLabel } from "@/lib/strava";

/**
 * Connecting Strava, and saying what each sport type ticks. The mapping is by
 * sport type rather than by activity name: "Zn 2", "5k LTH" and "Morning Run"
 * are all runs, and matching on names would need rules you would then have to
 * maintain.
 */
export function StravaSettings({
  board,
  atomic,
  habits,
  timeZone,
  status,
}: {
  board: StravaBoard;
  atomic: Labelled[];
  habits: HabitView[];
  timeZone: string;
  status?: string;
}) {
  if (!board.configured) {
    return (
      <EmptyState
        title="Strava isn't set up on this deployment"
        body="It needs a Strava API application of its own — a client ID and secret in the environment. Ask Claude to walk you through it; it takes about two minutes."
      />
    );
  }

  const connected = board.connectedOn !== null;

  // What is worth showing without being asked: anything already pointed at
  // something, anything Strava has actually sent, and — before either exists
  // — the three that map onto a board most often.
  const opening = new Set([
    ...board.links.keys(),
    ...board.seen,
    ...(board.links.size === 0 ? ["Run", "Ride", "WeightTraining"] : []),
  ]);
  const shown = SPORT_TYPES.filter((sport) => opening.has(sport));
  const rest = SPORT_TYPES.filter((sport) => !opening.has(sport));

  const goalOptions = atomic.map((goal) => ({ value: `goal:${goal.id}`, label: goal.title }));
  const habitOptions = habits.map((habit) => ({
    value: `habit:${habit.id}`,
    label: habit.name,
  }));

  return (
    <div>
      {status ? <StatusNote status={status} /> : null}

      {connected ? (
        <div className="rounded-2xl border border-border bg-surface px-4 py-3">
          <p className="text-sm text-pretty">
            Connected{board.athleteName ? ` as ${board.athleteName}` : ""} since{" "}
            {formatDay(localDateOf(board.connectedOn!, timeZone))}.
          </p>
          <form action={disconnectStrava} className="mt-2">
            <button type="submit" className="min-h-9 text-xs text-muted">
              Disconnect
            </button>
          </form>
        </div>
      ) : (
        <a
          href="/api/strava/connect"
          className="flex min-h-12 items-center justify-center rounded-2xl bg-[#fc4c02] text-sm font-medium text-white"
        >
          Connect Strava
        </a>
      )}

      {connected ? (
        <>
          <p className="mt-4 mb-2 px-1 text-xs text-muted text-pretty">
            When one of these turns up on Strava, whatever it points at is ticked for that day.
            Leave a type on <em>Nothing</em> and it is recorded but ticks nothing.
          </p>
          <ul className="space-y-2">
            {shown.map((sport) => (
              <li key={sport} className="rounded-2xl border border-border bg-surface px-4 py-2.5">
                <Row sport={sport} board={board} goals={goalOptions} habits={habitOptions} />
              </li>
            ))}
          </ul>

          {/* Fifteen sport types is a wall, and most of them will never be
              used. The list is the ones you have linked plus the ones that
              have actually turned up on your Strava; the rest are one tap
              away rather than always on screen. */}
          {rest.length > 0 ? (
            <details className="group mt-2">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-2xl border border-dashed border-border px-4 text-sm text-muted marker:hidden">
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
                Link another sport ({rest.length})
              </summary>
              <ul className="mt-2 space-y-2">
                {rest.map((sport) => (
                  <li
                    key={sport}
                    className="rounded-2xl border border-border bg-surface px-4 py-2.5"
                  >
                    <Row sport={sport} board={board} goals={goalOptions} habits={habitOptions} />
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
          <p className="mt-2 px-1 text-xs text-muted text-pretty">
            Each choice saves as you make it. Syncing runs once when Today opens; the link on that
            screen forces another check.
          </p>
        </>
      ) : null}
    </div>
  );
}

const STATUS_TEXT: Record<string, string> = {
  connected: "Strava connected. Open Today and it will check for the day's activities.",
  denied: "Strava consent was declined, so nothing was connected.",
  noscope: "Strava was connected without permission to read activities, so nothing can be synced.",
  mismatch: "That sign-in didn't start here, so it was ignored. Try connecting again.",
  failed: "Strava wouldn't complete the sign-in. Try again.",
  unconfigured: "Strava is not configured on this deployment.",
};

function StatusNote({ status }: { status: string }) {
  const text = STATUS_TEXT[status];
  if (!text) return null;
  const good = status === "connected";
  return (
    <p
      className={`mb-3 rounded-2xl border px-4 py-3 text-sm text-pretty ${
        good ? "border-emerald-600/30 bg-emerald-600/5" : "border-tier-atomic/40 bg-tier-atomic/5"
      }`}
    >
      {text}
    </p>
  );
}

function Row({
  sport,
  board,
  goals,
  habits,
}: {
  sport: string;
  board: StravaBoard;
  goals: { value: string; label: string }[];
  habits: { value: string; label: string }[];
}) {
  return (
    <StravaLinkSelect
      sportType={sport}
      label={sportLabel(sport)}
      value={board.links.get(sport) ?? ""}
      goals={goals}
      habits={habits}
    />
  );
}
