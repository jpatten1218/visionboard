import Link from "next/link";
import { notFound } from "next/navigation";

import { ItemHistory } from "@/components/item-history";
import { Screen } from "@/components/screen";
import { archiveHabit } from "@/lib/actions";
import { categoryColor } from "@/lib/category-color";
import { formatDay, getTimezone, todayIn } from "@/lib/dates";
import { describeRepeat, SLOT_LABEL } from "@/lib/habits";
import { getHabit } from "@/lib/queries";

export default async function HabitPage({ params }: PageProps<"/habits/[id]">) {
  const { id } = await params;
  const timeZone = await getTimezone();
  const habit = await getHabit(id, timeZone);
  if (!habit) notFound();

  const today = todayIn(timeZone);

  return (
    <Screen eyebrow="Habit" title={habit.name} back={{ href: "/daily", label: "Daily setup" }}>
      <p className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        {habit.categoryName ? (
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden
              className="h-2 w-2 rounded-full"
              style={{ background: categoryColor(habit.categorySlot) }}
            />
            {habit.categoryName}
          </span>
        ) : null}
        <span>{describeRepeat(habit)}</span>
        {habit.target_per_day > 1 ? <span>{habit.target_per_day}× a day</span> : null}
        {habit.slot !== "anytime" ? <span>{SLOT_LABEL[habit.slot]}</span> : null}
        {habit.cue ? <span>{habit.cue}</span> : null}
        <span>Since {formatDay(habit.started_on)}</span>
        <Link href="/daily" className="font-semibold text-accent">
          Change it
        </Link>
      </p>

      <ItemHistory
        record={habit.record}
        loggedDates={habit.loggedDates}
        today={today}
        extra={
          habit.target_per_day > 1 ? { label: "Times logged", value: habit.totalLogged } : undefined
        }
      />

      <section className="mt-8">
        <form action={archiveHabit.bind(null, habit.id, habit.archived_at === null)}>
          <button
            type="submit"
            className="pressable min-h-12 w-full rounded-2xl bg-surface-sunk text-sm font-medium"
          >
            {habit.archived_at ? "Bring this habit back" : "Let it go — keeps the history"}
          </button>
        </form>
        <p className="mt-2 px-1 text-xs text-muted text-pretty">
          Letting it go takes it off Today. Every day already done stays counted.
        </p>
      </section>
    </Screen>
  );
}
