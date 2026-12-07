import { DateField, Field, INPUT_CLASS, LABEL_CLASS, PRIMARY_BUTTON } from "@/components/fields";
import { CuePicker } from "@/components/cue-picker";
import { addHabit, updateGoal, updateHabit } from "@/lib/actions";
import type { CategoryRow, GoalRow, HabitRow } from "@/lib/database.types";
import { DAY_NAMES, SLOT_LABEL } from "@/lib/habits";

function AreaSelect({
  categories,
  defaultValue,
}: {
  categories: CategoryRow[];
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className={LABEL_CLASS}>Life area</span>
      <select name="category_id" defaultValue={defaultValue ?? ""} className={INPUT_CLASS}>
        <option value="">None</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </select>
    </label>
  );
}

const RHYTHM_CHIP =
  "pressable grid min-h-12 flex-1 cursor-pointer place-items-center rounded-2xl bg-surface-sunk px-1 text-center text-sm font-semibold text-muted has-checked:bg-accent has-checked:text-accent-fg";

/**
 * How often. Three answers, because there are three kinds of habit: one that
 * happens daily, one that belongs to particular days, and — the common one
 * that most trackers cannot say — a workout: three a week, whichever days
 * they turn out to be.
 *
 * Plain radios and CSS, no script: the two detail rows show for the answer
 * that needs them.
 */
export function FrequencyField({ habit }: { habit?: HabitRow }) {
  const weekly = habit?.weekly_target ?? null;
  const setDays = weekly === null && habit?.repeat_kind === "weekdays" && habit.weekdays.length > 0;
  const rhythm = weekly !== null ? "week" : setDays ? "days" : "daily";
  const chosen = new Set(setDays ? habit!.weekdays : [1, 3, 5]);
  // Monday first, the way the week strip reads.
  const order = [1, 2, 3, 4, 5, 6, 0];

  return (
    <fieldset className="group">
      <legend className={LABEL_CLASS}>How often</legend>
      <div className="flex gap-1.5">
        {(
          [
            ["daily", "Every day"],
            ["week", "Times a week"],
            ["days", "Set days"],
          ] as const
        ).map(([value, label]) => (
          <label key={value} className={RHYTHM_CHIP}>
            <input
              type="radio"
              name="rhythm"
              value={value}
              defaultChecked={rhythm === value}
              className={`rhythm-${value} sr-only`}
            />
            {label}
          </label>
        ))}
      </div>

      <div className="mt-1.5 hidden gap-1.5 group-has-[.rhythm-week:checked]:flex">
        {[1, 2, 3, 4, 5, 6].map((count) => (
          <label key={count} className={RHYTHM_CHIP}>
            <input
              type="radio"
              name="weekly_target"
              value={count}
              defaultChecked={(weekly ?? 3) === count}
              className="sr-only"
              aria-label={`${count} a week`}
            />
            {count}×
          </label>
        ))}
      </div>

      <div className="mt-1.5 hidden gap-1.5 group-has-[.rhythm-days:checked]:flex">
        {order.map((day) => (
          <label key={day} className={RHYTHM_CHIP}>
            <input
              type="checkbox"
              name="weekdays"
              value={day}
              defaultChecked={chosen.has(day)}
              className="sr-only"
              aria-label={DAY_NAMES[day]}
            />
            {DAY_NAMES[day].slice(0, 1)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function HabitForm({
  categories,
  goals,
  habit,
}: {
  categories: CategoryRow[];
  /** Macro goals a habit can be pointed at. */
  goals: { id: string; title: string }[];
  habit?: HabitRow;
}) {
  const action = habit ? updateHabit.bind(null, habit.id) : addHabit;

  return (
    <form action={action} className="space-y-3">
      <Field
        name="name"
        label="Habit"
        required
        defaultValue={habit?.name}
        placeholder="Strength workout"
      />
      {/* Asked second, straight after the name: it is the part that does
          the work. */}
      <CuePicker defaultValue={habit?.cue} />

      <FrequencyField habit={habit} />

      <label className="block">
        <span className={LABEL_CLASS}>Toward</span>
        <select name="goal_id" defaultValue={habit?.goal_id ?? ""} className={INPUT_CLASS}>
          <option value="">No goal yet</option>
          {goals.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.title}
            </option>
          ))}
        </select>
      </label>

      {/* A habit is a name, a moment, how often, and what it is for. The
          rest is rarely touched, so it waits behind a tap. */}
      <details className="group">
        <summary className="eyebrow flex min-h-11 cursor-pointer list-none items-center gap-1 px-1">
          More options
          <svg
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </summary>
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className={LABEL_CLASS}>Times a day</span>
              <input
                name="target_per_day"
                inputMode="numeric"
                defaultValue={String(habit?.target_per_day ?? 1)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="block">
              <span className={LABEL_CLASS}>Time of day</span>
              <select name="slot" defaultValue={habit?.slot ?? "anytime"} className={INPUT_CLASS}>
                {(Object.keys(SLOT_LABEL) as (keyof typeof SLOT_LABEL)[]).map((slot) => (
                  <option key={slot} value={slot}>
                    {SLOT_LABEL[slot]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <AreaSelect categories={categories} defaultValue={habit?.category_id ?? ""} />
          {habit ? (
            <DateField
              name="ends_on"
              label="Stop tracking on (optional)"
              defaultValue={habit.ends_on ?? ""}
            />
          ) : null}
        </div>
      </details>

      <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
        {habit ? "Save" : "Add habit"}
      </button>
    </form>
  );
}

/** Editing a floor item: what it is, when, and its bad-day version. */
export function FloorForm({ goal, categories }: { goal: GoalRow; categories: CategoryRow[] }) {
  return (
    <form action={updateGoal} className="space-y-3">
      <input type="hidden" name="id" value={goal.id} />
      <Field name="title" label="Floor item" defaultValue={goal.title} required />
      <CuePicker defaultValue={goal.cue} required />
      <Field
        name="floor"
        label="Bad-day version"
        defaultValue={goal.floor ?? ""}
        placeholder="Two minutes of it"
      />
      <Field
        name="ceiling"
        label="Good-day version"
        defaultValue={goal.ceiling ?? ""}
        placeholder="The full session"
      />
      <AreaSelect categories={categories} defaultValue={goal.category_id ?? ""} />
      <input type="hidden" name="detail" value={goal.detail ?? ""} />
      <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
        Save
      </button>
    </form>
  );
}
