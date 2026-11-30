"use client";

import { useState, useTransition } from "react";

import { saveJournalEntry } from "@/lib/actions";
import { NORTH_STAR_KEY } from "@/lib/workbook";

/**
 * The identity statement everything on the board is supposed to serve. It sits
 * above the goals because it outranks them — and it saves on blur, so editing
 * it never depends on remembering to press anything.
 */
export function NorthStar({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();

  function commit() {
    setEditing(false);
    if (value.trim() === initial.trim()) return;
    startTransition(async () => {
      await saveJournalEntry(NORTH_STAR_KEY, value);
    });
  }

  return (
    <section aria-label="North star" className="card relative overflow-hidden px-5 py-5">
      {/* A soft ember bloom behind the type, so the card reads as lit. */}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-12 -top-20 h-48 w-48 rounded-full bg-accent/25 blur-3xl"
      />

      <p className="eyebrow relative flex items-center gap-1.5 !text-accent">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
          <path d="M12 2c.5 4.500 2.900 7 7.500 8-4.600 1-7 3.500-7.500 8-.500-4.500-2.900-7-7.500-8 4.600-1 7-3.500 7.500-8z" />
        </svg>
        North star
        {pending ? (
          <span className="font-normal normal-case tracking-normal text-muted">· saving</span>
        ) : null}
      </p>

      {editing ? (
        <textarea
          autoFocus
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onBlur={commit}
          rows={3}
          enterKeyHint="done"
          className="relative mt-2.5 w-full resize-none rounded-2xl bg-surface-sunk px-3.5 py-2.5 font-display text-xl font-semibold leading-snug outline-none focus:ring-2 focus:ring-accent"
        />
      ) : (
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label="Edit your north star"
          className={`relative mt-2 block w-full text-left font-display text-[1.6rem] font-semibold leading-[1.15] tracking-tight text-balance ${
            value ? "" : "text-muted"
          }`}
        >
          {value || "Who are you becoming? Tap to write it."}
        </button>
      )}
    </section>
  );
}
