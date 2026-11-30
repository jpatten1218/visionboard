import { ConfirmButton } from "@/components/confirm-button";
import Link from "next/link";

import { FloorForm, HabitForm } from "@/components/habit-form";
import { EmptyState, Screen, Section } from "@/components/screen";
import { Sheet } from "@/components/sheet";
import {
  archiveHabit,
  deleteGoal,
  deleteHabit,
  moveDailyItem,
  restoreFloorItem,
} from "@/lib/actions";
import { getTimezone } from "@/lib/dates";
import { describeRepeat } from "@/lib/habits";
import {
  getArchivedFloor,
  getCategories,
  getHabits,
  getMacroTitles,
  getToday,
} from "@/lib/queries";

/** More than this on the floor and it stops being a floor. */
const FLOOR_CAP = 4;

/**
 * Where the daily list is set up. Today is for doing; this is for deciding
 * what Today asks. Every row opens its own sheet, so nothing here is a form
 * until you want it to be.
 */
export default async function DailyPage() {
  const timeZone = await getTimezone();
  const [{ atomic }, everyHabit, categories, goals, letGo] = await Promise.all([
    getToday(timeZone),
    getHabits(timeZone, true),
    getCategories(),
    getMacroTitles(),
    getArchivedFloor(),
  ]);
  const habits = everyHabit.filter((habit) => habit.archived_at === null);
  const archived = everyHabit.filter((habit) => habit.archived_at !== null);

  const everyDay = habits.filter(
    (habit) => habit.repeat_kind === "daily" && habit.weekly_target === null,
  ).length;
  const perDay = atomic.length + everyDay;
  // What the rest of the week holds: weekly numbers, and days that were set.
  const acrossWeek = habits.reduce(
    (sum, habit) =>
      sum + (habit.weekly_target ?? (habit.repeat_kind === "weekdays" ? habit.weekdays.length : 0)),
    0,
  );
  const withoutCue = [
    ...atomic.map((goal) => goal.cue),
    ...habits.map((habit) => habit.cue),
  ].filter((cue) => !cue).length;

  // One observation at most, and the most useful one. This is advice, not a
  // rule — nothing here refuses to save.
  const advice =
    atomic.length > FLOOR_CAP
      ? `${atomic.length} on the floor is a lot to never miss. A floor works when it survives your worst day — consider moving one to habits.`
      : everyDay > 3
        ? `${everyDay} habits ask every single day. A workout is three a week, not seven — give each its number and the day becomes one you can win.`
        : withoutCue > 0 && atomic.length + habits.length > 0
          ? `${withoutCue} ${withoutCue === 1 ? "has" : "have"} no "when" yet. Tying it to a moment that already happens is what makes it stick.`
          : null;

  return (
    <Screen title="Daily setup" back={{ href: "/more", label: "More" }}>
      <section className="card p-5">
        <p className="flex items-baseline gap-2">
          <span className="font-display text-[3.25rem] font-bold leading-none tabular-nums">
            {perDay}
          </span>
          <span className="text-[15px] font-medium text-muted">
            asked every single day
            {acrossWeek > 0 ? ` · ${acrossWeek} more across the week` : ""}
          </span>
        </p>
        {advice ? <p className="mt-2.5 text-[15px] leading-snug text-pretty">{advice}</p> : null}
      </section>

      <Section title="Floor" aside={`${atomic.length}`}>
        {atomic.length === 0 ? (
          <EmptyState
            title="No floor yet"
            body="One thing small enough that a bad day can't stop it. Add it with the plus."
          />
        ) : (
          <ul className="card divide-y divide-hairline overflow-hidden">
            {atomic.map((goal, index) => (
              <li key={goal.id}>
                <Sheet
                  title={goal.title}
                  triggerClassName="pressable flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left"
                  trigger={
                    <Row
                      title={goal.title}
                      note={[goal.cue, goal.floor ? `Bad day: ${goal.floor}` : null]
                        .filter(Boolean)
                        .join(" · ")}
                      missing={!goal.cue ? "Add a when" : null}
                    />
                  }
                >
                  <FloorForm goal={goal} categories={categories} />
                  <Mover
                    kind="floor"
                    id={goal.id}
                    first={index === 0}
                    last={index === atomic.length - 1}
                  />
                  <div className="mt-5 flex items-center justify-between gap-3 pb-2">
                    <Link
                      href={`/non-negotiable/${goal.id}`}
                      className="pressable min-h-11 content-center text-[15px] font-medium text-accent"
                    >
                      See its history
                    </Link>
                    <form action={deleteGoal.bind(null, goal.id)}>
                      <ConfirmButton
                        data-sheet-close
                        className="pressable min-h-11 px-2 text-[15px] font-medium text-danger"
                      >
                        Delete
                      </ConfirmButton>
                    </form>
                  </div>
                </Sheet>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Habits" aside={`${habits.length}`}>
        {habits.length === 0 ? (
          <EmptyState
            title="No habits yet"
            body="The training that serves a goal — on the days you choose, missable without the floor giving way."
          />
        ) : (
          <ul className="card divide-y divide-hairline overflow-hidden">
            {habits.map((habit, index) => (
              <li key={habit.id}>
                <Sheet
                  title={habit.name}
                  triggerClassName="pressable flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left"
                  trigger={
                    <Row
                      title={habit.name}
                      note={[
                        describeRepeat(habit),
                        habit.cue,
                        habit.target_per_day > 1 ? `${habit.target_per_day}× a day` : null,
                        habit.goalTitle ? `→ ${habit.goalTitle}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                      missing={!habit.cue ? "Add a when" : null}
                    />
                  }
                >
                  <HabitForm categories={categories} goals={goals} habit={habit} />
                  <Mover
                    kind="habit"
                    id={habit.id}
                    first={index === 0}
                    last={index === habits.length - 1}
                  />
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-x-3 pb-2">
                    <Link
                      href={`/habits/${habit.id}`}
                      className="pressable min-h-11 content-center text-[15px] font-medium text-accent"
                    >
                      See its history
                    </Link>
                    <span className="flex items-center gap-1">
                      <form action={archiveHabit.bind(null, habit.id, true)}>
                        <button
                          type="submit"
                          data-sheet-close
                          className="pressable min-h-11 px-2 text-[15px] font-medium text-muted"
                        >
                          Archive
                        </button>
                      </form>
                      <form action={deleteHabit.bind(null, habit.id)}>
                        <ConfirmButton
                          data-sheet-close
                          className="pressable min-h-11 px-2 text-[15px] font-medium text-danger"
                        >
                          Delete
                        </ConfirmButton>
                      </form>
                    </span>
                  </div>
                </Sheet>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Archiving is only safe if it can be undone from where it was done. */}
      {archived.length + letGo.length > 0 ? (
        <Section title="Archived" aside={`${archived.length + letGo.length}`}>
          <ul className="card divide-y divide-hairline overflow-hidden">
            {letGo.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-4 py-2.5">
                <Link href={`/non-negotiable/${item.id}`} className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-medium text-muted">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-[13px] text-muted">Floor item, let go</span>
                </Link>
                <form action={restoreFloorItem.bind(null, item.id)}>
                  <button
                    type="submit"
                    className="pressable min-h-9 rounded-full bg-surface-sunk px-3.5 text-xs font-semibold"
                  >
                    Bring back
                  </button>
                </form>
              </li>
            ))}
            {archived.map((habit) => (
              <li key={habit.id} className="flex items-center gap-3 px-4 py-2.5">
                <Link href={`/habits/${habit.id}`} className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-medium text-muted">
                    {habit.name}
                  </span>
                  <span className="mt-0.5 block text-[13px] text-muted">
                    {habit.loggedDates.length} days logged, kept
                  </span>
                </Link>
                <form action={archiveHabit.bind(null, habit.id, false)}>
                  <button
                    type="submit"
                    className="pressable min-h-9 rounded-full bg-surface-sunk px-3.5 text-xs font-semibold"
                  >
                    Bring back
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </Screen>
  );
}

function Row({ title, note, missing }: { title: string; note: string; missing: string | null }) {
  return (
    <>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-medium leading-snug text-pretty">{title}</span>
        {note ? <span className="mt-0.5 block truncate text-[13px] text-muted">{note}</span> : null}
      </span>
      {missing ? (
        <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent">
          {missing}
        </span>
      ) : null}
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
    </>
  );
}

/** Two buttons that move a row one place. Order here is the order on Today. */
function Mover({
  kind,
  id,
  first,
  last,
}: {
  kind: "floor" | "habit";
  id: string;
  first: boolean;
  last: boolean;
}) {
  if (first && last) return null;
  const button =
    "pressable min-h-11 flex-1 rounded-2xl bg-surface-sunk text-[15px] font-medium disabled:opacity-40";
  return (
    <div className="mt-3 flex gap-2">
      <form action={moveDailyItem.bind(null, kind, id, -1)} className="flex flex-1">
        <button type="submit" disabled={first} data-sheet-close className={button}>
          Move earlier
        </button>
      </form>
      <form action={moveDailyItem.bind(null, kind, id, 1)} className="flex flex-1">
        <button type="submit" disabled={last} data-sheet-close className={button}>
          Move later
        </button>
      </form>
    </div>
  );
}
