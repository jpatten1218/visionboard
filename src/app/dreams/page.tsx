import Link from "next/link";

import { QUIET_BUTTON } from "@/components/fields";
import { GoalChecks } from "@/components/goal-checks";
import { ReasonTally } from "@/components/goal-state";
import { ParkedSection } from "@/components/parked-section";
import { EmptyState, Screen, Section } from "@/components/screen";
import { Sheet } from "@/components/sheet";
import { createGoal, promoteToFocus, shelveGoal, swapIntoFocus, undropGoal } from "@/lib/actions";
import { categoryColor } from "@/lib/category-color";
import type { GoalRow } from "@/lib/database.types";
import { formatDay, getTimezone, localDateOf } from "@/lib/dates";
import { getAvoidanceBoard, getMacroStages, getPyramid, type GoalNode } from "@/lib/queries";
import { FOCUS_CAP } from "@/lib/workbook";

/**
 * Where goals wait. Capturing is frictionless; committing is a decision —
 * and once focus is full, a trade.
 */
export default async function DreamBoardPage() {
  const timeZone = await getTimezone();
  const [focus, { dreams, shelved, dropped }, parked] = await Promise.all([
    getPyramid(timeZone),
    getMacroStages(),
    getAvoidanceBoard(),
  ]);
  const full = focus.length >= FOCUS_CAP;

  return (
    <Screen title="Dream board" back={{ href: "/vision", label: "Vision" }}>
      {/* Capture first, evaluate later — so the input sits at the top and asks
          for nothing but the idea. */}
      <form action={createGoal} className="card flex items-center gap-2 p-2.5">
        <input type="hidden" name="tier" value="macro" />
        <input
          name="title"
          required
          enterKeyHint="done"
          autoComplete="off"
          placeholder="What else do you want?"
          aria-label="New dream"
          className="min-h-12 min-w-0 flex-1 rounded-2xl bg-surface-sunk px-4 outline-none placeholder:text-muted focus:ring-2 focus:ring-accent"
        />
        <button
          type="submit"
          aria-label="Add dream"
          className="pressable grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent text-accent-fg"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </form>

      {/* Focus as slots, so "full" is something you can see. */}
      <section className="card mt-3 px-5 py-4" aria-label="Focus">
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-lg font-semibold">
            {focus.length} in focus
            <span className="font-medium text-muted"> · room for {FOCUS_CAP}</span>
          </p>
          <span className="flex gap-1.5" aria-hidden>
            {Array.from({ length: Math.max(FOCUS_CAP, focus.length) }, (_, index) => (
              <span
                key={index}
                className={`h-3 w-3 rounded-full ${
                  index < focus.length
                    ? index < FOCUS_CAP
                      ? "bg-accent"
                      : "bg-gold"
                    : "bg-surface-sunk ring-1 ring-hairline"
                }`}
              />
            ))}
          </span>
        </div>
        {focus.length > FOCUS_CAP ? (
          <p className="mt-1.5 text-sm text-muted text-pretty">
            That is {focus.length - FOCUS_CAP} more than fits. Halfway on all of them is how none
            get finished — shelve one and the rest speed up.
          </p>
        ) : null}
        {focus.length > 0 ? (
          <ul className="mt-3 space-y-1.5">
            {focus.map((goal) => (
              <li key={goal.id} className="flex items-center gap-2.5">
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: categoryColor(goal.category?.color_slot) }}
                />
                <Link
                  href={`/goal/${goal.id}`}
                  className="min-w-0 flex-1 truncate text-[15px] font-medium"
                >
                  {goal.title}
                </Link>
                <form action={shelveGoal.bind(null, goal.id)}>
                  <button
                    type="submit"
                    className="pressable min-h-9 rounded-full bg-surface-sunk px-3.5 text-xs font-semibold text-muted"
                  >
                    Shelve
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <Section title="To weigh" aside={dreams.length > 0 ? `${dreams.length}` : undefined}>
        {dreams.length === 0 ? (
          <EmptyState
            title="Nothing waiting"
            body="Dream freely and unreasonably. Nothing here is a commitment until you move it into focus."
          />
        ) : (
          <ul className="space-y-2.5">
            {dreams.map((goal) => (
              <Candidate key={goal.id} goal={goal} focus={focus} full={full} />
            ))}
          </ul>
        )}
      </Section>

      {shelved.length > 0 ? (
        <Section title="Waiting their turn" aside={`${shelved.length}`}>
          <ul className="space-y-2.5">
            {shelved.map((goal) => (
              <Candidate key={goal.id} goal={goal} focus={focus} full={full} shelved />
            ))}
          </ul>
        </Section>
      ) : null}

      <ParkedSection board={parked} />

      {dropped.length > 0 ? (
        <Section title="Let go" aside={`${dropped.length}`}>
          <ReasonTally dropped={dropped} />
          <details className="group mt-2.5">
            <summary
              className={`${QUIET_BUTTON} flex cursor-pointer list-none items-center justify-center`}
            >
              <span className="group-open:hidden">Show what you let go</span>
              <span className="hidden group-open:inline">Hide</span>
            </summary>
            <ul className="card mt-2.5 divide-y divide-hairline">
              {dropped.map((goal) => (
                <li key={goal.id} className="px-4 py-3">
                  <p className="font-medium leading-snug text-pretty">{goal.title}</p>
                  <p className="mt-0.5 text-[13px] text-muted text-pretty">
                    {goal.dropped_at ? formatDay(localDateOf(goal.dropped_at, timeZone)) : ""}
                    {goal.dropped_reason ? ` · ${goal.dropped_reason}` : ""}
                  </p>
                  {goal.dropped_note ? (
                    <p className="mt-1.5 text-sm text-pretty">&ldquo;{goal.dropped_note}&rdquo;</p>
                  ) : null}
                  <form action={undropGoal.bind(null, goal.id)} className="mt-1">
                    <button
                      type="submit"
                      className="pressable min-h-9 text-sm font-medium text-accent"
                    >
                      Pick it back up
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </details>
        </Section>
      ) : null}
    </Screen>
  );
}

function Candidate({
  goal,
  focus,
  full,
  shelved,
}: {
  goal: GoalRow;
  focus: GoalNode[];
  full: boolean;
  shelved?: boolean;
}) {
  const answered = [goal.check_alignment, goal.check_energy, goal.check_impact].filter(
    Boolean,
  ).length;
  const strong = [goal.check_alignment, goal.check_energy, goal.check_impact].filter(
    (value) => value === "high",
  ).length;

  return (
    <li className="card px-4 py-3.5">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 flex-1 font-display text-[17px] font-semibold leading-snug text-pretty">
          {goal.title}
        </p>
        <Sheet
          title="Is it the right goal?"
          triggerLabel={`Weigh ${goal.title}`}
          triggerClassName={`pressable shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
            answered === 0 ? "bg-accent-soft text-accent" : "bg-surface-sunk text-muted"
          }`}
          trigger={answered === 0 ? "Weigh it" : `${strong}/3 strong`}
        >
          <p className="mb-4 text-[15px] font-medium text-pretty">{goal.title}</p>
          <GoalChecks goal={goal} />
        </Sheet>
      </div>

      <div className="mt-3 flex gap-2">
        {full ? (
          <Sheet
            title="Focus is full"
            triggerLabel={`Bring ${goal.title} into focus`}
            triggerClassName="pressable min-h-11 flex-1 rounded-2xl bg-accent text-sm font-semibold text-accent-fg"
            trigger="Bring into focus"
          >
            <p className="text-[15px] text-pretty">
              One in, one out. Which goal makes room for{" "}
              <strong className="font-semibold">{goal.title}</strong>?
            </p>
            <ul className="mt-4 space-y-2">
              {focus.map((current) => (
                <li key={current.id}>
                  <form action={swapIntoFocus.bind(null, goal.id, current.id)}>
                    <button
                      type="submit"
                      data-sheet-close
                      className={`${QUIET_BUTTON} flex items-center gap-3 px-4 text-left`}
                    >
                      <span
                        aria-hidden
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ background: categoryColor(current.category?.color_slot) }}
                      />
                      <span className="min-w-0 flex-1 truncate">Shelve {current.title}</span>
                    </button>
                  </form>
                </li>
              ))}
            </ul>
            {/* A tool that refuses outright is a tool you route around, so
                the override exists — small, and worded as what it is. */}
            <form action={promoteToFocus.bind(null, goal.id)} className="mt-4 pb-2 text-center">
              <button
                type="submit"
                data-sheet-close
                className="pressable min-h-11 px-3 text-sm text-muted underline decoration-muted/40"
              >
                Add it anyway and carry {focus.length + 1}
              </button>
            </form>
          </Sheet>
        ) : (
          <form action={promoteToFocus.bind(null, goal.id)} className="flex-1">
            <button
              type="submit"
              className="pressable min-h-11 w-full rounded-2xl bg-accent text-sm font-semibold text-accent-fg"
            >
              Bring into focus
            </button>
          </form>
        )}
        {shelved ? null : (
          <form action={shelveGoal.bind(null, goal.id)}>
            <button
              type="submit"
              className="pressable min-h-11 rounded-2xl bg-surface-sunk px-4 text-sm font-medium"
            >
              Not now
            </button>
          </form>
        )}
      </div>
    </li>
  );
}
