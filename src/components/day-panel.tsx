"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";

import { celebrate } from "@/components/celebration";
import { Rings } from "@/components/rings";
import {
  completeGoal,
  completeGoalOn,
  reopenGoal,
  stepHabitLog,
  setCeiling,
  toggleHabitDay,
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
  /** Current run in days. */
  streak: number;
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
  /** Life area and due date, already phrased. */
  area: string | null;
  areaColor: string;
  due: { label: string; overdue: boolean } | null;
  done: boolean;
};

const isDone = (item: DailyItem) => item.count >= item.target;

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
  slots,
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
  /** How many slots the day has. */
  slots: number;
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

  const work = {
    done: optimisticWork.filter((item) => item.done).length,
    total: optimisticWork.length,
  };

  function tapWork(item: WorkItem) {
    haptic();
    if (!item.done && isToday) {
      const allDaily = optimistic.every(isDone) && optimistic.length > 0;
      const lastOne = work.done + 1 === work.total;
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
          detail: "That moved a goal. It's on the stack.",
        });
      } else if (work.done === 0 && optimistic.filter(isDone).length === 0) {
        celebrate({
          size: "note",
          title: runWithToday > 1 ? `Day ${runWithToday}` : "Day 1",
          detail: runWithToday > 1 ? "You showed up. The run moves on." : "A run starts here.",
        });
      }
    }
    startTransition(async () => {
      changeWork({ id: item.id, kind: "toggle" });
      if (item.done) await reopenGoal(item.id);
      else if (isToday) await completeGoal(item.id);
      else await completeGoalOn(item.id, day);
    });
  }

  function dropWork(item: WorkItem) {
    startTransition(async () => {
      changeWork({ id: item.id, kind: "drop" });
      await unplanGoal(item.id);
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

    const dailyDone = doneAfter === after.length && after.length > 0;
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
        detail: "The day is won. The rest is ceiling.",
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

  const floor = optimistic.filter((item) => item.kind === "floor");
  const habits = optimistic.filter((item) => item.kind === "habit");
  const extras = optimistic.filter((item) => item.kind === "extra");

  const floorDone = floor.filter(isDone).length;
  const habitsDone = habits.filter(isDone).length;
  const closed = floorDone + habitsDone + work.done;
  const asked = floor.length + habits.length + work.total;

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
      done: habitsDone,
      total: habits.length,
      color: "var(--good)",
    },
  ];

  // The first open floor item is the thing to do next, and it is marked so.
  const nextKey = floor.find((item) => !isDone(item))?.key ?? habits.find((i) => !isDone(i))?.key;

  return (
    <>
      <section className="card flex items-center gap-5 p-5" aria-label="Today's score">
        <Rings rings={rings}>
          <div>
            <p className="font-display text-[2.5rem] font-bold leading-none tabular-nums">
              {closed}
            </p>
            <p className="mt-0.5 text-xs font-medium text-muted">of {asked}</p>
          </div>
        </Rings>

        <div className="min-w-0 flex-1">
          <ul className="space-y-2">
            <Legend color="var(--accent)" label="Floor" done={floorDone} total={floor.length} />
            <Legend color="var(--calm)" label="Big 3" done={work.done} total={work.total} />
            <Legend color="var(--good)" label="Habits" done={habitsDone} total={habits.length} />
          </ul>
          <p className="mt-3 text-sm font-medium leading-snug text-pretty">
            {statusLine({
              floorDone,
              floorTotal: floor.length,
              habitsLeft: habits.length - habitsDone,
              workLeft: work.total - work.done,
              workTotal: work.total,
              isToday,
            })}
          </p>
        </div>
      </section>

      {floor.length > 0 ? (
        <Group title="Floor" aside={`${floorDone}/${floor.length}`}>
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
              {work.done}/{Math.max(work.total, slots)}
            </span>
          ) : null}
        </div>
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
                      className={`block text-[17px] font-medium leading-snug text-pretty ${
                        item.done ? "text-muted line-through decoration-muted/50" : ""
                      }`}
                    >
                      {item.title}
                    </span>
                    {item.area || item.due ? (
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
                        {item.area ? (
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              aria-hidden
                              className="h-2 w-2 rounded-full"
                              style={{ background: item.areaColor }}
                            />
                            {item.area}
                          </span>
                        ) : null}
                        {item.due && !item.done ? (
                          <span className={item.due.overdue ? "font-medium text-danger" : ""}>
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
                    aria-label={`Put ${item.title} back`}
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
        <Group title="Habits" aside={`${habitsDone}/${habits.length}`}>
          {habits.map((item) => (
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

      <Group title={extrasTitle}>
        {extras.map((item) => (
          <Row key={item.key} item={item} next={false} onTap={() => tap(item)} />
        ))}
        {children}
      </Group>
    </>
  );
}

function statusLine({
  floorDone,
  floorTotal,
  habitsLeft,
  workLeft,
  workTotal,
  isToday,
}: {
  floorDone: number;
  floorTotal: number;
  habitsLeft: number;
  workLeft: number;
  workTotal: number;
  isToday: boolean;
}): string {
  if (!isToday) return "Filling in a day that's gone. It counts where it happened.";
  if (floorTotal === 0) return "Set a floor: one thing you do even on the worst day.";
  if (floorDone === 0) return "Floor first. One tap starts the day.";
  if (floorDone < floorTotal) {
    const left = floorTotal - floorDone;
    return `${left} to go on the floor. Keep it small.`;
  }
  if (habitsLeft > 0 || workLeft > 0) return "Floor held. Everything from here is ceiling.";
  if (workTotal === 0) return "Floor and habits closed. Pick one thing that moves a goal.";
  return "Every ring closed. That's the day.";
}

function Legend({
  color,
  label,
  done,
  total,
}: {
  color: string;
  label: string;
  done: number;
  total: number;
}) {
  return (
    <li className="flex items-center gap-2 text-sm">
      <span
        aria-hidden
        className="h-2.5 w-2.5 shrink-0 rounded-full"
        style={{ background: color }}
      />
      <span className="min-w-0 flex-1 text-muted">{label}</span>
      <span className="font-display font-semibold tabular-nums">
        {total === 0 ? "–" : `${done}/${total}`}
      </span>
    </li>
  );
}

function Group({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: string;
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
      <div className="card divide-y divide-hairline overflow-hidden">{children}</div>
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
            className={`block text-[17px] font-medium leading-snug text-pretty transition-colors ${
              done ? "text-muted" : ""
            }`}
          >
            {item.title}
          </span>
          {!done && item.nudge ? (
            <span className="mt-0.5 block text-[13px] font-medium leading-snug text-gold text-pretty">
              {item.nudge}
            </span>
          ) : done && item.hitCeiling && item.ceiling ? (
            <span className="mt-0.5 block truncate text-[13px] font-medium text-gold">
              {item.ceiling}
            </span>
          ) : item.note ? (
            <span className="mt-0.5 block truncate text-[13px] text-muted">{item.note}</span>
          ) : null}
        </span>
        {item.streak > 1 && !(done && item.ceiling) ? (
          <span className="flex shrink-0 items-center gap-0.5 font-display text-sm font-semibold tabular-nums text-accent">
            <Flame />
            {item.streak}
          </span>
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
        <span className="font-display text-[11px] font-bold tabular-nums" style={{ color }}>
          {item.count}/{item.target}
        </span>
      ) : null}
    </span>
  );
}

function Flame() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
      <path d="M12.9 2.3c.4 3-1 4.700-2.600 6.300C8.600 10.300 7 12.100 7 14.800 7 18 9.400 20.500 12.500 20.500S18 18 18 14.800c0-2.400-1.100-4.200-2.300-5.500-.300 1.400-.900 2.300-1.900 2.900.500-3.600-.300-7.400-.900-9.900z" />
    </svg>
  );
}
