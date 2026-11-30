import Link from "next/link";

import { AddGoalForm } from "@/components/add-goal-form";
import { HabitForm } from "@/components/habit-form";
import { StravaSettings } from "@/components/strava-settings";
import { CategorySelect, Field, FloorCeilingFields } from "@/components/goal-card";
import { EmptyState, Screen } from "@/components/screen";
import {
  addCategory,
  deleteCategory,
  deleteGoal,
  deleteHabit,
  renameCategory,
  saveWeeklyReview,
  updateGoal,
} from "@/lib/actions";
import { categoryColor } from "@/lib/category-color";
import { formatDay, getTimezone } from "@/lib/dates";
import { describeRepeat, SLOT_LABEL } from "@/lib/habits";
import {
  getCategories,
  getHabits,
  getMacroTitles,
  getStravaBoard,
  getToday,
  getUniversalGoals,
  getWeek,
} from "@/lib/queries";
import { PULL_QUOTES } from "@/lib/workbook";

export default async function CompassPage({ searchParams }: PageProps<"/compass">) {
  const params = await searchParams;
  const timeZone = await getTimezone();
  const [universal, week, categories, { atomic }, habits, strava, macroGoals] =
    await Promise.all([
      getUniversalGoals(),
      getWeek(timeZone),
      getCategories(),
      getToday(timeZone),
      getHabits(timeZone),
      getStravaBoard(),
      getMacroTitles(),
    ]);

  return (
    <Screen title="Compass" quote={PULL_QUOTES.direction} back={{ href: "/more", label: "More" }}>
      <section>
        <h2 className="mb-2 px-1 text-[11px] uppercase tracking-[0.16em] text-tier-universal">
          Universal goals — your compass
        </h2>
        <ul className="space-y-2">
          {universal.map((goal) => (
            <li key={goal.id} className="rounded-2xl border border-border bg-surface px-4 py-3">
              <p className="leading-snug text-pretty">{goal.title}</p>
              {goal.detail ? (
                <p className="mt-1 text-sm text-muted text-pretty">{goal.detail}</p>
              ) : null}
            </li>
          ))}
        </ul>
        <p className="mt-2 px-1 text-xs text-muted text-pretty">
          These aren&apos;t checkboxes — they are directions. You don&apos;t finish them. You live
          them.
        </p>
        <div className="mt-3">
          <AddGoalForm tier="universal" label="Universal goal" />
        </div>
      </section>

      <section className="mt-9">
        <div className="mb-4 rounded-2xl border border-border bg-surface-sunk px-4 py-3">
          <p className="text-sm text-pretty">Three kinds of daily thing, kept apart on purpose.</p>
          <ol className="mt-2 space-y-1 text-xs text-muted text-pretty">
            <li>
              <strong className="font-medium text-foreground">Non-negotiables</strong> — the floor.
              Every day, no exceptions.
            </li>
            <li>
              <strong className="font-medium text-foreground">Goal habits</strong> — training that
              serves something on the board. Built and measured, not sworn to.
            </li>
            <li>
              <strong className="font-medium text-foreground">One-offs</strong> — something you did
              once that moved the needle. Logged on Today, stacked on Evidence, gone tomorrow. They
              are not kept here.
            </li>
          </ol>
        </div>

        <h2 className="mb-2 px-1 text-[11px] uppercase tracking-[0.16em] text-tier-atomic">
          1 · Non-negotiables
        </h2>
        <p className="mb-3 px-1 text-xs text-muted text-pretty">
          Your daily floor. Every day, no exceptions — two minutes or less, the things you do even
          on the days you have nothing. They lead Today every morning.
        </p>

        {atomic.length === 0 ? (
          <EmptyState
            title="No non-negotiables yet"
            body="A gallon of water, a ten-minute walk, five minutes of breathwork. Small enough that a bad day can't stop you."
          />
        ) : (
          <ul className="space-y-2">
            {atomic.map((habit) => (
              <li key={habit.id} className="rounded-2xl border border-border bg-surface px-4 py-3">
                {/* The row opens its history, the same way a habit's does. */}
                <Link href={`/non-negotiable/${habit.id}`} className="flex items-start gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block leading-snug text-pretty">{habit.title}</span>
                    {habit.categoryName || habit.floor || habit.ceiling ? (
                      <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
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
                        {habit.floor ? <span>Floor: {habit.floor}</span> : null}
                        {habit.ceiling ? <span>Ceiling: {habit.ceiling}</span> : null}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm tabular-nums">{habit.streak}d</span>
                    <span className="block text-[10px] text-muted">streak</span>
                  </span>
                  <svg
                    viewBox="0 0 24 24"
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </Link>

                <details className="mt-2">
                  <summary className="inline-flex min-h-8 cursor-pointer list-none items-center text-xs text-muted marker:hidden">
                    Edit
                  </summary>
                  <form action={updateGoal} className="mt-2 space-y-2">
                    <input type="hidden" name="id" value={habit.id} />
                    <Field name="title" label="Habit" defaultValue={habit.title} required />
                    <Field name="detail" label="Detail" defaultValue={habit.detail ?? ""} />
                    <CategorySelect
                      categories={categories}
                      defaultValue={habit.category_id ?? ""}
                    />
                    <FloorCeilingFields floor={habit.floor} ceiling={habit.ceiling} />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="min-h-11 flex-1 rounded-xl bg-accent text-sm font-medium text-accent-fg"
                      >
                        Save
                      </button>
                      <button
                        type="submit"
                        formNoValidate
                        formAction={deleteGoal.bind(null, habit.id)}
                        className="min-h-11 rounded-xl border border-border px-4 text-sm text-muted"
                      >
                        Delete
                      </button>
                    </div>
                  </form>
                </details>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3">
          <AddGoalForm
            tier="atomic"
            label="Non-negotiable"
            categories={categories}
            withFloorCeiling
          />
        </div>
      </section>

      <section className="mt-9">
        <h2 className="mb-2 px-1 text-[11px] uppercase tracking-[0.16em] text-tier-micro">
          2 · Goal habits
        </h2>
        <p className="mb-3 px-1 text-xs text-muted text-pretty">
          The work that moves a goal. These can run on chosen days, ask for more than one rep, and
          be missed without the floor giving way. They sit under your non-negotiables on Today.
        </p>

        {habits.length === 0 ? (
          <EmptyState
            title="No habits yet"
            body="Strength work, runs, cold plunge — the training that serves something on the board, tracked without being sworn to."
          />
        ) : (
          <ul className="space-y-2">
            {habits.map((habit) => (
              <li key={habit.id} className="rounded-2xl border border-border bg-surface px-4 py-3">
                <div className="flex items-start gap-3">
                  <Link href={`/habits/${habit.id}`} className="min-w-0 flex-1">
                    <span className="block leading-snug text-pretty">{habit.name}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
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
                      {habit.target_per_day > 1 ? <span>{habit.target_per_day}×/day</span> : null}
                      {habit.slot !== "anytime" ? <span>{SLOT_LABEL[habit.slot]}</span> : null}
                      {habit.goalTitle ? <span>→ {habit.goalTitle}</span> : null}
                    </span>
                  </Link>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm tabular-nums">{habit.streak}d</span>
                    <span className="block text-[10px] text-muted">streak</span>
                  </span>
                  <svg
                    viewBox="0 0 24 24"
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </div>

                <details className="mt-2">
                  <summary className="inline-flex min-h-8 cursor-pointer list-none items-center text-xs text-muted marker:hidden">
                    Edit
                  </summary>
                  <div className="mt-2 space-y-3">
                    <HabitForm categories={categories} goals={macroGoals} habit={habit} />
                    <form action={deleteHabit.bind(null, habit.id)}>
                      <button
                        type="submit"
                        className="min-h-11 w-full rounded-xl border border-border text-sm text-muted"
                      >
                        Delete habit and its history
                      </button>
                    </form>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}

        <details className="mt-3 rounded-2xl border border-dashed border-border">
          <summary className="flex min-h-11 cursor-pointer list-none items-center px-4 text-sm text-muted marker:hidden">
            + Add a habit
          </summary>
          <div className="border-t border-border px-4 py-3">
            <HabitForm categories={categories} goals={macroGoals} />
          </div>
        </details>
      </section>

      <section className="mt-9">
        <h2 className="mb-2 px-1 text-[11px] uppercase tracking-[0.16em] text-muted">Strava</h2>
        <p className="mb-3 px-1 text-xs text-muted text-pretty">
          What you already track elsewhere should not be entered twice. Point a sport type at a
          non-negotiable or a habit and it ticks itself when the activity lands.
        </p>
        <StravaSettings
          board={strava}
          atomic={atomic}
          habits={habits}
          timeZone={timeZone}
          status={typeof params.strava === "string" ? params.strava : undefined}
        />
      </section>

      <section className="mt-9">
        <h2 className="mb-2 px-1 text-[11px] uppercase tracking-[0.16em] text-muted">
          Part 05 — this week
        </h2>
        <div className="rounded-2xl border border-border bg-surface px-4 py-4">
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-semibold">{week.consistencyPct}%</span>
            <span className="text-sm text-muted">consistent since {formatDay(week.weekStart)}</span>
          </div>

          {week.perGoal.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {week.perGoal.map(({ goal, days }) => (
                <li key={goal.id} className="flex items-center gap-3">
                  <span className="min-w-0 flex-1 truncate text-sm">{goal.title}</span>
                  <span className="flex shrink-0 gap-1">
                    {week.days.map((day) => (
                      <span
                        key={day}
                        title={formatDay(day)}
                        className={`h-4 w-4 rounded-[3px] ${
                          days.has(day) ? "bg-accent" : "bg-surface-sunk"
                        }`}
                      />
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted text-pretty">
              Tick your non-negotiables on Today and this fills in.
            </p>
          )}

          <form action={saveWeeklyReview} className="mt-4">
            <input type="hidden" name="week_start" value={week.weekStart} />
            <textarea
              name="note"
              defaultValue={week.review?.note ?? ""}
              rows={2}
              placeholder="Skipped Friday, subbed walks."
              className="w-full resize-y rounded-xl border border-border bg-surface-sunk px-3 py-2 outline-none focus:border-accent"
            />
            <button
              type="submit"
              className="mt-2 min-h-11 w-full rounded-xl border border-border text-sm"
            >
              Save this week&apos;s note
            </button>
          </form>

          <p className="mt-3 text-xs text-muted text-pretty">
            If you were 50% consistent this week, celebrate it. Then aim for 55%.
          </p>
        </div>
      </section>

      <section className="mt-9">
        <h2 className="mb-2 px-1 text-[11px] uppercase tracking-[0.16em] text-muted">Categories</h2>
        <ul className="space-y-2">
          {categories.map((category) => (
            <li key={category.id} className="rounded-2xl border border-border bg-surface px-3 py-2">
              <form action={renameCategory.bind(null, category.id)} className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: categoryColor(category.color_slot) }}
                />
                <input
                  name="name"
                  defaultValue={category.name}
                  aria-label={`Rename ${category.name}`}
                  className="min-h-11 min-w-0 flex-1 rounded-xl bg-transparent px-1 outline-none focus:bg-surface-sunk"
                />
                <button type="submit" className="min-h-11 px-2 text-xs text-muted">
                  Save
                </button>
                <button
                  type="submit"
                  formNoValidate
                  formAction={deleteCategory.bind(null, category.id)}
                  aria-label={`Remove ${category.name}`}
                  className="min-h-11 px-2 text-muted"
                >
                  ×
                </button>
              </form>
            </li>
          ))}
        </ul>
        <p className="mt-2 px-1 text-xs text-muted text-pretty">
          Removing a category leaves its goals on the board — they just lose the label. The board
          groups itself by this order.
        </p>

        <details className="mt-3 rounded-2xl border border-dashed border-border">
          <summary className="flex min-h-11 cursor-pointer list-none items-center px-4 text-sm text-muted marker:hidden">
            + Add a category
          </summary>
          <form action={addCategory} className="space-y-2 border-t border-border px-4 py-3">
            <Field name="name" label="Name" required placeholder="Craft" />
            <button
              type="submit"
              className="min-h-11 w-full rounded-xl bg-accent text-sm font-medium text-accent-fg"
            >
              Add
            </button>
          </form>
        </details>
      </section>

      <p className="mt-9 border-l-2 border-accent pl-3 text-sm italic text-muted text-pretty">
        {PULL_QUOTES.responsibility}
      </p>
      <p className="mt-4 px-1 font-serif text-xl">You&apos;re not dead yet. So live like it.</p>
    </Screen>
  );
}
