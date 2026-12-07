"use client";

import { useRef, useState, useTransition } from "react";

import { INPUT_CLASS } from "@/components/fields";
import { addMoment } from "@/lib/actions";

/**
 * The capture, and there is nothing else to it: a sentence and a button.
 * No title, no area, no tags. Sorting the good into boxes is work, and
 * anything that turns noticing into work is what ends the streak. It clears
 * itself and keeps the keyboard up, so three in a row are three sentences
 * rather than three round trips.
 */
export function MomentCapture({
  on,
}: {
  /** The day being written to — today, or an earlier one being filled in. */
  on: string;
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
    <form onSubmit={submit}>
      <input type="hidden" name="happened_on" value={on} />
      <div className="flex gap-2">
        <input
          ref={field}
          name="note"
          required
          autoComplete="off"
          enterKeyHint="done"
          // Short enough to read in full in the narrow field a one-row
          // capture leaves; which day it lands on is already on the screen.
          placeholder="What went right?"
          className={`${INPUT_CLASS} min-w-0 flex-1`}
          aria-label="A good thing that happened"
        />
        <button
          type="submit"
          disabled={pending}
          className="pressable min-h-12 shrink-0 rounded-2xl bg-accent px-5 text-sm font-semibold text-accent-fg disabled:opacity-60"
        >
          {pending ? "…" : "Add"}
        </button>
      </div>
      {failed ? (
        <p className="mt-2 px-1 text-xs text-danger">That didn&apos;t save. Try again.</p>
      ) : null}
    </form>
  );
}
