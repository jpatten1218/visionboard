import Link from "next/link";

import { GoalCover, ProgressDial } from "@/components/goal-cover";
import { NorthStar } from "@/components/north-star";
import { EmptyState, Screen, Section } from "@/components/screen";
import { dueLabel, getTimezone, todayIn } from "@/lib/dates";
import {
  getJournal,
  getMacroStages,
  getPyramid,
  type GoalNode,
} from "@/lib/queries";
import { NORTH_STAR_KEY } from "@/lib/workbook";

export default async function VisionPage() {
  const timeZone = await getTimezone();
  const [macros, { dreams, shelved }, journal] = await Promise.all([
    getPyramid(timeZone),
    getMacroStages(),
    getJournal(),
  ]);
  const today = todayIn(timeZone);

  return (
    <Screen title="Vision">
      <NorthStar initial={journal.get(NORTH_STAR_KEY) ?? ""} />

      <Section
        title="In focus"
        aside={macros.length > 0 ? `${macros.length}` : undefined}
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
          <ul className="space-y-3.5">
            {macros.map((macro, index) => (
              <li key={macro.id}>
                <GoalCard macro={macro} today={today} priority={index === 0} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Link
        href="/dreams"
        className="card pressable mt-4 flex min-h-16 items-center gap-3.5 px-4 py-3"
      >
        <span
          aria-hidden
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white"
          style={{
            background: "linear-gradient(135deg, var(--cat-7), var(--cat-7-b))",
          }}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="currentColor"
            aria-hidden
          >
            <path d="M12 2c.5 4.500 2.900 7 7.500 8-4.600 1-7 3.500-7.500 8-.500-4.500-2.900-7-7.500-8 4.600-1 7-3.500 7.500-8z" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium leading-tight">Dream board</span>
          <span className="mt-0.5 block truncate text-sm text-muted">
            {dreams.length === 0 && shelved.length === 0
              ? "Capture what else you want"
              : [
                  dreams.length > 0 ? `${dreams.length} to weigh` : null,
                  shelved.length > 0
                    ? `${shelved.length} waiting their turn`
                    : null,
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
    </Screen>
  );
}

function GoalCard({
  macro,
  today,
  priority,
}: {
  macro: GoalNode;
  today: string;
  priority: boolean;
}) {
  const total = macro.children.length;
  const done = macro.children.filter((step) => step.status === "done").length;
  // Soonest target first, so "next" is the step the calendar says is next.
  const next = macro.children
    .filter((step) => step.status === "active")
    .sort((a, b) =>
      (a.target_on ?? "9999").localeCompare(b.target_on ?? "9999"),
    )[0];
  const due = macro.target_on ? dueLabel(macro.target_on, today) : null;

  return (
    <Link
      href={`/goal/${macro.id}`}
      className="card pressable block overflow-hidden"
    >
      <GoalCover
        imageUrl={macro.imageUrl}
        slot={macro.category?.color_slot}
        sizes="(max-width: 42rem) 100vw, 42rem"
        priority={priority}
        className="aspect-[2/1]"
      >
        <div className="flex h-full flex-col justify-between p-4">
          <div className="flex items-start justify-between gap-3">
            {macro.category ? (
              <span className="rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                {macro.category.name}
              </span>
            ) : (
              <span />
            )}
            {total > 0 ? <ProgressDial done={done} total={total} /> : null}
          </div>
          <h3 className="font-display text-[1.6rem] font-bold leading-[1.1] tracking-tight text-white text-balance">
            {macro.title}
          </h3>
        </div>
      </GoalCover>

      <div className="flex items-center gap-3 px-4 py-3">
        <span className="min-w-0 flex-1">
          {next ? (
            <>
              <span className="eyebrow block">Next</span>
              <span className="mt-0.5 block truncate text-[15px] font-medium">
                {next.title}
              </span>
            </>
          ) : total > 0 ? (
            <span className="text-[15px] font-medium text-good">
              Every step done — finish it or add one
            </span>
          ) : (
            // Not a warning. A goal with no step is one sentence away from moving.
            <span className="text-[15px] font-medium text-accent">
              Write the first step
            </span>
          )}
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1 text-[13px]">
          {due ? (
            <span
              className={due.overdue ? "font-medium text-danger" : "text-muted"}
            >
              {due.label}
            </span>
          ) : null}
          {macro.blockedByTitle ? (
            <span className="max-w-36 truncate text-muted">
              After {macro.blockedByTitle}
            </span>
          ) : macro.stalledDays ? (
            // Quiet, not "stalled": the goal page turns this into a decision
            // — recommit, shelve or drop — rather than a red mark to live with.
            <span className="rounded-full bg-gold/15 px-2 py-0.5 font-medium text-gold">
              Quiet {macro.stalledDays}d · decide
            </span>
          ) : null}
        </span>
      </div>
    </Link>
  );
}
