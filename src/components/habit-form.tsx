import { DateField, Field, INPUT_CLASS, LABEL_CLASS, PRIMARY_BUTTON } from "@/components/fields";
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

/**
 * The cue is asked for second, straight after the name, because it is the
 * part that does the work: a habit tied to a moment that already happens
 * needs far less remembering than one tied to an intention.
 */
function CueField({ defaultValue }: { defaultValue?: string | null }) {
  return (
    <Field
      name="cue"
      label="When? (the moment that triggers it)"
      defaultValue={defaultValue ?? ""}
      placeholder="After I pour coffee"
    />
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
  // Every day is shown as all seven lit, so the chips always say what is true.
  const everyDay = !habit || habit.repeat_kind === "daily" || habit.weekdays.length === 0;
  const chosen = new Set(everyDay ? [0, 1, 2, 3, 4, 5, 6] : habit!.weekdays);
  // Monday first, the way the week strip reads.
  const order = [1, 2, 3, 4, 5, 6, 0];

  return (
    <form action={action} className="space-y-3">
      <Field
        name="name"
        label="Habit"
        required
        defaultValue={habit?.name}
        placeholder="Strength workout"
      />
      <CueField defaultValue={habit?.cue} />

      <fieldset>
        <legend className={LABEL_CLASS}>Which days</legend>
        <div className="flex gap-1.5">
          {order.map((day) => (
            <label
              key={day}
              className="pressable grid min-h-12 flex-1 cursor-pointer place-items-center rounded-2xl bg-surface-sunk text-sm font-semibold text-muted has-checked:bg-accent has-checked:text-accent-fg"
            >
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
      <AreaSelect categories={categories} defaultValue={habit?.category_id ?? ""} />
      {habit ? (
        <DateField
          name="ends_on"
          label="Stop tracking on (optional)"
          defaultValue={habit.ends_on ?? ""}
        />
      ) : null}

      <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
        {habit ? "Save" : "Add habit"}
      </button>
    </form>
  );
}

/** Editing a non-negotiable: what it is, when, and its bad-day version. */
export function FloorForm({ goal, categories }: { goal: GoalRow; categories: CategoryRow[] }) {
  return (
    <form action={updateGoal} className="space-y-3">
      <input type="hidden" name="id" value={goal.id} />
      <Field name="title" label="Non-negotiable" defaultValue={goal.title} required />
      <CueField defaultValue={goal.cue} />
      <Field
        name="floor"
        label="Bad-day version (the floor)"
        defaultValue={goal.floor ?? ""}
        placeholder="Two minutes of it"
      />
      <Field
        name="ceiling"
        label="Good-day version (the ceiling)"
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
