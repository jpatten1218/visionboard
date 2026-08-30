import { CategorySelect, DateField, Field, FloorCeilingFields } from "@/components/goal-card";
import { createGoal } from "@/lib/actions";
import type { CategoryRow, GoalTier } from "@/lib/database.types";
import { TIERS } from "@/lib/workbook";

export function AddGoalForm({
  tier,
  parentId,
  label,
  categories,
  withFloorCeiling,
}: {
  tier: GoalTier;
  parentId?: string;
  label: string;
  /** Supplied for macro goals, the tier that carries a category and a target. */
  categories?: CategoryRow[];
  withFloorCeiling?: boolean;
}) {
  const meta = TIERS[tier];
  const isMacro = tier === "macro";
  const isAtomic = tier === "atomic";
  // Habits carry a category too, so logged days can be grouped on Evidence.
  const showsCategory = isMacro || isAtomic;
  // Every tier that ends can carry a target. Atomic habits recur, so they
  // have a streak instead of a date.
  const showsDate = tier === "macro" || tier === "micro" || tier === "mini";

  return (
    <details className="rounded-2xl border border-dashed border-border">
      <summary className="flex min-h-11 cursor-pointer list-none items-center px-4 text-sm text-muted marker:hidden">
        + {label}
      </summary>
      <form action={createGoal} className="space-y-2 border-t border-border px-4 py-3">
        <input type="hidden" name="tier" value={tier} />
        {parentId ? <input type="hidden" name="parent_id" value={parentId} /> : null}
        <Field
          name="title"
          label={meta.label}
          required
          placeholder={meta.examples[0] ?? "Write it in marker"}
        />
        <Field name="detail" label="Detail" />
        {isMacro ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <CategorySelect categories={categories ?? []} />
              <DateField name="target_on" label="Target" />
            </div>
            <p className="text-xs text-muted text-pretty">
              A target is optional. The workbook argues against fixed deadlines on a macro goal —
              you&apos;ve never done it before, so the date is a direction, not a debt.
            </p>
          </>
        ) : (
          <>
            {showsCategory ? <CategorySelect categories={categories ?? []} /> : null}
            {showsDate ? (
              <>
                <DateField name="target_on" label="Target" />
                <p className="text-xs text-muted text-pretty">
                  Leave it blank and this inherits the date of the goal above it.
                </p>
              </>
            ) : null}
          </>
        )}
        {isAtomic ? <RecurrenceChoice /> : null}
        {withFloorCeiling ? <FloorCeilingFields /> : null}
        <p className="text-xs text-muted text-pretty">{meta.blurb}</p>
        <button
          type="submit"
          className="min-h-11 w-full rounded-xl bg-accent text-sm font-medium text-accent-fg"
        >
          Add
        </button>
      </form>
    </details>
  );
}

/**
 * Not everything written down as atomic is a vow. A kettlebell workout you did
 * once deserves to be logged and counted, but it should not be on tomorrow's
 * floor asking to be done again. Radios rather than a checkbox, so both
 * outcomes are named on screen instead of one hiding as the unticked default.
 */
function RecurrenceChoice() {
  return (
    <fieldset>
      <legend className="mb-1 text-[11px] uppercase tracking-wide text-muted">How often</legend>
      <div className="grid grid-cols-2 gap-2">
        <Choice value="daily" label="Every day" defaultChecked />
        <Choice value="one_off" label="Just today" />
      </div>
      <p className="mt-1.5 text-xs text-muted text-pretty">
        Every day is a non-negotiable — it comes back every morning. Just today logs something you
        already did: it stacks on Evidence and is gone from the floor tomorrow.
      </p>
    </fieldset>
  );
}

function Choice({
  value,
  label,
  defaultChecked,
}: {
  value: string;
  label: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-border text-center text-sm text-muted has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:font-medium has-[:checked]:text-accent-fg has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent">
      <input
        type="radio"
        name="recurrence"
        value={value}
        defaultChecked={defaultChecked}
        className="sr-only"
      />
      {label}
    </label>
  );
}
