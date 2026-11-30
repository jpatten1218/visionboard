"use client";

import { useRef } from "react";

import { INPUT_CLASS, LABEL_CLASS } from "@/components/fields";
import { monthEndOf, weekEndOf } from "@/lib/calendar";

/** Today's calendar date on this device, as YYYY-MM-DD. */
function localToday(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function daysFrom(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

type Choice = { label: string; pick: (today: string) => string };

/**
 * The dates people actually mean, one tap each. The native picker is still
 * there for anything else; these are computed at the moment of the tap, on
 * the device, so "this week" is the week you are in.
 */
const DUE_CHOICES: Choice[] = [
  { label: "This week", pick: (today) => weekEndOf(today) },
  { label: "Next week", pick: (today) => weekEndOf(daysFrom(today, 7)) },
  { label: "This month", pick: (today) => monthEndOf(today) },
  // A quarter is the horizon the 12-week planners use: far enough to matter,
  // near enough to feel.
  { label: "12 weeks", pick: (today) => daysFrom(today, 84) },
];

/** How long people actually pause for. Today counts as the first day. */
const PAUSE_CHOICES: Choice[] = [
  { label: "Tomorrow", pick: (today) => daysFrom(today, 1) },
  { label: "3 days", pick: (today) => daysFrom(today, 2) },
  { label: "A week", pick: (today) => daysFrom(today, 6) },
  { label: "Two weeks", pick: (today) => daysFrom(today, 13) },
];

/** A date input with quick picks. Uncontrolled, so it works in any form. */
export function DateField({
  name,
  label,
  defaultValue,
  required,
  picks = "due",
}: {
  name: string;
  label: string;
  defaultValue?: string;
  /** A date must be given, so "No date" is not offered. */
  required?: boolean;
  /** Which quick picks fit: a due date, or how long to pause. */
  picks?: "due" | "pause";
}) {
  const input = useRef<HTMLInputElement>(null);
  const set = (value: string) => {
    if (input.current) input.current.value = value;
  };
  const chip =
    "pressable min-h-9 shrink-0 rounded-full bg-surface-sunk px-3.5 text-[13px] font-medium text-muted";

  return (
    <div>
      <label className="block">
        <span className={LABEL_CLASS}>{label}</span>
        <input
          ref={input}
          type="date"
          name={name}
          defaultValue={defaultValue}
          required={required}
          className={INPUT_CLASS}
        />
      </label>
      <div className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1">
        {(picks === "pause" ? PAUSE_CHOICES : DUE_CHOICES).map((choice) => (
          <button
            key={choice.label}
            type="button"
            onClick={() => set(choice.pick(localToday()))}
            className={chip}
          >
            {choice.label}
          </button>
        ))}
        {required ? null : (
          <button type="button" onClick={() => set("")} className={`${chip} !bg-transparent`}>
            No date
          </button>
        )}
      </div>
    </div>
  );
}
