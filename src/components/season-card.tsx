import Link from "next/link";

import { INPUT_CLASS, LABEL_CLASS, PRIMARY_BUTTON } from "@/components/fields";
import { Sheet } from "@/components/sheet";
import { startSeason } from "@/lib/actions";
import { SEASON_WEEKS, type Season, type SeasonStanding } from "@/lib/season";

/** Twelve marks, one a week: the ones behind you filled, this one lit. */
export function SeasonBar({ standing }: { standing: SeasonStanding }) {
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
        return (
          <li
            key={week}
            aria-hidden
            className={`h-2 flex-1 rounded-full ${
              past ? "bg-calm" : now ? "bg-calm/45 ring-2 ring-calm/60" : "bg-surface-sunk"
            }`}
          />
        );
      })}
    </ol>
  );
}

/** The form that starts a season; shared by the first start and the next. */
export function StartSeasonForm({ again = false }: { again?: boolean }) {
  return (
    <form action={startSeason} className="space-y-3 pb-2">
      <p className="text-[15px] text-muted text-pretty">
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
}: {
  season: Season | null;
  standing: SeasonStanding | null;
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
        <span className="min-w-0 flex-1 truncate font-display text-[17px] font-semibold">
          {standing.over ? "Season complete" : `Week ${standing.week} of ${SEASON_WEEKS}`}
          {season.name ? <span className="font-medium text-muted"> · {season.name}</span> : null}
        </span>
        <span className="shrink-0 text-[13px] font-medium text-calm">
          {standing.over
            ? "Look back, choose again"
            : `${standing.daysLeft} ${standing.daysLeft === 1 ? "day" : "days"} left`}
        </span>
      </span>
      <span className="mt-2.5 block">
        <SeasonBar standing={standing} />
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
