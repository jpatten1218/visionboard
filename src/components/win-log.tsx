"use client";

import { useRef, useState, useTransition } from "react";

import { addWin } from "@/lib/actions";
import type { CategoryRow } from "@/lib/database.types";

const INPUT_CLASS =
  "min-h-11 w-full rounded-xl border border-border bg-surface-sunk px-3 outline-none focus:border-accent";

/**
 * The capture. Everything about it is bent towards being fast: one line, no
 * title, no required category, and it clears itself and keeps focus so three
 * wins in a row are three sentences rather than three round trips. A daily
 * practice dies on friction long before it dies on motivation.
 */
export function AddWin({
  categories,
  on,
  isToday,
}: {
  categories: CategoryRow[];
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
        await addWin(data);
        element.reset();
        setFailed(false);
        // Straight back to the field: the second win is usually right behind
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
        name="text"
        required
        autoComplete="off"
        enterKeyHint="done"
        placeholder={isToday ? "Something good that happened" : "Something good that day"}
        className={INPUT_CLASS}
        aria-label="A win"
      />
      <div className="flex gap-2">
        <select
          name="category_id"
          defaultValue=""
          aria-label="Where it came from"
          className={`${INPUT_CLASS} flex-1 text-sm`}
        >
          <option value="">Where from? (optional)</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 shrink-0 rounded-xl bg-accent px-5 text-sm font-medium text-accent-fg disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add"}
        </button>
      </div>
      {failed ? <p className="text-xs text-tier-atomic">That didn&apos;t save. Try again.</p> : null}
    </form>
  );
}
