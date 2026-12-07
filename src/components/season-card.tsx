import Link from "next/link";

import { INPUT_CLASS, LABEL_CLASS, PRIMARY_BUTTON } from "@/components/fields";
import { Sheet } from "@/components/sheet";
import { startSeason } from "@/lib/actions";
import type { SeasonWeek } from "@/lib/scoreboard";
import { SEASON_WEEKS, type Season, type SeasonStanding } from "@/lib/season";

/**
 * Twelve marks, one a week. A week whose review was closed is solid — it has
 * been stamped; a week gone by without one is faint; this week is lit. The
 * bar fills by closing weeks, not by time passing.
 */
export function SeasonBar({
  standing,
  reviewed = [],
}: {
  standing: SeasonStanding;
  /** Whether each of the twelve weeks has a closed review, in order. */
  reviewed?: boolean[];
}) {
  return (
    <ol
      className="flex gap-1"
      aria-label={
        standing.over
          ? "Season complete"
          : `Week ${standing.week} of ${SEASON_WEEKS}, ${standing.daysLeft} days left`
      }
    >
      {Array.from({ length: SEASON_WEEKS }, (_, index) => {
        const week = index + 1;
        const past = standing.over || week < standing.week;
        const now = !standing.over && week === standing.week;
        const stamped = reviewed[index] ?? false;
        return (
          <li
            key={week}
            aria-hidden
            className={`h-2 flex-1 rounded-full ${
              stamped
                ? "bg-calm"
                : now
                  ? "bg-calm/45 ring-2 ring-calm/60"
                  : past
                    ? "bg-calm/30"
                    : "bg-surface-sunk"
            }`}
          />
        );
      })}
    </ol>
  );
}

/**
 * The season as a board of twelve weeks. Each closed review stamps its week
 * with the score it was closed on and the commitments kept — so the season
 * is something you fill in, week by week, rather than a clock running down.
 */
export function SeasonTrack({
  standing,
  weeks,
}: {
  standing: SeasonStanding;
  weeks: SeasonWeek[];
}) {
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="The twelve weeks">
      {weeks.map((week, index) => {
        const number = index + 1;
        const now = !standing.over && number === standing.week;
        const past = standing.over || number < standing.week;
        return (
          <li
            key={week.start}
            className={`flex aspect-square flex-col items-center justify-center rounded-2xl text-center ${
              week.reviewed
                ? "bg-calm text-white"
                : now
                  ? "bg-calm/12 ring-2 ring-calm/60"
                  : past
                    ? "bg-surface-sunk"
                    : "border border-dashed border-hairline"
            }`}
          >
            <span
              className={`text-2xs font-semibold uppercase tracking-wide ${
                week.reviewed ? "text-white/80" : "text-muted"
              }`}
            >
              Wk {number}
            </span>
            {week.reviewed ? (
              <>
                <span className="font-display text-xl font-bold leading-tight tabular-nums">
                  {week.score !== null ? `${week.score}%` : "✓"}
                </span>
                {week.commitmentsMade > 0 ? (
                  <span className="flex gap-0.5" aria-hidden>
                    {Array.from({ length: week.commitmentsMade }, (_, pip) => (
                      <span
                        key={pip}
                        className={`h-1.5 w-1.5 rounded-full ${
                          pip < week.commitmentsKept ? "bg-white" : "bg-white/35"
                        }`}
                      />
                    ))}
                  </span>
                ) : null}
                <span className="sr-only">
                  reviewed
                  {week.commitmentsMade > 0
                    ? `, ${week.commitmentsKept} of ${week.commitmentsMade} commitments kept`
                    : ""}
                </span>
              </>
            ) : (
              <span className="mt-0.5 text-xs font-medium text-muted">
                {now
                  ? "This week"
                  : past && week.daysShownUp > 0
                    ? `${week.daysShownUp} ${week.daysShownUp === 1 ? "day" : "days"}`
                    : ""}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** The form that starts a season; shared by the first start and the next. */
export function StartSeasonForm({ again = false }: { again?: boolean }) {
  return (
    <form action={startSeason} className="space-y-3 pb-2">
      <p className="text-sm text-muted text-pretty">
        Twelve weeks, starting this Monday, with what is in focus now. At the end you look back at
        what it held and choose again — keep, shrink or swap each goal — rather than carrying
        everything forever.
      </p>
      <label className="block">
        <span className={LABEL_CLASS}>What is it for? (optional)</span>
        <input
          name="season_name"
          placeholder="Strong and present"
          autoComplete="off"
          className={INPUT_CLASS}
        />
      </label>
      <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
        {again ? "Start the next twelve weeks" : "Start the twelve weeks"}
      </button>
    </form>
  );
}

/**
 * The season, on the board: where it stands, or the offer to start one.
 */
export function SeasonCard({
  season,
  standing,
  reviewed,
}: {
  season: Season | null;
  standing: SeasonStanding | null;
  reviewed?: boolean[];
}) {
  if (!season || !standing) {
    return (
      <Sheet
        title="A twelve-week season"
        triggerClassName="card pressable mt-3 flex min-h-16 w-full items-center gap-3.5 px-4 py-3 text-left"
        trigger={
          <>
            <Mark />
            <span className="min-w-0 flex-1">
              <span className="block font-medium leading-tight">Start a twelve-week season</span>
              <span className="mt-0.5 block text-sm text-muted text-pretty">
                A horizon with an end, and a fresh choice at it
              </span>
            </span>
          </>
        }
      >
        <StartSeasonForm />
      </Sheet>
    );
  }

  return (
    <Link href="/season" className="card pressable mt-3 block px-4 py-3.5">
      <span className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 flex-1 truncate font-display text-base font-semibold">
          {standing.over ? "Season complete" : `Week ${standing.week} of ${SEASON_WEEKS}`}
          {season.name ? <span className="font-medium text-muted"> · {season.name}</span> : null}
        </span>
        <span className="shrink-0 text-xs font-medium text-calm">
          {standing.over
            ? "Look back, choose again"
            : `${standing.daysLeft} ${standing.daysLeft === 1 ? "day" : "days"} left`}
        </span>
      </span>
      <span className="mt-2.5 block">
        <SeasonBar standing={standing} reviewed={reviewed} />
      </span>
    </Link>
  );
}

function Mark() {
  return (
    <span
      aria-hidden
      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white"
      style={{ background: "linear-gradient(135deg, var(--cat-1), var(--cat-7))" }}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 20V5M5 5h12l-2.500 4L17 13H5" />
      </svg>
    </span>
  );
}
