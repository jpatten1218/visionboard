import Link from "next/link";
import { notFound } from "next/navigation";

import { HeroFigure, TileRow } from "@/components/capacity";
import { HabitCalendar, HabitConsistency, StreakRuns } from "@/components/habit-charts";
import { Screen } from "@/components/screen";
import { categoryColor } from "@/lib/category-color";
import { formatDay, formatMonth, getTimezone, todayIn } from "@/lib/dates";
import { getNonNegotiable } from "@/lib/queries";

export default async function NonNegotiablePage({
  params,
}: PageProps<"/non-negotiable/[id]">) {
  const { id } = await params;
  const timeZone = await getTimezone();
  const habit = await getNonNegotiable(id, timeZone);
  if (!habit) notFound();

  const today = todayIn(timeZone);
  const days = habit.scheduledDays;

  const months = [...new Set([today.slice(0, 7), ...habit.loggedDates.map((day) => day.slice(0, 7))])]
    .sort((a, b) => b.localeCompare(a))
    .slice(0, 3);

  return (
    <Screen eyebrow="Non-negotiable" title={habit.title}>
      <Link href="/compass" className="mb-4 inline-flex min-h-11 items-center text-sm text-muted">
        ← Compass
      </Link>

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
        <span>Every day</span>
        <span>Since {formatDay(habit.started_on)}</span>
        <span className={habit.doneToday ? "text-emerald-600" : ""}>
          {habit.doneToday ? "Done today" : "Not yet today"}
        </span>
      </p>

      <HeroFigure
        value={habit.streak}
        label="day streak"
        note={
          habit.streak === 0
            ? "Nowhere to go but up. One day starts it."
            : `Longest run so far: ${habit.longestStreak} ${
                habit.longestStreak === 1 ? "day" : "days"
              }.`
        }
      />

      {habit.detail || habit.floor || habit.ceiling ? (
        <dl className="mt-4 space-y-1.5 rounded-2xl border border-border bg-surface px-4 py-3 text-sm">
          {habit.detail ? <p className="text-muted text-pretty">{habit.detail}</p> : null}
          {habit.floor ? (
            <div className="flex gap-2 text-pretty">
              <dt className="shrink-0 text-muted">Floor</dt>
              <dd>{habit.floor}</dd>
            </div>
          ) : null}
          {habit.ceiling ? (
            <div className="flex gap-2 text-pretty">
              <dt className="shrink-0 text-muted">Ceiling</dt>
              <dd>{habit.ceiling}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      <div className="mt-4">
        <TileRow
          tiles={[
            { label: "Days hit", value: habit.successDays },
            { label: "Days missed", value: habit.missedDays },
            { label: "Longest streak", value: habit.longestStreak },
            { label: "Consistency %", value: habit.consistencyPct },
            { label: "Days it asked", value: days },
            { label: "Separate runs", value: habit.runs.length },
          ]}
        />
      </div>

      <section className="mt-8">
        <h2 className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted">Streaks</h2>
        <StreakRuns runs={habit.runs} />
      </section>

      <section className="mt-8">
        <h2 className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted">
          Consistency, last 12 weeks
        </h2>
        <HabitConsistency habit={habit} today={today} />
      </section>

      {/* The month you are in, plus any earlier month that actually holds
          history — otherwise a floor started mid-August reads as empty on the
          first of September. Three is as far back as a phone is worth
          scrolling; the streaks above carry the rest. */}
      {months.map((month, index) => (
        <section key={month} className="mt-8">
          <h2 className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted">
            {month === today.slice(0, 7) ? "This month" : formatMonth(month)}
          </h2>
          <HabitCalendar
            habit={habit}
            today={today}
            month={month}
            legend={index === months.length - 1}
          />
        </section>
      ))}

      <p className="mt-8 px-1 text-sm text-muted text-pretty">
        {habit.consistencyPct >= 50
          ? `You have held this ${habit.consistencyPct}% of the days it has asked. Celebrate it, then aim for ${Math.min(100, habit.consistencyPct + 5)}%.`
          : "A missed day is a missed day, not a verdict. The floor is there so the bad weeks still have a bottom."}
      </p>

      <p className="mt-4 px-1 text-xs text-muted text-pretty">
        Edit and delete live on Compass.
      </p>
    </Screen>
  );
}
