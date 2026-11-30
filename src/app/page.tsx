import Link from "next/link";

import { DayPanel, type DailyItem } from "@/components/day-panel";
import { GoalCover } from "@/components/goal-cover";
import { Screen, Section } from "@/components/screen";
import { Sheet } from "@/components/sheet";
import { StartHere, setupDone, type Setup } from "@/components/start-here";
import { StravaStrip } from "@/components/strava-strip";
import { RunChip, WeekStrip } from "@/components/week-strip";
import {
  completeGoal,
  completeGoalOn,
  createGoal,
  planForDay,
  reopenGoal,
  unplanGoal,
} from "@/lib/actions";
import { categoryColor } from "@/lib/category-color";
import {
  BACKFILL_DAYS,
  dueLabel,
  formatDay,
  getTimezone,
  recentDays,
  todayIn,
} from "@/lib/dates";
import { SLOT_LABEL } from "@/lib/habits";
import { getMomentum, getWeekReview } from "@/lib/scoreboard";
import { NORTH_STAR_KEY } from "@/lib/workbook";
import {
  getCategories,
  getHabits,
  getJournal,
  getPyramid,
  getStravaBoard,
  getStravaDay,
  getToday,
  type Labelled,
} from "@/lib/queries";

/** Three is a day's work. More than that is a wish list. */
const BIG = 3;

/** The day the screen is showing, kept inside the window you can fill in. */
function dayOnScreen(
  requested: string | undefined,
  actualToday: string,
): string {
  if (!requested || !/^\d{4}-\d{2}-\d{2}$/.test(requested)) return actualToday;
  // No filling in the future, and no wandering back through months of days
  // you were never going to remember anyway.
  return recentDays(actualToday, BACKFILL_DAYS).includes(requested)
    ? requested
    : actualToday;
}

const weekday = (isoDate: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long" }).format(
    new Date(`${isoDate}T12:00:00Z`),
  );

const monthDay = (isoDate: string) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
  }).format(new Date(`${isoDate}T12:00:00Z`));

export default async function TodayPage({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const timeZone = await getTimezone();
  const actualToday = todayIn(timeZone);
  const on = dayOnScreen(
    typeof params.on === "string" ? params.on : undefined,
    actualToday,
  );
  const isToday = on === actualToday;

  const [
    { today, atomic, oneOffs, committed, closed, carried, picker },
    habits,
    momentum,
    week,
    journal,
    focus,
    categories,
    strava,
    stravaDay,
  ] = await Promise.all([
    getToday(timeZone, on),
    getHabits(timeZone, false, on),
    getMomentum(timeZone),
    getWeekReview(timeZone),
    getJournal(),
    getPyramid(timeZone),
    getCategories(),
    getStravaBoard(),
    getStravaDay(on),
  ]);

  // Coming back after time away is the moment the app either helps or shames.
  const returning = isToday && !momentum.doneToday && momentum.awayDays >= 3;
  // "Never miss twice" only means something while there is a rhythm to
  // protect. After a long gap every row would carry it, which is noise.
  const nudging = isToday && !returning;
  const secondAsk = (missed: boolean, floor: string | null) =>
    nudging && missed
      ? floor
        ? `Skipped yesterday — the floor counts: ${floor}`
        : "Skipped yesterday — the small version counts"
      : null;

  // One list, three kinds. The floor leads because it is what the day is
  // judged by; habits follow; anything logged just for today trails.
  const items: DailyItem[] = [
    ...atomic.map(
      (goal): DailyItem => ({
        key: `floor:${goal.id}`,
        kind: "floor",
        id: goal.id,
        title: goal.title,
        note: goal.cue ?? (goal.floor ? `Floor: ${goal.floor}` : null),
        nudge: secondAsk(goal.missedYesterday, goal.floor),
        count: goal.doneToday ? 1 : 0,
        target: 1,
        streak: goal.streak,
        href: `/non-negotiable/${goal.id}`,
      }),
    ),
    ...habits
      .filter((habit) => habit.dueToday)
      .map(
        (habit): DailyItem => ({
          key: `habit:${habit.id}`,
          kind: "habit",
          id: habit.id,
          title: habit.name,
          note:
            [
              habit.cue,
              habit.slot !== "anytime" ? SLOT_LABEL[habit.slot] : null,
              habit.target_per_day > 1 ? `${habit.target_per_day} a day` : null,
            ]
              .filter(Boolean)
              .join(" · ") || null,
          nudge: secondAsk(habit.missedYesterday, null),
          count: habit.todayCount,
          target: habit.target_per_day,
          streak: habit.streak,
          href: `/habits/${habit.id}`,
        }),
      ),
    ...oneOffs.map(
      (goal): DailyItem => ({
        key: `extra:${goal.id}`,
        kind: "extra",
        id: goal.id,
        title: goal.title,
        note: goal.categoryName,
        count: goal.doneToday ? 1 : 0,
        target: 1,
        streak: 0,
        href: `/non-negotiable/${goal.id}`,
      }),
    ),
  ];

  const chosen = committed.length + closed.length;
  // What a working board needs, each ticked by the thing itself existing.
  const setup: Setup = {
    northStar: Boolean(journal.get(NORTH_STAR_KEY)),
    firstWin: momentum.daysBanked > 0,
    goalInFocus: focus.length > 0,
    firstStep: focus.some((goal) => goal.children.length > 0),
    floor: atomic.length > 0,
  };

  return (
    <Screen
      eyebrow={monthDay(today)}
      title={isToday ? weekday(today) : formatDay(today)}
      // The identity statement, read every morning rather than visited.
      quote={journal.get(NORTH_STAR_KEY) || undefined}
      action={<RunChip run={momentum.run} doneToday={momentum.doneToday} />}
    >
      <WeekStrip strip={momentum.strip} on={today} today={actualToday} />

      {isToday && !setupDone(setup) ? (
        <StartHere
          setup={setup}
          categories={categories}
          focus={focus.map((goal) => ({ id: goal.id, title: goal.title }))}
          today={actualToday}
        />
      ) : null}

      {/* An unmistakable marker that ticking things here does not touch
          today. Without it a checked box is ambiguous at a glance. */}
      {isToday ? null : (
        <div className="mb-4 flex items-center gap-3 rounded-3xl bg-accent-soft px-4 py-3">
          <p className="min-w-0 flex-1 text-sm font-medium text-pretty">
            Filling in {formatDay(today)}. Ticks land on this day.
          </p>
          <Link
            href="/"
            className="pressable shrink-0 text-sm font-semibold text-accent"
          >
            Back to today
          </Link>
        </div>
      )}

      {/* The weekly cadence, surfaced when it is due rather than left to be
          remembered. */}
      {isToday && week.due ? (
        <Link
          href="/review"
          className="card pressable mb-4 flex items-center gap-3.5 px-4 py-3.5"
        >
          <span
            aria-hidden
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white"
            style={{
              background:
                "linear-gradient(135deg, var(--cat-1), var(--cat-1-b))",
            }}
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
              <path d="M5 6h14v14H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold leading-tight">
              Close out the week
            </span>
            <span className="mt-0.5 block text-sm text-muted">
              {week.score !== null ? `${week.score}% · ` : ""}wins first, ten
              minutes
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
      ) : null}

      {returning ? (
        <div className="card animate-rise mb-4 px-5 py-4">
          <p className="font-display text-lg font-semibold">Welcome back.</p>
          <p className="mt-1 text-sm text-muted text-pretty">
            {momentum.daysBanked} days banked and none of them went anywhere
            {momentum.bestRun > 1 ? ` — best run ${momentum.bestRun}` : ""}.
            Skip the catch-up. One tick on the floor starts the next run.
          </p>
        </div>
      ) : null}

      <DayPanel
        items={items}
        day={today}
        isToday={isToday}
        work={{ done: closed.length, total: chosen }}
        runWithToday={momentum.doneToday ? momentum.run : momentum.run + 1}
        middle={
          <Section
            title="Big 3"
            aside={chosen === 0 ? undefined : `${closed.length}/${chosen}`}
          >
            {chosen > 0 ? (
              <ul className="card divide-y divide-hairline overflow-hidden">
                {committed.map((goal) => (
                  <WorkRow
                    key={goal.id}
                    goal={goal}
                    today={actualToday}
                    on={today}
                    isToday={isToday}
                  />
                ))}
                {closed.map((goal) => (
                  <WorkRow
                    key={goal.id}
                    goal={goal}
                    today={actualToday}
                    on={today}
                    isToday={isToday}
                    done
                  />
                ))}
              </ul>
            ) : null}

            {isToday && carried.length > 0 ? (
              <div className="card mt-3 px-4 py-3.5">
                <p className="text-sm font-medium text-pretty">
                  {carried.length} picked earlier, still open. Decide again.
                </p>
                <ul className="mt-2 space-y-1.5">
                  {carried.map((goal) => (
                    <li key={goal.id} className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 text-sm text-pretty">
                        {goal.title}
                      </span>
                      <form action={planForDay.bind(null, goal.id, today)}>
                        <button
                          type="submit"
                          className="pressable min-h-9 shrink-0 rounded-full bg-accent-soft px-3.5 text-xs font-semibold text-accent"
                        >
                          Today
                        </button>
                      </form>
                      <form action={unplanGoal.bind(null, goal.id)}>
                        <button
                          type="submit"
                          className="pressable min-h-9 shrink-0 px-2 text-xs text-muted"
                        >
                          Drop
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {chosen < BIG || !isToday ? (
              <Sheet
                title={
                  isToday
                    ? "Pick today's work"
                    : `Finished on ${formatDay(today)}`
                }
                triggerClassName={`pressable block w-full text-left ${chosen > 0 ? "mt-3" : ""}`}
                triggerLabel={
                  isToday
                    ? "Pick today's work"
                    : "Mark something finished that day"
                }
                trigger={
                  isToday ? (
                    // The empty slots are the button: three is the shape of the
                    // day, and what is not yet chosen is visibly missing.
                    <span className="block space-y-2">
                      {Array.from({ length: BIG - chosen }, (_, index) => (
                        <span
                          key={index}
                          className="flex min-h-14 items-center gap-3.5 rounded-3xl border border-dashed border-border px-4 text-muted"
                        >
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[0.7rem] border-[2.5px] border-dashed border-calm/50 font-display text-sm font-bold text-calm">
                            {chosen + index + 1}
                          </span>
                          <span className="text-[15px] font-medium">
                            {index === 0
                              ? "Pick what moves a goal today"
                              : "Open"}
                          </span>
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span className="flex min-h-13 items-center justify-center rounded-3xl border border-dashed border-border text-sm font-medium text-muted">
                      Mark something you finished that day
                    </span>
                  )
                }
              >
                {picker.length === 0 ? (
                  <p className="pb-4 text-sm text-muted text-pretty">
                    Nothing is in focus yet. Put a goal on Vision and its next
                    step shows up here.
                  </p>
                ) : (
                  <ul className="space-y-5 pb-2">
                    {picker.map((goal) => (
                      <li key={goal.id}>
                        <p className="mb-1.5 flex items-center gap-2 px-1 text-[13px] font-semibold text-muted">
                          <span
                            aria-hidden
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{
                              background: categoryColor(goal.categorySlot),
                            }}
                          />
                          <span className="min-w-0 truncate">{goal.title}</span>
                        </p>
                        <div className="divide-y divide-hairline overflow-hidden rounded-3xl bg-surface">
                          {goal.steps.map((step) => {
                            const clock = step.target_on
                              ? dueLabel(step.target_on, actualToday)
                              : null;
                            return (
                              <form
                                key={step.id}
                                // On today this is a commitment; on a day already
                                // gone it can only be a record of what happened,
                                // so it finishes the step dated to that day.
                                action={
                                  isToday
                                    ? planForDay.bind(null, step.id, today)
                                    : completeGoalOn.bind(null, step.id, today)
                                }
                              >
                                <button
                                  type="submit"
                                  data-sheet-close={
                                    chosen + 1 >= BIG && isToday
                                      ? ""
                                      : undefined
                                  }
                                  className="pressable flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left"
                                >
                                  <span className="min-w-0 flex-1">
                                    <span className="block text-[16px] font-medium leading-snug text-pretty">
                                      {step.title}
                                    </span>
                                    {clock ? (
                                      <span
                                        className={`mt-0.5 block text-[13px] ${clock.overdue ? "text-danger" : "text-muted"}`}
                                      >
                                        {clock.label}
                                      </span>
                                    ) : null}
                                  </span>
                                  <span className="shrink-0 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-fg">
                                    {isToday ? "Pick" : "Did it"}
                                  </span>
                                </button>
                              </form>
                            );
                          })}
                          {isToday ? (
                            // A goal with nothing to pick is asked for its next
                            // step right here, and that step arrives picked.
                            <form
                              action={createGoal}
                              className="flex items-center gap-2 p-2"
                            >
                              <input type="hidden" name="tier" value="micro" />
                              <input
                                type="hidden"
                                name="parent_id"
                                value={goal.id}
                              />
                              <input
                                type="hidden"
                                name="planned_on"
                                value={today}
                              />
                              <input
                                name="title"
                                required
                                enterKeyHint="done"
                                placeholder={
                                  goal.steps.length === 0
                                    ? "What's the first step?"
                                    : "Or write a new step"
                                }
                                aria-label={`New step for ${goal.title}`}
                                className="min-h-11 min-w-0 flex-1 rounded-2xl bg-surface-sunk px-3.5 outline-none placeholder:text-muted focus:ring-2 focus:ring-accent"
                              />
                              <button
                                type="submit"
                                aria-label="Add and pick"
                                className="pressable grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent"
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
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Sheet>
            ) : null}
          </Section>
        }
      >
        <form action={createGoal} className="flex items-center gap-2 p-2.5">
          <input type="hidden" name="tier" value="atomic" />
          <input type="hidden" name="recurrence" value="one_off" />
          <input type="hidden" name="one_off_on" value={today} />
          <input
            name="title"
            required
            enterKeyHint="done"
            placeholder={
              isToday
                ? "Did something else? Log it"
                : "Log something from that day"
            }
            aria-label="Log something you did"
            className="min-h-11 min-w-0 flex-1 rounded-2xl bg-surface-sunk px-4 outline-none placeholder:text-muted focus:ring-2 focus:ring-accent"
          />
          <button
            type="submit"
            aria-label="Log it"
            className="pressable grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-accent-fg"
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
      </DayPanel>

      {/* What all of this is for. The board is one tap away, but a picture
          you have to go and look at is a picture you stop seeing. */}
      {isToday && focus.length > 0 ? (
        <Section title="What it's for">
          <ul className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4">
            {focus.map((goal) => {
              const next = goal.children
                .filter((step) => step.status === "active")
                .sort((x, y) =>
                  (x.target_on ?? "9999").localeCompare(y.target_on ?? "9999"),
                )[0];
              return (
                <li key={goal.id} className="w-[11.5rem] shrink-0 snap-start">
                  <Link href={`/goal/${goal.id}`} className="pressable block">
                    <GoalCover
                      imageUrl={goal.imageUrl}
                      slot={goal.category?.color_slot}
                      sizes="184px"
                      className="aspect-[4/3] rounded-3xl"
                    >
                      <div className="flex h-full flex-col justify-end p-3.5">
                        <p className="font-display text-[17px] font-bold leading-tight text-white text-balance">
                          {goal.title}
                        </p>
                        <p className="mt-1 truncate text-xs font-medium text-white/80">
                          {next ? `Next: ${next.title}` : "Needs a first step"}
                        </p>
                      </div>
                    </GoalCover>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Section>
      ) : null}

      {strava.connectedOn ? (
        <StravaStrip
          activities={stravaDay}
          linked={new Set(strava.links.keys())}
          day={today}
          isToday={isToday}
        />
      ) : null}
    </Screen>
  );
}

function WorkRow({
  goal,
  today,
  on,
  isToday,
  done,
}: {
  goal: Labelled;
  today: string;
  on: string;
  isToday: boolean;
  done?: boolean;
}) {
  const action = done
    ? reopenGoal.bind(null, goal.id)
    : isToday
      ? completeGoal.bind(null, goal.id)
      : completeGoalOn.bind(null, goal.id, on);

  return (
    <li className="flex items-stretch">
      <form action={action} className="flex min-w-0 flex-1">
        <button
          type="submit"
          aria-pressed={Boolean(done)}
          aria-label={done ? `Reopen ${goal.title}` : `Finish ${goal.title}`}
          className="pressable flex min-h-16 min-w-0 flex-1 items-center gap-3.5 py-3 pl-4 pr-2 text-left"
        >
          <span
            aria-hidden
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-[0.7rem] border-[2.5px] ${
              done ? "border-calm bg-calm text-white" : "border-calm"
            }`}
          >
            {done ? (
              <svg
                viewBox="0 0 24 24"
                className="animate-pop h-[18px] w-[18px]"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            ) : null}
          </span>
          <span className="min-w-0 flex-1">
            <span
              className={`block text-[17px] font-medium leading-snug text-pretty ${done ? "text-muted line-through" : ""}`}
            >
              {goal.title}
            </span>
            <Meta goal={goal} today={today} />
          </span>
        </button>
      </form>
      {done ? null : (
        <form action={unplanGoal.bind(null, goal.id)} className="flex">
          <button
            type="submit"
            aria-label={`Put ${goal.title} back`}
            className="pressable grid w-11 shrink-0 place-items-center text-muted/60"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              aria-hidden
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </form>
      )}
    </li>
  );
}

function Meta({ goal, today }: { goal: Labelled; today: string }) {
  const clock = goal.target_on ? dueLabel(goal.target_on, today) : null;
  if (!goal.categoryName && !clock) return null;

  return (
    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-muted">
      {goal.categoryName ? (
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className="h-2 w-2 rounded-full"
            style={{ background: categoryColor(goal.categorySlot) }}
          />
          {goal.categoryName}
        </span>
      ) : null}
      {clock ? (
        <span className={clock.overdue ? "text-danger" : ""}>
          {clock.label}
        </span>
      ) : null}
    </span>
  );
}
