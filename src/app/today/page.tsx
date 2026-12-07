import Link from "next/link";

import { ConfirmButton } from "@/components/confirm-button";
import { DayPanel, type DailyItem } from "@/components/day-panel";
import { GoalCover } from "@/components/goal-cover";
import { MilestoneWatcher } from "@/components/milestone-watcher";
import { MomentRow, StreakHero } from "@/components/streak";
import { PhotoView } from "@/components/photo-view";
import { GiveMoments } from "@/components/give-moments";
import { RightSize } from "@/components/right-size";
import { Screen, Section } from "@/components/screen";
import { Sheet } from "@/components/sheet";
import { StartHere, setupDone, type Setup } from "@/components/start-here";
import { MomentCapture } from "@/components/moment-capture";
import { StravaStrip } from "@/components/strava-strip";
import { RunChip, WeekStrip } from "@/components/week-strip";
import {
  addEvidenceEntry,
  completeGoalOn,
  createGoal,
  deleteEvidenceEntry,
  endPause,
  planForDay,
  unplanGoal,
} from "@/lib/actions";
import { categoryColor } from "@/lib/category-color";
import {
  BACKFILL_DAYS,
  dueLabel,
  formatDay,
  getTimezone,
  nextDay,
  recentDays,
  todayIn,
  weekStartOf,
} from "@/lib/dates";
import { SLOT_LABEL } from "@/lib/habits";
import { getMemory, getMomentum, getScoreboard, getWeekReview } from "@/lib/scoreboard";
import { summariseMoments } from "@/lib/moments";
import { SEASON_KEY, SEASON_WEEKS, parseSeason, seasonStanding } from "@/lib/season";
import { CUED_KEY, NORTH_STAR_KEY, RIGHT_SIZED_KEY } from "@/lib/workbook";
import {
  getCategories,
  getHabits,
  getJournal,
  getMoments,
  getPyramid,
  getStravaBoard,
  getStravaDay,
  getToday,
  getWinsOn,
} from "@/lib/queries";

/** The local hour from which Today offers to close the day. */
const CLOSE_FROM_HOUR = 17;

/** Three is a day's work. More than that is a wish list. */
const BIG = 3;

/** The day the screen is showing, kept inside the window you can fill in. */
function dayOnScreen(requested: string | undefined, actualToday: string): string {
  if (!requested || !/^\d{4}-\d{2}-\d{2}$/.test(requested)) return actualToday;
  // No filling in the future, and no wandering back through months of days
  // you were never going to remember anyway.
  return recentDays(actualToday, BACKFILL_DAYS).includes(requested) ? requested : actualToday;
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

export default async function TodayPage({ searchParams }: PageProps<"/today">) {
  const params = await searchParams;
  const timeZone = await getTimezone();
  const actualToday = todayIn(timeZone);
  const on = dayOnScreen(typeof params.on === "string" ? params.on : undefined, actualToday);
  const isToday = on === actualToday;

  const [
    { today, atomic, oneOffs, committed, closed, carried, picker, weekOpen, weekPlan, tomorrow },
    habits,
    momentum,
    week,
    journal,
    focus,
    categories,
    wins,
    strava,
    stravaDay,
    moments,
  ] = await Promise.all([
    getToday(timeZone, on),
    getHabits(timeZone, false, on),
    getMomentum(timeZone),
    getWeekReview(timeZone),
    getJournal(),
    getPyramid(timeZone),
    getCategories(),
    getWinsOn(on),
    getStravaBoard(),
    getStravaDay(on),
    getMoments(),
  ]);

  // The streak is always measured against the real today: standing on
  // yesterday to fill it in must not make the counter report yesterday's.
  const streak = summariseMoments(moments, actualToday, categories);
  const momentsOnDay = moments.filter((moment) => moment.on === today);

  // Coming back after time away is the moment the app either helps or shames.
  const paused = isToday && momentum.pause !== null;
  const returning = isToday && !paused && !momentum.doneToday && momentum.awayDays >= 3;
  // Yesterday was missed entirely. Hand over one thing that is already true
  // before asking for anything new.
  const missedADay = isToday && !paused && !momentum.doneToday && momentum.awayDays >= 2;
  const [memory, board] = await Promise.all([
    missedADay ? getMemory(timeZone) : null,
    getScoreboard(timeZone),
  ]);
  // "Never miss twice" only means something while there is a rhythm to
  // protect. After a long gap every row would carry it, which is noise.
  const nudging = isToday && !returning && !paused && !momentum.restedYesterday;
  // Said once, on the first open row it applies to. Six rows each saying
  // "skipped yesterday" is a list of failures; one is a way back in.
  const firstSkipped = nudging
    ? (atomic.find((goal) => goal.missedYesterday && !goal.doneToday)?.id ??
      habits.find((habit) => habit.dueToday && habit.missedYesterday && !habit.doneToday)?.id ??
      null)
    : null;
  const secondAsk = (id: string, floor: string | null) =>
    id !== firstSkipped
      ? null
      : floor
        ? `Skipped yesterday — the small version counts: ${floor}`
        : "Skipped yesterday — the small version counts";

  // One list, three kinds. The floor leads because it is what the day is
  // judged by; habits follow; anything logged just for today trails.
  const items: DailyItem[] = [
    ...atomic.map(
      (goal): DailyItem => ({
        key: `floor:${goal.id}`,
        kind: "floor",
        id: goal.id,
        title: goal.title,
        note: goal.cue ?? (goal.floor ? `Bad day: ${goal.floor}` : null),
        nudge: secondAsk(goal.id, goal.floor),
        ceiling: goal.ceiling,
        hitCeiling: goal.ceilingToday,
        count: goal.doneToday ? 1 : 0,
        target: 1,
        trail: isToday ? goal.record.last7.slice(0, 6).map((entry) => entry.met) : undefined,
        href: `/non-negotiable/${goal.id}`,
      }),
    ),
    ...habits
      .filter((habit) => habit.dueToday)
      // What the day asks for leads; offers follow. A sort that is stable,
      // so the order set in Daily setup holds within each.
      .sort((a, b) => Number(a.standing?.needed === false) - Number(b.standing?.needed === false))
      .map(
        (habit): DailyItem => ({
          key: `habit:${habit.id}`,
          kind: "habit",
          id: habit.id,
          title: habit.name,
          note:
            [
              habit.cue ?? (habit.goalTitle ? `For ${habit.goalTitle}` : null),
              habit.slot !== "anytime" ? SLOT_LABEL[habit.slot] : null,
              habit.target_per_day > 1 ? `${habit.target_per_day} a day` : null,
            ]
              .filter(Boolean)
              .join(" · ") || null,
          nudge:
            habit.standing?.needed && isToday
              ? habit.standing.reachable
                ? `Today keeps the week at ${habit.standing.target}`
                : // Too late for the full number; one today is still one more.
                  "One today still counts for the week"
              : secondAsk(habit.id, null),
          count: habit.todayCount,
          target: habit.target_per_day,
          ...(habit.standing
            ? {
                week: {
                  before: habit.standing.done - (habit.standing.doneToday ? 1 : 0),
                  target: habit.standing.target,
                },
                optional: !habit.standing.needed,
              }
            : isToday
              ? { trail: habit.record.last7.slice(0, 6).map((entry) => entry.met) }
              : {}),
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
        href: `/non-negotiable/${goal.id}`,
      }),
    ),
  ];

  const season = parseSeason(journal.get(SEASON_KEY));
  const seasonNow = season ? seasonStanding(season, today) : null;

  // Habits that ask every single day, until the question has been answered.
  const oversized = journal.get(RIGHT_SIZED_KEY)
    ? []
    : habits.filter((habit) => habit.repeat_kind === "daily" && habit.weekly_target === null);

  const chosen = committed.length + closed.length;
  // From late afternoon, the day is asked for its best part before it ends.
  // What is remembered of a day is its peak and its end; this makes the end
  // a win, written by the person it happened to.
  const hour = Number(
    new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(
      new Date(),
    ),
  );
  const closing = isToday && hour >= CLOSE_FROM_HOUR;

  // What a working board needs, each ticked by the thing itself existing.
  const setup: Setup = {
    northStar: Boolean(journal.get(NORTH_STAR_KEY)),
    firstWin: momentum.daysBanked > 0,
    goalInFocus: focus.length > 0,
    firstStep: focus.some((goal) => goal.children.length > 0),
    floor: atomic.length > 0,
  };

  // Daily items with no "when", until the question has been asked once.
  const uncued = journal.get(CUED_KEY)
    ? []
    : [
        ...atomic
          .filter((goal) => !goal.cue || !goal.floor)
          .map((goal) => ({
            kind: "floor" as const,
            id: goal.id,
            title: goal.title,
            needsCue: !goal.cue,
            needsSmall: !goal.floor,
          })),
        ...habits
          .filter((habit) => !habit.cue)
          .map((habit) => ({
            kind: "habit" as const,
            id: habit.id,
            title: habit.name,
            needsCue: true,
            needsSmall: false,
          })),
      ];

  // The goal in focus that has gone longest without anything finished under
  // it, and its next open step.
  const quietGoal = [...focus]
    .filter((goal) => goal.stalledDays)
    .sort((a, b) => (b.stalledDays ?? 0) - (a.stalledDays ?? 0))[0];
  const quiet = quietGoal
    ? {
        goal: quietGoal,
        step: picker.find((entry) => entry.id === quietGoal.id)?.steps[0] ?? null,
      }
    : null;

  // What tomorrow could start with: a commitment still open, the quiet
  // goal's next step, or failing those the first step on offer.
  const forTomorrow =
    weekOpen[0] ?? quiet?.step ?? picker.flatMap((entry) => entry.steps)[0] ?? null;

  // Which goal each step belongs to, so a row can say what it is for.
  const goalOf = new Map(
    focus.flatMap((goal) => {
      const steps = goal.children.flatMap((step) => [step, ...step.children]);
      // Open steps under the goal: what is left once one more is done.
      const open = goal.children.filter((step) => step.status === "active").length;
      return steps.map((step) => [step.id, { title: goal.title, open }] as const);
    }),
  );

  const showLog = closing || !isToday || wins.length > 0;

  // One notice at most above the scoreboard, and the most useful one. A
  // stack of cards is a second list to get through before the first.
  const notice: "setup" | "paused" | "back" | "rightsize" | "review" | "moments" | null = !isToday
    ? null
    : !setupDone(setup)
      ? "setup"
      : paused
        ? "paused"
        : returning || memory
          ? "back"
          : week.due
            ? "review"
            : oversized.length > 3
              ? "rightsize"
              : uncued.length >= 3
                ? "moments"
                : null;

  return (
    <Screen
      // The date, and where the day sits in the season when one is running.
      eyebrow={
        seasonNow && !seasonNow.over
          ? `${monthDay(today)} · Week ${seasonNow.week} of ${SEASON_WEEKS}`
          : monthDay(today)
      }
      title={isToday ? weekday(today) : formatDay(today)}
      // The identity statement, read every morning rather than visited.
      quote={journal.get(NORTH_STAR_KEY) || undefined}
      action={
        <RunChip
          run={momentum.run}
          doneToday={momentum.doneToday}
          reservesLeft={momentum.reservesLeft}
        />
      }
    >
      <WeekStrip strip={momentum.strip} on={today} today={actualToday} />

      {notice === "setup" ? (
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
          <Link href="/today" className="pressable shrink-0 text-sm font-semibold text-accent">
            Back to today
          </Link>
        </div>
      )}

      {/* Asked once, while the list is asking for more than a day holds: it
          is the thing most likely to make someone stop opening the app, so
          it comes before the weekly review. */}
      {notice === "rightsize" ? (
        <RightSize habits={oversized.map((habit) => ({ id: habit.id, name: habit.name }))} />
      ) : notice === "review" ? (
        <Link
          href="/review"
          className="card pressable mb-3 flex min-h-12 items-center gap-3 rounded-full px-4 py-2"
        >
          <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full bg-calm" />
          <span className="min-w-0 flex-1 truncate text-sm">
            <span className="font-semibold">Close out the week</span>
            <span className="text-muted"> · five minutes</span>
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

      {notice === "moments" ? <GiveMoments items={uncued} /> : null}

      {notice === "paused" && momentum.pause ? (
        <div className="card mb-4 flex items-center gap-3.5 px-4 py-3.5">
          <span
            aria-hidden
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white"
            style={{ background: "linear-gradient(135deg, var(--cat-1), var(--cat-1-b))" }}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
              <rect x="6.5" y="5" width="4" height="14" rx="1.5" />
              <rect x="13.5" y="5" width="4" height="14" rx="1.5" />
            </svg>
          </span>
          <p className="min-w-0 flex-1 text-sm leading-snug text-pretty">
            <strong className="font-semibold">Paused until {formatDay(momentum.pause.to)}.</strong>{" "}
            <span className="text-muted">The run is waiting. Anything you tick still counts.</span>
          </p>
          <form action={endPause}>
            <button
              type="submit"
              className="pressable min-h-9 shrink-0 rounded-full bg-surface-sunk px-3.5 text-xs font-semibold"
            >
              Resume
            </button>
          </form>
        </div>
      ) : null}

      {/* Coming back, or the morning after a miss: what is already true comes
          before anything is asked. One card, so the floor stays in reach. */}
      {notice === "back" ? (
        <div className="card animate-rise mb-4 overflow-hidden">
          {returning ? (
            <div className="px-5 pb-3.5 pt-4">
              <p className="font-display text-lg font-semibold">Welcome back.</p>
              <p className="mt-1 text-sm text-muted text-pretty">
                {momentum.daysBanked} days banked, none of them gone
                {momentum.bestRun > 1 ? `; best run ${momentum.bestRun}` : ""}. Skip the catch-up —
                one tick starts the next run.
              </p>
            </div>
          ) : null}
          {memory ? (
            <div
              className={`flex items-center gap-3.5 p-3 ${returning ? "border-t border-hairline" : ""}`}
            >
              {memory.imageUrl ? (
                <PhotoView
                  src={memory.imageUrl}
                  title={memory.title}
                  width={144}
                  height={144}
                  sizes="72px"
                  className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-2xl"
                />
              ) : (
                <span
                  aria-hidden
                  className="grid h-[4.5rem] w-[4.5rem] shrink-0 place-items-center rounded-2xl bg-gold/15 text-gold"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-7 w-7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8.500 20h7" />
                  </svg>
                </span>
              )}
              <div className="min-w-0 flex-1 pr-2">
                <p className="eyebrow !text-gold">You did this</p>
                <p className="mt-0.5 font-display text-base font-semibold leading-snug text-pretty">
                  {memory.title}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {memory.daysAgo} days ago. Same person, today.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <DayPanel
        // A different day is a different panel: what was folded or ordered
        // for one day says nothing about another.
        key={today}
        items={items}
        day={today}
        isToday={isToday}
        work={[
          ...[...committed, ...closed].map((goal) => ({ goal, offer: false })),
          ...weekOpen.map((goal) => ({ goal, offer: true })),
        ].map(({ goal, offer }) => ({
          id: goal.id,
          title: goal.title,
          goal: goalOf.get(goal.id)?.title ?? null,
          goalLeft: Math.max(
            0,
            (goalOf.get(goal.id)?.open ?? 1) - (goal.status === "done" ? 0 : 1),
          ),
          area: goal.categoryName,
          areaColor: categoryColor(goal.categorySlot),
          due: goal.target_on ? dueLabel(goal.target_on, actualToday) : null,
          done: goal.status === "done",
          committed: goal.committed_week === weekStartOf(today),
          offer,
        }))}
        workHeader={
          isToday && (week.rule || weekPlan.total > 0) ? (
            <WeekPlan rule={week.rule} done={weekPlan.done} total={weekPlan.total} />
          ) : null
        }
        extrasTitle={
          closing
            ? wins.length > 0
              ? "Day closed on a win"
              : "Close the day"
            : isToday
              ? "Also today"
              : "Also that day"
        }
        runWithToday={momentum.doneToday ? momentum.run : momentum.run + 1}
        workFooter={
          <>
            {/* A held floor is not a moved goal. When nothing has been picked
                for today, the goal that has gone longest without moving is
                put in front of you with its next step one tap away. */}
            {isToday && chosen === 0 && weekOpen.length === 0 && quiet ? (
              <div className="card mb-3 px-4 py-3.5">
                <p className="text-xs font-medium text-muted">
                  {quiet.goal.title} · quiet {quiet.goal.stalledDays} days
                </p>
                {/* The reason, at the moment it is needed: not on a page
                    about the goal, but beside the step being put off. */}
                {quiet.goal.why ? (
                  <p className="mt-1 text-sm italic leading-snug text-muted text-pretty">
                    &ldquo;{quiet.goal.why}&rdquo;
                  </p>
                ) : null}
                {quiet.step ? (
                  <div className="mt-1.5 flex items-center gap-3">
                    <p className="min-w-0 flex-1 text-base font-medium leading-snug text-pretty">
                      {quiet.step.title}
                    </p>
                    <form action={planForDay.bind(null, quiet.step.id, today)}>
                      <button
                        type="submit"
                        className="pressable min-h-11 shrink-0 rounded-full bg-calm px-4 text-sm font-semibold text-white"
                      >
                        Do it today
                      </button>
                    </form>
                  </div>
                ) : (
                  <Link
                    href={`/goal/${quiet.goal.id}`}
                    className="pressable mt-1.5 flex min-h-11 items-center text-base font-medium text-accent"
                  >
                    Write its next step
                  </Link>
                )}
              </div>
            ) : null}
            {/* Closing the day includes opening the next: one thing lined up
                tonight is a decision tomorrow morning does not have to make. */}
            {closing && (tomorrow.length > 0 || forTomorrow) ? (
              <div className="mb-3 rounded-2xl bg-calm/10 px-4 py-3">
                <p className="eyebrow !text-calm">Tomorrow starts with</p>
                {tomorrow.length > 0 ? (
                  <div className="mt-1 flex items-center gap-3">
                    <p className="min-w-0 flex-1 text-base font-medium leading-snug text-pretty">
                      {tomorrow.map((goal) => goal.title).join(" · ")}
                    </p>
                    <form action={unplanGoal.bind(null, tomorrow[0].id)}>
                      <button
                        type="submit"
                        className="pressable min-h-11 shrink-0 px-2 text-xs font-semibold text-muted"
                      >
                        Change
                      </button>
                    </form>
                  </div>
                ) : forTomorrow ? (
                  <div className="mt-1 flex items-center gap-3">
                    <p className="min-w-0 flex-1 text-base font-medium leading-snug text-pretty">
                      {forTomorrow.title}
                    </p>
                    <form action={planForDay.bind(null, forTomorrow.id, nextDay(actualToday))}>
                      <button
                        type="submit"
                        className="pressable min-h-11 shrink-0 rounded-full bg-calm px-4 text-sm font-semibold text-white"
                      >
                        Line it up
                      </button>
                    </form>
                  </div>
                ) : null}
              </div>
            ) : null}
            {isToday && carried.length > 0 ? (
              <div className="card mt-3 px-4 py-3.5">
                <p className="text-sm font-medium text-pretty">
                  {carried.length} picked earlier, still open. Decide again.
                </p>
                <ul className="mt-2 space-y-1.5">
                  {carried.map((goal) => (
                    <li key={goal.id} className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 text-sm text-pretty">{goal.title}</span>
                      {/* Offered only while there is a slot for it. */}
                      {chosen < BIG ? (
                        <form action={planForDay.bind(null, goal.id, today)}>
                          <button
                            type="submit"
                            className="pressable min-h-9 shrink-0 rounded-full bg-accent-soft px-3.5 text-xs font-semibold text-accent"
                          >
                            Today
                          </button>
                        </form>
                      ) : null}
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
                title={isToday ? "Pick today's work" : `Finished on ${formatDay(today)}`}
                triggerClassName={`pressable block w-full text-left ${chosen > 0 ? "mt-3" : ""}`}
                triggerLabel={isToday ? "Pick today's work" : "Mark something finished that day"}
                trigger={
                  isToday ? (
                    // One row, with the open slots drawn in it: three is the
                    // shape of the day and what is not yet chosen is visibly
                    // missing, without three empty rows pushing the rest of
                    // the list off the screen.
                    <span className="flex min-h-14 items-center gap-3 rounded-3xl border border-dashed border-border px-4 text-muted">
                      <span className="flex shrink-0 gap-1.5" aria-hidden>
                        {Array.from({ length: BIG - chosen }, (_, index) => (
                          <span
                            key={index}
                            className="grid h-8 w-8 place-items-center rounded-[0.7rem] border-[2.5px] border-dashed border-calm/50 font-display text-sm font-bold text-calm"
                          >
                            {chosen + index + 1}
                          </span>
                        ))}
                      </span>
                      <span className="min-w-0 flex-1 text-sm font-medium">
                        {chosen === 0 ? "Pick what moves a goal today" : "Pick another"}
                      </span>
                      <svg
                        viewBox="0 0 24 24"
                        className="h-4 w-4 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        aria-hidden
                      >
                        <path d="M12 5v14M5 12h14" />
                      </svg>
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
                    Nothing is in focus yet. Put a goal on Vision and its next step shows up here.
                  </p>
                ) : (
                  <ul className="space-y-5 pb-2">
                    {picker.map((goal) => (
                      <li key={goal.id}>
                        <p className="mb-1.5 flex items-center gap-2 px-1 text-xs font-semibold text-muted">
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
                                  data-sheet-close={chosen + 1 >= BIG && isToday ? "" : undefined}
                                  className="pressable flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left"
                                >
                                  <span className="min-w-0 flex-1">
                                    <span className="block text-base font-medium leading-snug text-pretty">
                                      {step.title}
                                    </span>
                                    {clock ? (
                                      <span
                                        className={`mt-0.5 block text-xs ${clock.overdue ? "text-danger" : "text-muted"}`}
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
                            <form action={createGoal} className="flex items-center gap-2 p-2">
                              <input type="hidden" name="tier" value="micro" />
                              <input type="hidden" name="parent_id" value={goal.id} />
                              <input type="hidden" name="planned_on" value={today} />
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
          </>
        }
      >
        {/* A win written down here is the same thing as a win added with the
            plus: one kind of entry, on the stack, dated to this day. During
            the day the plus is the one way in; this field appears when it has
            a job of its own — closing the day, or filling in one gone by. */}
        {showLog ? (
          <>
            {wins.map((win) => (
              <div key={win.id} className="flex items-center gap-3.5 py-2 pl-4 pr-1">
                <span
                  aria-hidden
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold text-(--background)"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-[18px] w-[18px]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1 text-base font-medium leading-snug text-pretty">
                  {win.title}
                </span>
                <form action={deleteEvidenceEntry.bind(null, win.id)}>
                  <ConfirmButton
                    confirm="Remove?"
                    aria-label={`Remove ${win.title}`}
                    className="pressable grid h-11 w-11 place-items-center text-muted/60"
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
                  </ConfirmButton>
                </form>
              </div>
            ))}
            <form action={addEvidenceEntry} className="flex items-center gap-2 p-2.5">
              <input type="hidden" name="happened_on" value={today} />
              <input
                name="title"
                required
                enterKeyHint="done"
                placeholder={
                  closing
                    ? wins.length > 0
                      ? "Anything else that went right?"
                      : "What went right today?"
                    : isToday
                      ? "Did something else? Stack it"
                      : "A win from that day"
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
          </>
        ) : null}
      </DayPanel>

      {/* The winning streak. Deliberately after the work and before the
          vision: the first part of this screen is what you owe the day, and
          this is what the day gave back. Charlie Rocket's practice — you are
          already on one, and the job is noticing. */}
      <Section
        title="Winning streak"
        aside={
          momentsOnDay.length > 0
            ? `${momentsOnDay.length} ${isToday ? "today" : "that day"}`
            : undefined
        }
      >
        <div className="card p-4">
          <StreakHero stats={streak} compact />
          <div className="mt-4">
            <MomentCapture areas={categories} on={today} isToday={isToday} />
          </div>
          <p className="mt-2.5 px-1 text-2xs text-muted text-pretty">
            Not goals and not tasks. Good things that happened, including the ones you had no hand
            in.
          </p>
        </div>

        {momentsOnDay.length > 0 ? (
          <ul className="mt-2.5 space-y-2">
            {momentsOnDay.map((moment) => (
              <MomentRow key={moment.id} moment={moment} today={actualToday} />
            ))}
          </ul>
        ) : null}

        <Link
          href="/streak"
          className="pressable mt-2.5 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-surface-sunk text-sm font-medium"
        >
          {streak.total === 0 ? "What this is for" : `All ${streak.total} and the numbers`}
          <span aria-hidden>→</span>
        </Link>
      </Section>

      {/* What all of this is for. The board is one tap away, but a picture
          you have to go and look at is a picture you stop seeing. */}
      {isToday && focus.length > 0 ? (
        <Section title="What it's for">
          <ul className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4">
            {/* The big one leads; each cover says how far along it is. */}
            {[...focus]
              .sort((x, y) => Number(y.keystone) - Number(x.keystone))
              .map((goal) => {
                const next = goal.children
                  .filter((step) => step.status === "active")
                  .sort((x, y) => (x.target_on ?? "9999").localeCompare(y.target_on ?? "9999"))[0];
                const stepsDone = goal.children.filter((step) => step.status === "done").length;
                const along = goal.measure
                  ? goal.measure.fraction
                  : goal.children.length > 0
                    ? stepsDone / goal.children.length
                    : null;
                return (
                  <li key={goal.id} className="w-[11.5rem] shrink-0 snap-start">
                    <Link href={`/goal/${goal.id}`} className="pressable block">
                      <GoalCover
                        seed={goal.id}
                        imageUrl={goal.imageUrl}
                        slot={goal.category?.color_slot}
                        area={goal.category?.name}
                        sizes="184px"
                        className="aspect-[4/3] rounded-3xl"
                      >
                        <div className="flex h-full flex-col justify-end p-3.5">
                          <p className="font-display text-base font-bold leading-tight text-white text-balance">
                            {goal.title}
                          </p>
                          <p className="mt-1 truncate text-xs font-medium text-white/80">
                            {next ? `Next: ${next.title}` : "Needs a first step"}
                          </p>
                          {along !== null ? (
                            <span
                              className="mt-2 block h-1 overflow-hidden rounded-full bg-white/25"
                              role="img"
                              aria-label={
                                goal.measure
                                  ? `${goal.measure.value} of ${goal.measure.target} ${goal.measure.label}`
                                  : `${stepsDone} of ${goal.children.length} steps`
                              }
                            >
                              <span
                                className="block h-full rounded-full bg-white"
                                style={{ width: `${Math.max(3, along * 100)}%` }}
                              />
                            </span>
                          ) : null}
                        </div>
                      </GoalCover>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </Section>
      ) : null}

      <MilestoneWatcher
        level={board.level.level}
        earned={board.milestones
          .filter((milestone) => milestone.earned)
          .map((milestone) => ({
            key: milestone.key,
            title: milestone.title,
            detail: milestone.detail,
          }))}
      />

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

/**
 * What the week is being run on: the plan written when last week was closed,
 * and how its commitments stand.
 */
function WeekPlan({ rule, done, total }: { rule: string | null; done: number; total: number }) {
  return (
    <div className="mb-2.5 rounded-2xl bg-calm/10 px-4 py-3">
      <p className="flex items-baseline justify-between gap-3">
        <span className="eyebrow !text-calm">This week</span>
        {total > 0 ? (
          <span className="font-display text-sm font-semibold tabular-nums text-calm">
            {`${done} of ${total} done`}
          </span>
        ) : null}
      </p>
      {rule ? <p className="mt-1 text-sm font-medium leading-snug text-pretty">{rule}</p> : null}
    </div>
  );
}
