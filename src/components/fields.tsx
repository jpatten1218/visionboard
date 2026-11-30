import type { CategoryRow } from "@/lib/database.types";

/** 48pt tall; the 16px font size set globally is what stops iOS zooming on focus. */
export const INPUT_CLASS =
  "min-h-12 w-full rounded-2xl bg-surface-sunk px-4 outline-none placeholder:text-muted/70 focus:ring-2 focus:ring-accent";

export const LABEL_CLASS = "mb-1.5 block px-1 text-[13px] font-medium text-muted";

export const PRIMARY_BUTTON =
  "pressable min-h-13 w-full rounded-2xl bg-accent text-base font-semibold text-accent-fg disabled:opacity-60";

export const QUIET_BUTTON =
  "pressable min-h-12 w-full rounded-2xl bg-surface-sunk text-[15px] font-medium text-foreground";

export function Field({
  name,
  label,
  defaultValue,
  required,
  placeholder,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className={LABEL_CLASS}>{label}</span>
      <input
        name={name}
        defaultValue={defaultValue}
        required={required}
        placeholder={placeholder}
        autoComplete="off"
        className={INPUT_CLASS}
      />
    </label>
  );
}

export function TextArea({
  name,
  label,
  defaultValue,
  placeholder,
  rows = 2,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <label className="block">
      <span className={LABEL_CLASS}>{label}</span>
      <textarea
        name={name}
        rows={rows}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className={`${INPUT_CLASS} resize-none py-3 leading-snug`}
      />
    </label>
  );
}

export function DateField({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className={LABEL_CLASS}>{label}</span>
      <input type="date" name={name} defaultValue={defaultValue} className={INPUT_CLASS} />
    </label>
  );
}

export function CategorySelect({
  categories,
  defaultValue,
}: {
  categories: CategoryRow[];
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className={LABEL_CLASS}>Life area</span>
      <select name="category_id" defaultValue={defaultValue} className={INPUT_CLASS}>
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
 * Floor and ceiling. The floor is the version you do on the day you have
 * nothing; the ceiling is the version for a good one.
 */
export function FloorCeilingFields({
  floor,
  ceiling,
}: {
  floor?: string | null;
  ceiling?: string | null;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Field
        name="floor"
        label="Floor (bad day)"
        defaultValue={floor ?? ""}
        placeholder="Walk 2 minutes"
      />
      <Field
        name="ceiling"
        label="Ceiling (good day)"
        defaultValue={ceiling ?? ""}
        placeholder="Train 90 minutes"
      />
    </div>
  );
}
