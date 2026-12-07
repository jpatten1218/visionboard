"use client";

import { useRef, useState, useTransition } from "react";

import { INPUT_CLASS } from "@/components/fields";
import { addMoment } from "@/lib/actions";
import type { CategoryRow } from "@/lib/database.types";

/**
 * The capture. Everything about it bends towards being fast: one line, no
 * title, no required area, and it clears itself and keeps the keyboard up so
 * three moments in a row are three sentences rather than three round trips.
 * A daily practice dies on friction long before it dies on motivation.
 */
export function MomentCapture({
  areas,
  on,
  isToday,
}: {
  areas: CategoryRow[];
  /** The day being written to — today, or an earlier one being filled in. */
  on: string;
  isToday: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const data = new FormData(element);

    startTransition(async () => {
      try {
        await addMoment(data);
        element.reset();
        setFailed(false);
        // Straight back to the field: the second one is usually right behind
        // the first, and on a phone a lost keyboard is a lost thought.
        field.current?.focus();
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <input type="hidden" name="happened_on" value={on} />
      <input
        ref={field}
        name="note"
        required
        autoComplete="off"
        enterKeyHint="done"
        placeholder={isToday ? "Something good that happened" : "Something good that day"}
        className={INPUT_CLASS}
        aria-label="A good thing that happened"
      />
      <div className="flex gap-2">
        <select
          name="category_id"
          defaultValue=""
          aria-label="Where it came from"
          className={`${INPUT_CLASS} min-w-0 flex-1 text-sm`}
        >
          <option value="">Where from?</option>
          {areas.map((area) => (
            <option key={area.id} value={area.id}>
              {area.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={pending}
          className="pressable min-h-12 shrink-0 rounded-2xl bg-accent px-6 text-sm font-semibold text-accent-fg disabled:opacity-60"
        >
          {pending ? "…" : "Add"}
        </button>
      </div>
      {failed ? (
        <p className="px-1 text-xs text-danger">That didn&apos;t save. Try again.</p>
      ) : null}
    </form>
  );
}
