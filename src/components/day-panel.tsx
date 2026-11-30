"use client";

import Link from "next/link";
import { useOptimistic, useRef, useState, useTransition } from "react";

import { celebrate } from "@/components/celebration";
import { Rings } from "@/components/rings";
import {
  completeGoal,
  completeGoalOn,
  reopenGoal,
  stepHabitLog,
  setCeiling,
  toggleHabitDay,
  uncommitGoal,
  unplanGoal,
} from "@/lib/actions";
import { haptic } from "@/lib/haptics";

/** One thing that can be ticked today, whatever table it lives in. */
export type DailyItem = {
  key: string;
  /**
   * floor = non-negotiable, habit = goal habit, extra = a one-off logged for
   * that day under the old model; new ones are written as wins instead.
   */
  kind: "floor" | "habit" | "extra";
  id: string;
  title: string;
  note: string | null;
  /** Shown instead of the note while the item is open: a gentle second ask. */
  nudge?: string | null;
  count: number;
  target: number;
  /** The six days before this one, oldest first: whether it was done. */
  trail?: boolean[];
  /**
   * Set for a times-a-week habit: what the week asks, and how many days it
   * has been done this week before this one.
   */
  week?: { before: number; target: number };
  /**
   * On the list as an offer rather than an ask: a times-a-week habit with
   * days still in hand. It joins the day's count only once it is done.
   */
  optional?: boolean;
  /** The good-day version, when one has been written. Floor items only. */
  ceiling?: string | null;
  /** Today reached it. */
  hitCeiling?: boolean;
  /** Where its history lives. */
  href: string;
};

/** A step chosen for the day — one of the Big 3. */
export type WorkItem = {
  id: string;
  title: string;
  /** The goal this step moves — the reason it is on the list. */
  goal?: string | null;
  /** Steps still open under that goal once this one is done. */
  goalLeft?: number;
  /** Life area and due date, already phrased. */
  area: string | null;
  areaColor: string;
  due: { label: string; overdue: boolean } | null;
  done: boolean;
  /** Committed to for the week in the weekly review. */
  committed?: boolean;
  /**
   * A week's commitment not picked for this day: on the list as an offer,
   * and part of the day's count only once it is done.
   */
  offer?: boolean;
};

const isDone = (item: DailyItem) => item.count >= item.target;
/** Whether the day's score counts it: everything asked, and any offer taken up. */
const counted = (item: DailyItem) => !item.optional || isDone(item);

/** A tick is drawn in the colour of the ring it closes. */
const KIND_COLOR: Record<DailyItem["kind"], string> = {
  floor: "var(--accent)",
  habit: "var(--good)",
  extra: "var(--gold)",
};

/** What one tap does to an item — the same rule the server applies. */
function stepped(item: DailyItem): DailyItem {
  const next = item.count + 1;
  return { ...item, count: next > item.target ? 0 : next };
}

/**
 * The day's score and the list that moves it, in one client component so a
 * tap redraws both on the same frame. The server catches up behind it; if a
 * write fails the optimistic state falls back to what the server last said.
 */
export function DayPanel({
  items,
  day,
  isToday,
  work: workItems,
  workHeader,
  workFooter,
  extrasTitle,
  runWithToday,
  children,
}: {
  items: DailyItem[];
  day: string;
  isToday: boolean;
  /** Today's chosen work — the Big 3. */
  work: WorkItem[];
  /** Rendered above the chosen work: the week's plan, when there is one. */
  workHeader?: React.ReactNode;
  /** Rendered under the chosen work: the picker, and anything carried over. */
  workFooter?: React.ReactNode;
  /** Heading of the last group, where the day's own wins are written. */
  extrasTitle: string;
  /** The run as it will stand once today counts. */
  runWithToday: number;
  /** Rendered at the foot of the list — the quick "log something" form. */
  children?: React.ReactNode;
}) {
  const [optimistic, change] = useOptimistic(
    items,
    (state, action: { key: string; kind: "step" | "ceiling" }) =>
      state.map((item) => {
        if (item.key !== action.key) return item;
        if (action.kind === "ceiling") return { ...item, hitCeiling: !item.hitCeiling };
        // Un-ticking a day takes its ceiling with it.
        const next = stepped(item);
        return isDone(next) ? next : { ...next, hitCeiling: false };
      }),
  );
  const step = (key: string) => change({ key, kind: "step" });
  // "toggle" flips a step; "drop" takes it off the day.
  const [optimisticWork, changeWork] = useOptimistic(
    workItems,
    (state, change: { id: string; kind: "toggle" | "drop" }) =>
      change.kind === "drop"
        ? state.filter((item) => item.id !== change.id)
        : state.map((item) => (item.id === change.id ? { ...item, done: !item.done } : item)),
  );
  const [, startTransition] = useTransition();
  // A floor already held when the screen opens is folded to one line: it is
  // done, and what is still open should not be a scroll away. Held by a tap
  // just now, it stays open — nothing collapses under a finger.
  const [openFirst] = useState(
    () => new Map(items.map((item, index) => [item.key, (isDone(item) ? 1000 : 0) + index])),
  );
  // Weekly habits with days in hand when the screen opened: offers, not
  // asks. Fixed at open, so one that gets ticked stays where it was.
  const [offered] = useState(
    () => new Set(items.filter((item) => item.optional && !isDone(item)).map((item) => item.key)),
  );
  const [offersOpen, setOffersOpen] = useState(false);
  const floorList = useRef<HTMLDivElement>(null);
  const [floorFolded, setFloorFolded] = useState(() => {
    const floorItems = items.filter((item) => item.kind === "floor");
    return floorItems.length > 1 && floorItems.every(isDone);
  });

  // The day is judged on what was picked for it, plus any of the week's
  // commitments that got done on it anyway.
  const countedWork = optimisticWork.filter((item) => !item.offer || item.done);
  const work = {
    done: countedWork.filter((item) => item.done).length,
    total: countedWork.length,
  };

  function tapWork(item: WorkItem) {
    haptic();
    if (!item.done && isToday) {
      const asked = optimistic.filter((entry) => !entry.optional);
      const allDaily = asked.every(isDone) && asked.length > 0;
      const lastOne = work.done + 1 === work.total + (item.offer ? 1 : 0);
      // A step finished is a win, and the win is the goal moving: say how
      // far it has to go, by name.
      const moved =
        item.goal && item.goalLeft !== undefined
          ? item.goalLeft === 0
            ? `${item.goal}: that was its last step.`
            : `${item.goal}: ${item.goalLeft} ${item.goalLeft === 1 ? "step" : "steps"} to go.`
          : "That moved a goal. It's on the stack.";
      if (lastOne && allDaily) {
        celebrate({
          size: "burst",
          title: "Every ring closed",
          detail: `Day ${runWithToday} of the run.`,
        });
      } else if (lastOne) {
        celebrate({
          size: "burst",
          title: "Today's work closed",
          detail: moved,
        });
      } else if (work.done === 0 && optimistic.filter(isDone).length === 0) {
        celebrate({
          size: "note",
          title: runWithToday > 1 ? `Day ${runWithToday}` : "Day 1",
          detail: runWithToday > 1 ? "You showed up. The run moves on." : "A run starts here.",
        });
      } else {
        celebrate({ size: "note", title: "Win stacked", detail: moved });
      }
    }
    startTransition(async () => {
      changeWork({ id: item.id, kind: "toggle" });
      if (item.done) await reopenGoal(item.id);
      // An offer taken up is filed under the day it was done on, which is
      // what puts it in that day's count.
      else if (isToday && !item.offer) await completeGoal(item.id);
      else await completeGoalOn(item.id, day);
    });
  }

  function dropWork(item: WorkItem) {
    startTransition(async () => {
      changeWork({ id: item.id, kind: "drop" });
      if (item.offer) await uncommitGoal(item.id);
      else await unplanGoal(item.id);
    });
  }

  /** Says so when a tap earns something — and stays quiet when it doesn't. */
  function mark(item: DailyItem) {
    const after = optimistic.map((entry) => (entry.key === item.key ? stepped(entry) : entry));
    const count = (list: DailyItem[], kind: DailyItem["kind"]) =>
      list.filter((entry) => entry.kind === kind && isDone(entry)).length;
    const total = (kind: DailyItem["kind"]) =>
      optimistic.filter((entry) => entry.kind === kind).length;

    const floorBefore = count(optimistic, "floor");
    const floorAfter = count(after, "floor");
    const doneBefore = optimistic.filter(isDone).length;
    const doneAfter = after.filter(isDone).length;
    if (doneAfter <= doneBefore || !isToday) return;

    const asked = after.filter((entry) => !entry.optional);
    const dailyDone = asked.length > 0 && asked.every(isDone);
    const weekMet =
      item.week !== undefined && isDone(stepped(item)) && item.week.before + 1 === item.week.target;
    // An empty Big 3 ring is not a closed one.
    const everything = dailyDone && work.total > 0 && work.done === work.total;
    const days = `Day ${runWithToday} of the run.`;

    if (everything) {
      celebrate({ size: "burst", title: "Every ring closed", detail: days });
    } else if (dailyDone && work.total === 0) {
      celebrate({
        size: "burst",
        title: "Floor and habits closed",
        detail: "One ring left: pick something that moves a goal.",
      });
    } else if (floorAfter === total("floor") && floorBefore < floorAfter) {
      celebrate({
        size: "burst",
        title: "Floor held",
        detail: "Everything from here is extra.",
      });
    } else if (weekMet) {
      celebrate({
        size: "note",
        title: `${item.week!.target} of ${item.week!.target} this week`,
        detail: `${item.title}: the week's target is met.`,
      });
    } else if (doneBefore === 0 && work.done === 0) {
      // The first tick is what makes today count, so it is the one small
      // tap that gets a word.
      celebrate({
        size: "note",
        title: runWithToday > 1 ? `Day ${runWithToday}` : "Day 1",
        detail: runWithToday > 1 ? "You showed up. The run moves on." : "A run starts here.",
      });
    }
  }

  function tap(item: DailyItem) {
    haptic();
    mark(item);
    startTransition(async () => {
      step(item.key);
      if (item.kind === "habit") await stepHabitLog(item.id, day, item.target);
      else await toggleHabitDay(item.id, day, false);
    });
  }

  function tapCeiling(item: DailyItem) {
    haptic();
    startTransition(async () => {
      change({ key: item.key, kind: "ceiling" });
      await setCeiling(item.id, day, !item.hitCeiling);
    });
  }

  // What is still open leads, so the next thing to do is on the first
  // screen. The order is fixed when the screen opens: a row never jumps away
  // from the finger that just ticked it.
  const floor = optimistic
    .filter((item) => item.kind === "floor")
    .sort((a, b) => (openFirst.get(a.key) ?? 0) - (openFirst.get(b.key) ?? 0));
  const habits = optimistic.filter((item) => item.kind === "habit");
  const extras = optimistic.filter((item) => item.kind === "extra");

  // Habits the day is judged on: the ones with a day of their own, a
  // times-a-week habit on a day it is needed, and any done regardless.
  const habitsAsked = habits.filter(counted);
  const floorDone = floor.filter(isDone).length;
  const habitsDone = habitsAsked.filter(isDone).length;
  const closed = floorDone + habitsDone + work.done;
  const asked = floor.length + habitsAsked.length + work.total;
  // Nothing owed today is a closed ring, not an empty one.
  const habitsClear = habits.length > 0 && habitsAsked.length === 0;

  const rings = [
    {
      label: "Floor",
      done: floorDone,
      total: floor.length,
      color: "var(--accent)",
    },
    {
      label: "Big 3",
      done: work.done,
      total: Math.max(work.total, 1),
      color: "var(--calm)",
    },
    {
      label: "Habits",
      done: habitsClear ? 1 : habitsDone,
      total: habitsClear ? 1 : habitsAsked.length,
      color: "var(--good)",
    },
  ];

  const floorHeld = floor.length > 0 && floorDone === floor.length;
  const everything =
    floorHeld && habitsDone === habitsAsked.length && work.total > 0 && work.done === work.total;
  const status = statusLine({
    floorDone,
    floorTotal: floor.length,
    anyDone: closed > 0,
    habitsLeft: habitsAsked.length - habitsDone,
    workLeft: work.total - work.done,
    workTotal: work.total,
    isToday,
  });

  // The first open floor item is the thing to do next, and it is marked so.
  const nextKey =
    floor.find((item) => !isDone(item))?.key ?? habitsAsked.find((item) => !isDone(item))?.key;

  return (
    <>
      <section
        // The card itself changes when the floor is held: the day has a won
        // state you can see without reading a number.
        className={`card relative overflow-hidden px-4 pb-3.5 pt-5 transition-shadow duration-500 ${
          floorHeld ? "ring-2 ring-accent/45" : ""
        }`}
        aria-label="Today's score"
        data-closed={closed}
        data-asked={asked}
        data-won={floorHeld}
      >
        {floorHeld ? (
          <span
            aria-hidden
            className="animate-rise pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(120% 90% at 50% 0%, color-mix(in oklab, var(--accent) 24%, transparent), transparent 68%)",
            }}
          />
        ) : null}
        <div className="relative flex flex-col items-center text-center">
          <Rings rings={rings} size={176} stroke={14} gap={4}>
            {floorHeld ? (
              <div className="grid place-items-center">
                <svg
                  viewBox="0 0 24 24"
                  className="animate-pop h-11 w-11"
                  fill="none"
                  stroke={everything ? "var(--gold)" : "var(--accent)"}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
                <p className="mt-0.5 font-display text-xs font-bold leading-none tabular-nums text-muted">
                  {closed}/{asked}
                </p>
              </div>
            ) : (
              <div>
                <p className="font-display text-[2.5rem] font-bold leading-none tabular-nums">
                  {closed}
                </p>
                <p className="mt-1 text-xs font-medium leading-none text-muted">of {asked}</p>
              </div>
            )}
          </Rings>

          <p className="mt-3 font-display text-2xl font-bold leading-tight tracking-tight text-balance">
            {status.head}
          </p>
          <p className="mt-1 text-sm leading-snug text-muted text-pretty">{status.sub}</p>

          <ul className="mt-3 grid w-full grid-cols-3 gap-2">
            <Legend color="var(--accent)" label="Floor" done={floorDone} total={floor.length} />
            <Legend color="var(--calm)" label="Big 3" done={work.done} total={work.total} />
            <Legend
              color="var(--good)"
              label="Habits"
              done={habitsDone}
              total={habitsAsked.length}
              clear={habitsClear}
            />
          </ul>
        </div>
      </section>

      {floor.length > 0 && floorFolded && floorHeld ? (
        <section className="mt-7">
          <button
            type="button"
            onClick={() => {
              setFloorFolded(false);
              // The button is about to go; hand the focus to what it opened.
              requestAnimationFrame(() => floorList.current?.focus());
            }}
            aria-expanded={false}
            aria-label={`Floor, all ${floor.length} done. Show them`}
            className="card pressable flex min-h-14 w-full items-center gap-3.5 px-4 py-3 text-left"
          >
            <span
              aria-hidden
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-accent-fg"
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
            <span className="min-w-0 flex-1">
              <span className="block font-display text-base font-semibold leading-tight">
                Floor
              </span>
              <span className="mt-0.5 block truncate text-xs text-muted">
                {floor.map((item) => item.title).join(" · ")}
              </span>
            </span>
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 shrink-0 text-muted/60"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </section>
      ) : floor.length > 0 ? (
        <Group title="Floor" aside={`${floorDone}/${floor.length}`} listRef={floorList}>
          {floor.map((item) => (
            <Row
              key={item.key}
              item={item}
              next={item.key === nextKey}
              onTap={() => tap(item)}
              onCeiling={() => tapCeiling(item)}
            />
          ))}
        </Group>
      ) : null}

      <section className="mt-7">
        <div className="mb-2.5 flex items-baseline justify-between px-1">
          <h2 className="font-display text-lg font-semibold tracking-tight">Big 3</h2>
          {work.total > 0 ? (
            <span className="font-display text-sm font-medium tabular-nums text-muted">
              {work.done}/{work.total}
            </span>
          ) : null}
        </div>
        {workHeader}
        {optimisticWork.length > 0 ? (
          <ul className="card divide-y divide-hairline overflow-hidden">
            {optimisticWork.map((item) => (
              <li key={item.id} className="flex items-stretch">
                <button
                  type="button"
                  onClick={() => tapWork(item)}
                  aria-pressed={item.done}
                  aria-label={`${item.title}${item.done ? ", done" : ""}`}
                  className="pressable flex min-h-16 min-w-0 flex-1 items-center gap-3.5 py-3 pl-4 pr-2 text-left"
                >
                  <span
                    aria-hidden
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-[0.7rem] border-[2.5px] transition-colors duration-200 ${
                      item.done ? "border-calm bg-calm" : "border-calm/70"
                    }`}
                  >
                    {item.done ? (
                      <svg
                        viewBox="0 0 24 24"
                        className="animate-pop h-[18px] w-[18px] text-(--background)"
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
                      className={`block text-base font-medium leading-snug text-pretty ${
                        item.done ? "text-muted line-through decoration-muted/50" : ""
                      }`}
                    >
                      {item.title}
                    </span>
                    {item.area || item.due || item.committed ? (
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                        {item.committed ? (
                          <span className="font-semibold text-calm">This week</span>
                        ) : null}
                        {(item.goal ?? item.area) ? (
                          <span className="inline-flex min-w-0 items-center gap-1.5">
                            <span
                              aria-hidden
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ background: item.areaColor }}
                            />
                            <span className="truncate">{item.goal ?? item.area}</span>
                          </span>
                        ) : null}
                        {item.due && !item.done ? (
                          <span className={item.due.overdue ? "font-semibold text-foreground" : ""}>
                            {item.due.label}
                          </span>
                        ) : null}
                      </span>
                    ) : null}
                  </span>
                </button>
                {item.done ? null : (
                  <button
                    type="button"
                    onClick={() => dropWork(item)}
                    aria-label={
                      item.offer ? `Take ${item.title} off this week` : `Put ${item.title} back`
                    }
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
                )}
              </li>
            ))}
          </ul>
        ) : null}
        {workFooter}
      </section>

      {habits.length > 0 ? (
        <Group
          title="Habits"
          aside={habitsClear ? "On track" : `${habitsDone}/${habitsAsked.length}`}
        >
          {habits
            .filter((item) => !offered.has(item.key) || offersOpen)
            .map((item) => (
              <Row
                key={item.key}
                item={item}
                next={item.key === nextKey}
                onTap={() => tap(item)}
                onCeiling={() => tapCeiling(item)}
              />
            ))}
          {/* What the week offers but today does not ask for is one line
              until it is wanted: the list shows what is owed, and the rest
              is a tap away. */}
          {offered.size > 0 && !offersOpen ? (
            <button
              type="button"
              onClick={() => setOffersOpen(true)}
              aria-expanded={false}
              className="pressable flex min-h-14 w-full items-center gap-3.5 px-4 py-3 text-left"
            >
              <span
                aria-hidden
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface-sunk font-display text-sm font-bold text-muted"
              >
                {offered.size}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-medium leading-snug">
                  {offered.size === 1 ? "One more" : `${offered.size} more`} on offer this week
                </span>
                <span className="mt-0.5 block truncate text-xs text-muted">
                  {habits
                    .filter((item) => offered.has(item.key))
                    .map((item) => item.title)
                    .join(" · ")}
                </span>
              </span>
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 shrink-0 text-muted/60"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
          ) : null}
        </Group>
      ) : null}

      {extras.length > 0 || children ? (
        <Group title={extrasTitle}>
          {extras.map((item) => (
            <Row key={item.key} item={item} next={false} onTap={() => tap(item)} />
          ))}
          {children}
        </Group>
      ) : null}
    </>
  );
}

/**
 * Where the day stands, in the app's one definition of a day: it counts the
 * moment anything is done; the floor is what holds it; and past the floor,
 * the thing worth doing is something that moves a goal.
 */
function statusLine({
  floorDone,
  floorTotal,
  anyDone,
  habitsLeft,
  workLeft,
  workTotal,
  isToday,
}: {
  floorDone: number;
  floorTotal: number;
  /** Anything at all is ticked: the day already counts. */
  anyDone: boolean;
  habitsLeft: number;
  workLeft: number;
  workTotal: number;
  isToday: boolean;
}): { head: string; sub: string } {
  if (!isToday) return { head: "A day gone by", sub: "It counts where it happened." };
  if (floorTotal === 0)
    return { head: "Set a floor", sub: "One thing you do even on the worst day." };
  if (floorDone < floorTotal) {
    const left = floorTotal - floorDone;
    return anyDone
      ? { head: `${left} to go`, sub: "Today counts already. Now hold the floor." }
      : { head: "Floor first", sub: "One tap and today counts." };
  }
  if (workTotal === 0) return { head: "Floor held", sub: "Now pick one thing that moves a goal." };
  if (workLeft > 0) return { head: "Floor held", sub: "Now the one thing that moves a goal." };
  if (habitsLeft > 0) return { head: "Floor held", sub: "A goal moved today. The rest is extra." };
  return { head: "Every ring closed", sub: "That's the day." };
}

function Legend({
  color,
  label,
  done,
  total,
  clear = false,
}: {
  color: string;
  label: string;
  done: number;
  total: number;
  /** Nothing is owed today: said in words, since 0/0 reads as a blank. */
  clear?: boolean;
}) {
  return (
    <li className="rounded-2xl bg-surface-sunk px-2 py-2">
      <span className="block font-display text-base font-bold leading-none tabular-nums">
        {clear ? "✓" : total === 0 ? "–" : `${done}/${total}`}
      </span>
      <span className="mt-1.5 flex items-center justify-center gap-1.5 text-xs font-medium text-muted">
        <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
        {label}
        {clear ? <span className="sr-only">: on track</span> : null}
      </span>
    </li>
  );
}

function Group({
  title,
  aside,
  listRef,
  children,
}: {
  title: string;
  aside?: string;
  /** For moving focus to the list when it has just been revealed. */
  listRef?: React.Ref<HTMLDivElement>;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-7">
      <div className="mb-2.5 flex items-baseline justify-between px-1">
        <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>
        {aside ? (
          <span className="font-display text-sm font-medium tabular-nums text-muted">{aside}</span>
        ) : null}
      </div>
      <div
        ref={listRef}
        tabIndex={listRef ? -1 : undefined}
        className="card divide-y divide-hairline overflow-hidden outline-none"
      >
        {children}
      </div>
    </section>
  );
}

function Row({
  item,
  next,
  onTap,
  onCeiling,
}: {
  item: DailyItem;
  next: boolean;
  onTap: () => void;
  onCeiling?: () => void;
}) {
  const done = isDone(item);
  const partial = item.count > 0 && !done;

  return (
    <div className="flex items-stretch">
      <button
        type="button"
        onClick={onTap}
        aria-pressed={done}
        aria-label={`${item.title}${done ? ", done" : ""}`}
        className="pressable flex min-h-16 min-w-0 flex-1 items-center gap-3.5 py-3 pl-4 pr-2 text-left"
      >
        <Check
          done={done}
          partial={partial}
          next={next}
          color={KIND_COLOR[item.kind]}
          item={item}
        />
        <span className="min-w-0 flex-1">
          <span
            className={`block text-base font-medium leading-snug text-pretty transition-colors ${
              done ? "text-muted" : ""
            }`}
          >
            {item.title}
          </span>
          {!done && item.nudge ? (
            <span className="mt-0.5 block text-xs font-semibold leading-snug text-foreground/80 text-pretty">
              {item.nudge}
            </span>
          ) : done && item.hitCeiling && item.ceiling ? (
            <span className="mt-0.5 block truncate text-xs font-medium text-gold">
              {item.ceiling}
            </span>
          ) : item.note ? (
            <span className="mt-0.5 block truncate text-xs text-muted">{item.note}</span>
          ) : null}
        </span>
        {done && item.ceiling ? null : item.week ? (
          <WeekPips
            done={item.week.before + (done ? 1 : 0)}
            target={item.week.target}
            color={KIND_COLOR[item.kind]}
          />
        ) : item.trail ? (
          <Trail days={[...item.trail, done]} color={KIND_COLOR[item.kind]} />
        ) : null}
      </button>
      {/* The floor is the tick. Once it is held, a good day can go further —
          and saying so is one more tap, never a requirement. */}
      {done && item.ceiling && onCeiling ? (
        <button
          type="button"
          onClick={onCeiling}
          aria-pressed={Boolean(item.hitCeiling)}
          aria-label={`${item.title}: reached the ceiling — ${item.ceiling}`}
          className={`pressable my-auto flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors ${
            item.hitCeiling ? "bg-gold text-(--background)" : "bg-surface-sunk text-muted"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M6 14l6-6 6 6M6 20l6-6 6 6" />
          </svg>
          Ceiling
        </button>
      ) : null}
      <Link
        href={item.href}
        aria-label={`${item.title} history`}
        className="pressable grid w-11 shrink-0 place-items-center text-muted/60"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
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
    </div>
  );
}

function Check({
  done,
  partial,
  next,
  color,
  item,
}: {
  done: boolean;
  partial: boolean;
  next: boolean;
  color: string;
  item: DailyItem;
}) {
  return (
    <span
      aria-hidden
      className="relative grid h-8 w-8 shrink-0 place-items-center rounded-full border-[2.5px] transition-[background-color,border-color] duration-200"
      style={{
        borderColor:
          done || partial || next ? color : "color-mix(in srgb, var(--muted) 45%, transparent)",
        background: done ? color : "transparent",
      }}
    >
      {done ? (
        // Keyed so the tick pops every time it lands, not just the first.
        <svg
          key="tick"
          viewBox="0 0 24 24"
          className="animate-pop h-[18px] w-[18px] text-(--background)"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      ) : partial ? (
        <span className="font-display text-2xs font-bold tabular-nums" style={{ color }}>
          {item.count}/{item.target}
        </span>
      ) : null}
    </span>
  );
}

/**
 * The row's own week: seven small marks ending today. A row that shows its
 * record makes the list a scoreboard rather than a checklist — and it shows
 * what was done, with nothing drawn for what wasn't.
 */
function Trail({ days, color }: { days: boolean[]; color: string }) {
  return (
    <span className="flex shrink-0 items-center gap-[3px]" aria-hidden>
      {days.map((met, index) => (
        <span
          key={index}
          className={`rounded-full transition-colors ${
            index === days.length - 1 ? "h-2 w-2" : "h-1.5 w-1.5"
          } ${met ? "" : "bg-foreground/12"}`}
          style={met ? { background: color } : undefined}
        />
      ))}
    </span>
  );
}

/** A times-a-week habit: one pip per time the week asks for. */
function WeekPips({ done, target, color }: { done: number; target: number; color: string }) {
  return (
    <span className="flex shrink-0 items-center gap-2">
      <span className="flex items-center gap-1" aria-hidden>
        {Array.from({ length: target }, (_, index) => (
          <span
            key={index}
            className={`h-2 w-3.5 rounded-full transition-colors ${
              index < done ? "" : "bg-foreground/12"
            }`}
            style={index < done ? { background: color } : undefined}
          />
        ))}
      </span>
      <span className="font-display text-xs font-semibold tabular-nums text-muted">
        <span className="sr-only">This week: </span>
        {Math.min(done, target)}/{target}
      </span>
    </span>
  );
}
