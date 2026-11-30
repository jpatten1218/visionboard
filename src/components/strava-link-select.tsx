"use client";

import { useState, useTransition } from "react";

import { setStravaLink } from "@/lib/actions";

type Option = { value: string; label: string };

/**
 * Saves the moment you choose. An uncontrolled select behind a Save button is
 * the bug this codebase has already fixed three times: any re-render between
 * choosing and pressing Save resets it, and the save then writes the old
 * value with no error to show for it.
 */
export function StravaLinkSelect({
  sportType,
  label,
  value: initial,
  goals,
  habits,
}: {
  sportType: string;
  label: string;
  value: string;
  goals: Option[];
  habits: Option[];
}) {
  const [value, setValue] = useState(initial);
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  function change(next: string) {
    setValue(next);
    setSaved(false);
    startTransition(async () => {
      const data = new FormData();
      data.set("target", next);
      await setStravaLink(sportType, data);
      setSaved(true);
    });
  }

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-[11px] uppercase tracking-wide text-muted">{label}</span>
        <span className="shrink-0 text-[10px] text-muted">
          {pending ? "Saving…" : saved ? "Saved" : ""}
        </span>
      </div>
      <span className="block">
        <select
          value={value}
          onChange={(event) => change(event.target.value)}
          aria-label={`What ${label} ticks`}
          className="min-h-12 w-full rounded-2xl bg-surface-sunk px-4 outline-none placeholder:text-muted/70 focus:ring-2 focus:ring-accent"
        >
          <option value="">Nothing</option>
          {goals.length > 0 ? (
            <optgroup label="Non-negotiables">
              {goals.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          ) : null}
          {habits.length > 0 ? (
            <optgroup label="Habits">
              {habits.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          ) : null}
        </select>
      </span>
    </div>
  );
}
