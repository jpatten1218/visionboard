import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { notFound } from "next/navigation";

import {
  CategorySelect,
  Field,
  INPUT_CLASS,
  LABEL_CLASS,
  PRIMARY_BUTTON,
  QUIET_BUTTON,
  TextArea,
} from "@/components/fields";
import { BlockedBySelect } from "@/components/goal-checks";
import { DateField } from "@/components/date-field";
import { FinishGoalButton } from "@/components/finish-goal";
import { BigOneChip, GoalCover } from "@/components/goal-cover";
import { StateBanner } from "@/components/goal-state";
import { VisionPhotoButton } from "@/components/proof-photo";
import { NavBar, Section } from "@/components/screen";
import { Sheet } from "@/components/sheet";
import { StepList, type Step } from "@/components/step-list";
import {
  addHabit,
  bumpMeasure,
  createGoal,
  deleteGoalAndLeave,
  dropGoal,
  recommitGoal,
  removeGoalImage,
  reopenGoal,
  saveGoalPlan,
  saveMeasure,
  setKeystone,
  shelveGoal,
  updateGoal,
} from "@/lib/actions";
import { dueLabel, getTimezone, recentDays, todayIn } from "@/lib/dates";
import { isDueOn } from "@/lib/habits";
import { measureOf, type Measure } from "@/lib/measure";
import {
  getCategories,
  getHabits,
  getMacroGoal,
  getMacroTitles,
  type GoalNode,
} from "@/lib/queries";

export default async function GoalPage({ params }: PageProps<"/goal/[id]">) {
  const { id } = await params;
  const timeZone = await getTimezone();
  const [macro, categories, macroTitles, allHabits] = await Promise.all([
    getMacroGoal(id, timeZone),
    getCategories(),
    getMacroTitles(),
    // Archived habits included: the days they were done still count toward
    // a goal's number.
    getHabits(timeZone, true),
  ]);
  if (!macro) notFound();

  const today = todayIn(timeZone);
  const others = macroTitles.filter((other) => other.id !== id);
  const live = macro.status === "active" && macro.stage === "focus";

  const steps: Step[] = macro.children
    .map((micro) => ({
      id: micro.id,
      title: micro.title,
      detail: micro.detail,
      due: micro.target_on ? dueLabel(micro.target_on, today) : null,
      targetOn: micro.target_on,
      done: micro.status === "done",
      hasPhoto: micro.completion_image_path !== null,
      parts: micro.children.map((mini) => ({
        id: mini.id,
        title: mini.title,
        done: mini.status === "done",
      })),
    }))
    // Open steps first, in the order the calendar wants them; finished ones
    // sink to the bottom as the record of what it took.
    .sort((a, b) => Number(a.done) - Number(b.done));

  // The lead measures: what gets done repeatedly that moves this goal. A step
  // is finished once; these are what the weeks are actually made of.
  const week = recentDays(today, 7);
  const mine = allHabits.filter((habit) => habit.goal_id === macro.id);
  const measure = measureOf(
    macro,
    mine.flatMap((habit) => habit.loggedDates),
  );
  const feeders = mine
    .filter((habit) => habit.archived_at === null)
    .map((habit) => {
      const met = new Set(habit.loggedDates);
      return {
        id: habit.id,
        name: habit.name,
        total: habit.loggedDates.length,
        // A times-a-week habit says where the week stands; a day-tied one
        // says how many of the last seven.
        standing: habit.standing,
        days: week.map((day) => ({ day, met: met.has(day), due: isDueOn(habit, day) })),
      };
    });

  const done = steps.filter((step) => step.done).length;
  const due = macro.target_on ? dueLabel(macro.target_on, today) : null;
  const hasPlan = Boolean(macro.why || macro.obstacle || macro.obstacle_plan);

  return (
    <main className="flex-1 overflow-y-auto scroll-touch pad-safe-x">
      <div
        className="animate-rise mx-auto w-full max-w-2xl px-4 pad-safe-top"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 7.5rem)" }}
      >
        <NavBar
          back={{ href: "/vision", label: "Vision" }}
          title={macro.title}
          action={
            <Sheet
              title="Goal settings"
              triggerLabel="Goal settings"
              triggerClassName="pressable grid h-10 w-10 place-items-center rounded-full bg-surface text-foreground ring-1 ring-hairline"
              trigger={
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                  <circle cx="5" cy="12" r="1.8" />
                  <circle cx="12" cy="12" r="1.8" />
                  <circle cx="19" cy="12" r="1.8" />
                </svg>
              }
            >
              <Settings macro={macro} categories={categories} others={others} live={live} />
            </Sheet>
          }
        />

        <GoalCover
          seed={macro.id}
          imageUrl={macro.imageUrl}
          slot={macro.category?.color_slot}
          area={macro.category?.name}
          sizes="(max-width: 42rem) 100vw, 42rem"
          priority
          className="mt-1 aspect-[4/3] rounded-[2rem]"
        >
          <div className="flex h-full flex-col justify-between p-5">
            <div className="flex items-start justify-between gap-3">
              <span className="flex flex-wrap gap-1.5">
                {macro.keystone ? <BigOneChip /> : null}
                <span className="rounded-full bg-black/35 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                  {macro.category?.name ?? "Goal"}
                </span>
              </span>
              {due && live ? (
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-md ${
                    due.overdue ? "bg-danger text-white" : "bg-black/35 text-white"
                  }`}
                >
                  {due.label}
                </span>
              ) : null}
            </div>
            <div>
              {/* A vision board wants pictures. Where there isn't one yet,
                  adding it is a single tap, not a trip through settings. */}
              {live && !macro.imageUrl ? (
                <div className="mb-3">
                  <VisionPhotoButton goalId={macro.id} hasImage={false} onCover />
                </div>
              ) : null}
              <h1 className="font-display text-[2rem] font-bold leading-[1.08] tracking-tight text-white text-balance">
                {macro.title}
              </h1>
              {/* The goal's own number leads when it has one; steps done is
                  the stand-in until then. */}
              {/* The goal's own number has a card of its own just below, so
                  the cover carries steps done only until it has one — each
                  count is said once. */}
              {!measure && steps.length > 0 ? (
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/25">
                    <span
                      className="block h-full rounded-full bg-white transition-[width] duration-700"
                      style={{ width: `${(done / steps.length) * 100}%` }}
                    />
                  </div>
                  <span className="font-display text-sm font-bold tabular-nums text-white">
                    {done}/{steps.length} steps
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        </GoalCover>

        {/* A goal that has been dropped, shelved or finished says so here —
            otherwise pressing the button looks like nothing happened. */}
        <div className="mt-4 empty:hidden">
          <StateBanner goal={macro} timeZone={timeZone} />
        </div>

        {live && macro.stalledDays ? <QuietPrompt macro={macro} /> : null}

        {live || measure ? (
          <MeasureCard
            macro={macro}
            measure={measure}
            live={live}
            hasHabits={mine.length > 0}
            today={today}
          />
        ) : null}

        {live && macro.blockedByTitle ? (
          <p className="card mt-4 px-4 py-3.5 text-sm text-pretty">
            <strong className="font-semibold">After {macro.blockedByTitle}.</strong> Finish that
            first.
          </p>
        ) : null}

        {/* No count here: the cover's bar already says how many are done. */}
        <Section title="Steps">
          <StepList steps={steps} />

          {live ? (
            <form
              action={createGoal}
              className={`card flex items-center gap-2 p-2.5 ${steps.length > 0 ? "mt-3" : ""}`}
            >
              <input type="hidden" name="tier" value="micro" />
              <input type="hidden" name="parent_id" value={macro.id} />
              <input
                name="title"
                required
                enterKeyHint="done"
                placeholder={steps.length === 0 ? "What's the first step?" : "Add a step"}
                aria-label="Add a step"
                className="min-h-11 min-w-0 flex-1 rounded-2xl bg-surface-sunk px-4 outline-none placeholder:text-muted focus:ring-2 focus:ring-accent"
              />
              <button
                type="submit"
                aria-label="Add step"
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
          ) : null}
        </Section>

        {live || feeders.length > 0 ? (
          <Section title="What moves it">
            {feeders.length > 0 ? (
              <ul className="card divide-y divide-hairline overflow-hidden">
                {feeders.map((habit) => {
                  const thisWeek = habit.days.filter((entry) => entry.met).length;
                  return (
                    <li key={habit.id}>
                      <Link
                        href={`/habits/${habit.id}`}
                        className="pressable flex min-h-16 items-center gap-3 px-4 py-3"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-[17px] font-medium leading-snug text-pretty">
                            {habit.name}
                          </span>
                          <span className="mt-0.5 block text-[13px] text-muted">
                            {habit.standing
                              ? `${habit.standing.done} of ${habit.standing.target} this week`
                              : `${thisWeek} in seven days`}{" "}
                            · {habit.total} in all
                          </span>
                        </span>
                        {/* Seven days: a full bar where it happened, a short
                            stub where it was asked and didn't, a dot where it
                            wasn't asked. Height carries it, so it reads on
                            either theme without leaning on a faint tint. */}
                        <span className="flex h-6 shrink-0 items-end gap-1" aria-hidden>
                          {habit.days.map((entry) => (
                            <span
                              key={entry.day}
                              className={`w-2 rounded-full ${
                                entry.met
                                  ? "h-6 bg-good"
                                  : entry.due
                                    ? "h-2.5 bg-foreground/25"
                                    : "h-2 bg-foreground/10"
                              }`}
                            />
                          ))}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}

            {live ? (
              <form
                action={addHabit}
                className={`card flex items-center gap-2 p-2.5 ${feeders.length > 0 ? "mt-3" : ""}`}
              >
                <input type="hidden" name="goal_id" value={macro.id} />
                <input type="hidden" name="category_id" value={macro.category_id ?? ""} />
                <input
                  name="name"
                  required
                  enterKeyHint="done"
                  autoComplete="off"
                  placeholder={
                    feeders.length === 0 ? "What do you repeat to get there?" : "Add another habit"
                  }
                  aria-label="Add a habit toward this goal"
                  className="min-h-11 min-w-0 flex-1 rounded-2xl bg-surface-sunk px-4 outline-none placeholder:text-muted focus:ring-2 focus:ring-accent"
                />
                <button
                  type="submit"
                  aria-label="Add habit"
                  className="pressable grid h-11 w-11 shrink-0 place-items-center rounded-full bg-good-soft text-good"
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
          </Section>
        ) : null}

        <Section title="Why, and what gets in the way">
          <Sheet
            title="The plan behind it"
            triggerLabel="Edit why and obstacle plan"
            triggerClassName="card pressable block w-full px-5 py-4 text-left"
            trigger={
              hasPlan ? (
                <span className="block space-y-3">
                  {macro.why ? (
                    <span className="block font-display text-lg font-medium leading-snug text-pretty">
                      {macro.why}
                    </span>
                  ) : null}
                  {macro.obstacle || macro.obstacle_plan ? (
                    <span className="block text-[15px] leading-snug text-muted text-pretty">
                      <strong className="font-semibold text-foreground">
                        When {lowerFirst(macro.obstacle ?? "it gets hard")}
                      </strong>
                      {macro.obstacle_plan ? `, I will ${lowerFirst(macro.obstacle_plan)}` : ""}
                    </span>
                  ) : null}
                </span>
              ) : (
                // The picture alone is the weakest form of a goal. This is
                // the one prompt on the page that asks for writing.
                <span className="block">
                  <span className="block font-medium text-accent">Write why this matters</span>
                  <span className="mt-0.5 block text-sm text-muted text-pretty">
                    And what will get in the way. Three sentences now beat willpower later.
                  </span>
                </span>
              )
            }
          >
            <form action={saveGoalPlan.bind(null, macro.id)} className="space-y-3 pb-2">
              <TextArea
                name="why"
                label="Why does this matter to you?"
                defaultValue={macro.why ?? ""}
                placeholder="Because my kids will remember who showed up."
                rows={3}
              />
              <TextArea
                name="obstacle"
                label="What is most likely to get in the way?"
                defaultValue={macro.obstacle ?? ""}
                placeholder="I'm wiped out by 8pm"
              />
              <TextArea
                name="obstacle_plan"
                label="When that happens, I will…"
                defaultValue={macro.obstacle_plan ?? ""}
                placeholder="do the two-minute version before dinner"
              />
              <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
                Save
              </button>
            </form>
          </Sheet>
        </Section>

        {live ? (
          <div className="mt-8">
            <FinishGoalButton
              id={macro.id}
              title={macro.title}
              ready={steps.length > 0 && done === steps.length}
            />
          </div>
        ) : macro.status === "done" ? (
          <form action={reopenGoal.bind(null, macro.id)} className="mt-8">
            <button type="submit" className={QUIET_BUTTON}>
              Reopen this goal
            </button>
          </form>
        ) : null}
      </div>
    </main>
  );
}

const lowerFirst = (text: string) =>
  text.charAt(0).toLowerCase() + text.slice(1).replace(/\.$/, "");

/**
 * Section 07, made into a decision rather than a nag. Nothing has moved in a
 * month: say it is still on, park it, or let it go on purpose.
 */
/**
 * The goal's one number. Steps say what to do next; this says how far along
 * the thing itself is. Counted by a tap, or by the goal's own habits.
 */
function MeasureCard({
  macro,
  measure,
  live,
  hasHabits,
  today,
}: {
  macro: GoalNode;
  measure: Measure | null;
  live: boolean;
  hasHabits: boolean;
  today: string;
}) {
  const form = (
    <form action={saveMeasure} className="space-y-3 pb-2">
      <input type="hidden" name="id" value={macro.id} />
      <input type="hidden" name="measure_since" value={today} />
      <div className="grid grid-cols-[1fr_2fr] gap-2">
        <label className="block">
          <span className={LABEL_CLASS}>How many</span>
          <input
            name="measure_target"
            inputMode="numeric"
            defaultValue={macro.measure_target ?? ""}
            placeholder="150"
            className={INPUT_CLASS}
          />
        </label>
        <label className="block">
          <span className={LABEL_CLASS}>Of what</span>
          <input
            name="measure_label"
            defaultValue={macro.measure_label ?? ""}
            placeholder="workouts"
            autoCapitalize="none"
            className={INPUT_CLASS}
          />
        </label>
      </div>
      <fieldset>
        <legend className={LABEL_CLASS}>Counted by</legend>
        <div className="flex gap-1.5">
          {(
            [
              ["manual", "A tap here"],
              ["habits", "Its habits"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className={`pressable grid min-h-12 flex-1 cursor-pointer place-items-center rounded-2xl bg-surface-sunk text-sm font-semibold text-muted has-checked:bg-accent has-checked:text-accent-fg ${
                value === "habits" && !hasHabits ? "pointer-events-none opacity-40" : ""
              }`}
            >
              <input
                type="radio"
                name="measure_source"
                value={value}
                defaultChecked={(measure?.source ?? "manual") === value}
                disabled={value === "habits" && !hasHabits}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="px-1 text-[13px] text-muted text-pretty">
        {hasHabits
          ? "Its habits: every day one of this goal's habits is done adds one, from today."
          : "Point a habit at this goal and it can do the counting."}{" "}
        Leave the number empty to take the measure off.
      </p>
      <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
        Save
      </button>
    </form>
  );

  if (!measure) {
    return (
      <Sheet
        title="Give it a number"
        triggerClassName="card pressable mt-4 block w-full px-5 py-4 text-left"
        trigger={
          <span className="block">
            <span className="block font-medium text-accent">Give it a number</span>
            <span className="mt-0.5 block text-sm text-muted text-pretty">
              150 workouts. 20 calls. 12 dates. One number says how far along it really is.
            </span>
          </span>
        }
      >
        {form}
      </Sheet>
    );
  }

  return (
    <section className="card mt-4 p-5" aria-label="Measure">
      <div className="flex items-end justify-between gap-3">
        <p className="min-w-0">
          <span className="font-display text-[2.75rem] font-bold leading-none tracking-tight tabular-nums">
            {measure.value}
          </span>
          <span className="ml-1.5 text-[15px] font-medium text-muted">
            of {measure.target} {measure.label}
          </span>
        </p>
        {live && measure.source === "manual" ? (
          <div className="flex shrink-0 items-center gap-1.5">
            <form action={bumpMeasure.bind(null, macro.id, -1)}>
              <button
                type="submit"
                aria-label={`One fewer ${measure.label}`}
                disabled={measure.value === 0}
                className="pressable grid h-11 w-11 place-items-center rounded-full bg-surface-sunk text-lg font-semibold text-muted disabled:opacity-40"
              >
                −
              </button>
            </form>
            <form action={bumpMeasure.bind(null, macro.id, 1)}>
              <button
                type="submit"
                aria-label={`One more ${measure.label}`}
                className="pressable grid h-11 min-w-16 place-items-center rounded-full bg-accent px-4 font-display text-base font-bold text-accent-fg"
              >
                +1
              </button>
            </form>
          </div>
        ) : null}
      </div>
      <div className="mt-3.5 h-2.5 overflow-hidden rounded-full bg-surface-sunk">
        <span
          className="block h-full rounded-full bg-good transition-[width] duration-700"
          style={{ width: `${measure.fraction * 100}%` }}
        />
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-3">
        <p className="text-[13px] text-muted text-pretty">
          {measure.value >= measure.target
            ? "Target reached."
            : measure.source === "habits"
              ? "Counts each day one of its habits is done."
              : `${measure.target - measure.value} to go.`}
        </p>
        {live ? (
          <Sheet
            title="The number"
            triggerClassName="pressable -my-2 min-h-11 shrink-0 px-1 text-[13px] font-semibold text-accent"
            trigger="Change"
          >
            {form}
          </Sheet>
        ) : null}
      </div>
    </section>
  );
}

/**
 * A goal that has gone quiet asks for a decision — and asks in one line,
 * not a card that pushes the goal's own steps off the screen.
 */
function QuietPrompt({ macro }: { macro: GoalNode }) {
  return (
    <section className="mt-3 rounded-3xl bg-surface-sunk px-4 py-3" aria-label="Quiet goal">
      <p className="text-[15px] leading-snug text-pretty">
        <strong className="font-semibold">Quiet for {macro.stalledDays} days.</strong>{" "}
        <span className="text-muted">A decision waiting, not a failure.</span>
      </p>
      <div className="mt-2.5 flex gap-2">
        <form action={recommitGoal.bind(null, macro.id)} className="flex-1">
          <button
            type="submit"
            className="pressable min-h-11 w-full rounded-full bg-surface text-sm font-semibold shadow-card"
          >
            Still on
          </button>
        </form>
        <form action={shelveGoal.bind(null, macro.id)} className="flex-1">
          <button
            type="submit"
            className="pressable min-h-11 w-full rounded-full bg-surface text-sm font-semibold shadow-card"
          >
            Set aside
          </button>
        </form>
        {/* The third answer, and often the right one: the goal is fine, it
            is just too big. Halve it or give it twice the time. */}
        <Sheet
          title="Make it smaller"
          triggerClassName="pressable min-h-11 flex-1 rounded-full bg-surface text-sm font-semibold shadow-card"
          trigger="Smaller"
        >
          <p className="mb-4 text-[15px] text-muted text-pretty">
            A goal cut in half and finished beats a goal left whole and abandoned. Rewrite it at
            half the size, or give it twice the time.
          </p>
          <form action={updateGoal} className="space-y-3 pb-2">
            <input type="hidden" name="id" value={macro.id} />
            <input type="hidden" name="category_id" value={macro.category_id ?? ""} />
            <input type="hidden" name="detail" value={macro.detail ?? ""} />
            <Field name="title" label="The smaller version" defaultValue={macro.title} required />
            <DateField name="target_on" label="New target" defaultValue={macro.target_on ?? ""} />
            <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
              Save the smaller goal
            </button>
          </form>
        </Sheet>
      </div>
    </section>
  );
}

function Settings({
  macro,
  categories,
  others,
  live,
}: {
  macro: GoalNode;
  categories: Awaited<ReturnType<typeof getCategories>>;
  others: { id: string; title: string }[];
  live: boolean;
}) {
  return (
    <div className="space-y-7 pb-2">
      <form action={updateGoal} className="space-y-3">
        <input type="hidden" name="id" value={macro.id} />
        <Field name="title" label="Goal" defaultValue={macro.title} required />
        <Field name="detail" label="Note" defaultValue={macro.detail ?? ""} />
        <CategorySelect categories={categories} defaultValue={macro.category_id ?? ""} />
        <DateField name="target_on" label="Target" defaultValue={macro.target_on ?? ""} />
        <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
          Save
        </button>
      </form>

      <Group title="Picture">
        <VisionPhotoButton goalId={macro.id} hasImage={Boolean(macro.imageUrl)} />
        {macro.imageUrl ? (
          <form action={removeGoalImage.bind(null, macro.id)} className="mt-2">
            <button type="submit" className={QUIET_BUTTON}>
              Remove picture
            </button>
          </form>
        ) : null}
      </Group>

      {live ? (
        <Group title="The big one">
          <form action={setKeystone.bind(null, macro.id, !macro.keystone)}>
            <button
              type="submit"
              data-sheet-close
              className={`${QUIET_BUTTON} ${macro.keystone ? "!bg-gold/15 !text-gold" : ""}`}
            >
              {macro.keystone
                ? "This is the big one — tap to unmark"
                : "Make this the year's big one"}
            </button>
          </form>
          <p className="mt-2 px-1 text-[13px] text-muted text-pretty">
            One goal that would define the year if it happened. It leads the board and Today. Only
            one at a time.
          </p>
        </Group>
      ) : null}

      {/* Rarely needed, so it waits behind a tap rather than taking a
          place in every goal's settings. Open when it is already in use. */}
      <details open={Boolean(macro.blocked_by)}>
        <summary className="eyebrow flex min-h-11 cursor-pointer list-none items-center px-1">
          Does something have to happen first?
        </summary>
        <BlockedBySelect goal={macro} options={others} />
      </details>

      {live ? (
        <Group title="Let it go">
          <form action={shelveGoal.bind(null, macro.id)}>
            <button type="submit" data-sheet-close className={QUIET_BUTTON}>
              Set aside — off the board, kept for later
            </button>
          </form>
          <details className="mt-2">
            <summary
              className={`${QUIET_BUTTON} flex cursor-pointer list-none items-center justify-center !text-danger`}
            >
              Let this goal go
            </summary>
            <form action={dropGoal.bind(null, macro.id)} className="mt-3 space-y-3">
              <label className="block">
                <span className="mb-1.5 block px-1 text-[13px] font-medium text-muted">
                  Why are you letting it go?
                </span>
                <select
                  name="dropped_reason"
                  className="min-h-12 w-full rounded-2xl bg-surface-sunk px-4 outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="No longer aligns with my values or bigger vision">
                    No longer aligns with my values
                  </option>
                  <option value="Drains energy without a meaningful return">
                    Drains energy without meaningful return
                  </option>
                  <option value="Feels forced instead of inspiring">
                    Feels forced instead of inspiring
                  </option>
                  <option value="Already accomplished what it was really for">
                    Already got what it was really for
                  </option>
                </select>
              </label>
              <TextArea
                name="dropped_note"
                label="What would you tell yourself next time? (optional)"
                placeholder="Took it on because someone else was doing it."
              />
              <button
                type="submit"
                data-sheet-close
                className="pressable min-h-13 w-full rounded-2xl bg-danger text-base font-semibold text-white"
              >
                Let it go
              </button>
            </form>
          </details>
        </Group>
      ) : null}

      <form action={deleteGoalAndLeave.bind(null, macro.id)} className="text-center">
        <ConfirmButton className="pressable min-h-11 px-3 text-sm text-muted underline decoration-muted/40">
          Delete permanently, steps included
        </ConfirmButton>
      </form>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 px-1 text-[13px] font-medium text-muted">{title}</h3>
      {children}
    </div>
  );
}
