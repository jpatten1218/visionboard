import Link from "next/link";

import { BigOneChip, GoalCover, MeasureBadge, ProgressDial } from "@/components/goal-cover";
import { NorthStar } from "@/components/north-star";
import { SaveBoard } from "@/components/save-board";
import { SeasonCard } from "@/components/season-card";
import { EmptyState, Screen, Section } from "@/components/screen";
import { dueLabel, formatMonth, getTimezone, todayIn } from "@/lib/dates";
import {
  getFinishedGoals,
  getJournal,
  getMacroStages,
  getPyramid,
  type GoalNode,
} from "@/lib/queries";
import { getSeasonReport } from "@/lib/scoreboard";
import { SEASON_KEY, parseSeason, seasonStanding } from "@/lib/season";
import { FOCUS_CAP, NORTH_STAR_KEY } from "@/lib/workbook";

export default async function VisionPage() {
  const timeZone = await getTimezone();
  const [macros, { dreams, shelved }, journal, finished] = await Promise.all([
    getPyramid(timeZone),
    getMacroStages(),
    getJournal(),
    getFinishedGoals(timeZone),
  ]);
  // Room in focus and something waiting to fill it.
  const openPlace =
    macros.length > 0 && macros.length < FOCUS_CAP && dreams.length + shelved.length > 0;
  const season = parseSeason(journal.get(SEASON_KEY));
  // Only read when a season is running: which of its weeks have been closed.
  const seasonReport = season ? await getSeasonReport(timeZone) : null;
  const today = todayIn(timeZone);
  // The goal that would define the year leads, wherever it sits in the order.
  const board = [...macros].sort((a, b) => Number(b.keystone) - Number(a.keystone));
  // The last tile of an odd row takes the row, so the board never ends on a
  // tile beside a hole.
  const alone = (index: number) => index === board.length - 1 && board.length % 2 === 0;

  return (
    <Screen title="Vision">
      <NorthStar initial={journal.get(NORTH_STAR_KEY) ?? ""} />
      {macros.length > 0 || season ? (
        <SeasonCard
          season={season}
          standing={season ? seasonStanding(season, todayIn(timeZone)) : null}
          reviewed={seasonReport?.weeks.map((week) => week.reviewed)}
        />
      ) : null}

      <Section
        title="In focus"
        aside={
          macros.length > 3
            ? `${macros.length} · room for 3`
            : macros.length > 0
              ? `${macros.length}`
              : undefined
        }
      >
        {macros.length === 0 ? (
          <EmptyState
            title="Nothing in focus yet"
            body="Start with one goal — six to eighteen months, written in marker."
          >
            <Link
              href="/dreams"
              className="pressable inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-sm font-semibold text-accent-fg"
            >
              Add a goal
            </Link>
          </EmptyState>
        ) : (
          // A board, not a feed: the big one (or the first) across the top,
          // the rest two to a row, so everything in focus is on one screen.
          <ul className="grid grid-cols-2 gap-2.5">
            {board.map((macro, index) => (
              <li key={macro.id} className={index === 0 || alone(index) ? "col-span-2" : ""}>
                <GoalCard
                  macro={macro}
                  today={today}
                  lead={index === 0}
                  wide={index > 0 && alone(index)}
                />
              </li>
            ))}
          </ul>
        )}
      </Section>

      {macros.length > 0 ? <SaveBoard /> : null}

      <Link
        href="/dreams"
        className="card pressable mt-3 flex min-h-16 items-center gap-3.5 px-4 py-3"
      >
        <span
          aria-hidden
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white"
          style={{
            background: "linear-gradient(135deg, var(--cat-7), var(--cat-7-b))",
          }}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
            <path d="M12 2c.5 4.500 2.900 7 7.500 8-4.600 1-7 3.500-7.500 8-.500-4.500-2.900-7-7.500-8 4.600-1 7-3.500 7.500-8z" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          {/* A finished goal leaves a place behind it. Saying so is what
              turns finishing one thing into starting the next. */}
          <span className="block font-medium leading-tight">
            {openPlace ? "A place is open in focus" : "Dream board"}
          </span>
          <span className="mt-0.5 block truncate text-sm text-muted">
            {openPlace
              ? `${dreams.length + shelved.length} waiting — choose what comes in`
              : dreams.length === 0 && shelved.length === 0
                ? "Capture what else you want"
                : [
                    dreams.length > 0 ? `${dreams.length} to weigh` : null,
                    shelved.length > 0 ? `${shelved.length} set aside` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
          </span>
        </span>
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 shrink-0 text-muted"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M9 5l7 7-7 7" />
        </svg>
      </Link>

      {/* What the board has already produced. A goal leaves focus when it is
          finished, but it does not leave the board — this is the life résumé
          the rest of it is adding to. */}
      {finished.length > 0 ? (
        <Section title="Finished" aside={`${finished.length}`}>
          <ul className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4">
            {finished.map((goal) => (
              // One finished goal fills the row; a lone half-width tile
              // beside empty space reads as something missing.
              <li
                key={goal.id}
                className={`shrink-0 snap-start ${finished.length === 1 ? "w-full" : "w-[11.5rem]"}`}
              >
                <Link href={`/goal/${goal.id}`} className="pressable block">
                  <GoalCover
                    seed={goal.id}
                    imageUrl={goal.imageUrl}
                    slot={goal.categorySlot}
                    area={goal.categoryName}
                    sizes={finished.length === 1 ? "(max-width: 430px) 100vw, 400px" : "184px"}
                    className={`rounded-3xl ${finished.length === 1 ? "aspect-[21/9]" : "aspect-[4/3]"}`}
                  >
                    <div className="flex h-full flex-col justify-between p-3.5">
                      <span className="grid h-7 w-7 place-items-center self-end rounded-full bg-good text-(--background)">
                        <svg
                          viewBox="0 0 24 24"
                          className="h-4 w-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden
                        >
                          <path d="M5 12.5l4.5 4.5L19 7.5" />
                        </svg>
                      </span>
                      <div>
                        <p className="font-display text-base font-bold leading-tight text-white text-balance">
                          {goal.title}
                        </p>
                        <p className="mt-1 text-xs font-medium text-white/80">
                          {formatMonth(goal.finishedOn.slice(0, 7))}
                        </p>
                      </div>
                    </div>
                  </GoalCover>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </Screen>
  );
}

function GoalCard({
  macro,
  today,
  lead,
  wide = false,
}: {
  macro: GoalNode;
  today: string;
  /** The full-width card at the top of the board. */
  lead: boolean;
  /** A tile on a row of its own: full width, kept low. */
  wide?: boolean;
}) {
  const total = macro.children.length;
  const done = macro.children.filter((step) => step.status === "done").length;
  // Soonest target first, so "next" is the step the calendar says is next.
  const next = macro.children
    .filter((step) => step.status === "active")
    .sort((a, b) => (a.target_on ?? "9999").localeCompare(b.target_on ?? "9999"))[0];
  const due = macro.target_on ? dueLabel(macro.target_on, today) : null;

  return (
    <Link href={`/goal/${macro.id}`} className="card pressable block h-full overflow-hidden">
      <GoalCover
        seed={macro.id}
        imageUrl={macro.imageUrl}
        slot={macro.category?.color_slot}
        area={macro.category?.name}
        sizes={lead ? "(max-width: 42rem) 100vw, 42rem" : "(max-width: 42rem) 50vw, 21rem"}
        priority={lead}
        className={lead ? "aspect-[16/10]" : wide ? "aspect-[16/7]" : "aspect-[5/6]"}
      >
        <div className={`flex h-full flex-col justify-between ${lead ? "p-4" : "p-3"}`}>
          <div className="flex items-start justify-between gap-2">
            <span className="flex min-w-0 flex-wrap gap-1.5">
              {macro.keystone ? <BigOneChip /> : null}
              {macro.category && (lead || !macro.keystone) ? (
                <span className="max-w-full truncate rounded-full bg-black/35 px-2.5 py-1 text-2xs font-semibold text-white backdrop-blur-md">
                  {macro.category.name}
                </span>
              ) : null}
            </span>
            {macro.measure ? (
              <MeasureBadge measure={macro.measure} />
            ) : total > 0 ? (
              <ProgressDial done={done} total={total} size={lead ? 48 : 42} />
            ) : null}
          </div>
          <h3
            className={`font-display font-bold tracking-tight text-white text-balance ${
              lead ? "text-2xl leading-[1.1]" : "text-lg leading-[1.12]"
            }`}
          >
            {macro.title}
          </h3>
        </div>
      </GoalCover>

      <div className={`flex items-center gap-3 ${lead ? "px-4 py-3" : "px-3 py-2.5"}`}>
        <span className="min-w-0 flex-1">
          {next ? (
            <>
              <span className="eyebrow block">Next</span>
              <span className={`mt-0.5 block truncate font-medium ${lead ? "text-sm" : "text-sm"}`}>
                {next.title}
              </span>
            </>
          ) : total > 0 ? (
            <span className={`font-medium text-good ${lead ? "text-sm" : "text-sm"}`}>
              {lead ? "Every step done — finish it or add one" : "Every step done"}
            </span>
          ) : (
            // Not a warning. A goal with no step is one sentence away from moving.
            <span className={`font-medium text-accent ${lead ? "text-sm" : "text-sm"}`}>
              Write the first step
            </span>
          )}
        </span>
        {lead ? (
          <span className="flex shrink-0 flex-col items-end gap-1 text-xs">
            {due ? (
              <span className={due.overdue ? "font-semibold text-foreground" : "text-muted"}>
                {due.label}
              </span>
            ) : null}
            {macro.blockedByTitle ? (
              <span className="max-w-36 truncate text-muted">After {macro.blockedByTitle}</span>
            ) : macro.stalledDays ? (
              // Quiet, not "stalled", and said plainly rather than in a
              // warning colour: the goal page turns it into a decision.
              <span className="rounded-full bg-surface-sunk px-2 py-0.5 font-medium text-muted">
                Quiet {macro.stalledDays}d
              </span>
            ) : null}
          </span>
        ) : null}
      </div>
    </Link>
  );
}
