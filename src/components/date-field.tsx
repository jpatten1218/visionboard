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

/**
 * The dates people actually mean, one tap each. The native picker is still
 * there for anything else; these are computed at the moment of the tap, on
 * the device, so "this week" is the week you are in.
 */
const CHOICES: { label: string; pick: (today: string) => string }[] = [
  { label: "This week", pick: (today) => weekEndOf(today) },
  { label: "Next week", pick: (today) => weekEndOf(daysFrom(today, 7)) },
  { label: "This month", pick: (today) => monthEndOf(today) },
  // A quarter is the horizon the 12-week planners use: far enough to matter,
  // near enough to feel.
  { label: "12 weeks", pick: (today) => daysFrom(today, 84) },
];

/** A date input with quick picks. Uncontrolled, so it works in any form. */
export function DateField({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue?: string;
}) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <div>
      <label className="block">
        <span className={LABEL_CLASS}>{label}</span>
        <input
          ref={input}
          type="date"
          name={name}
          defaultValue={defaultValue}
          className={INPUT_CLASS}
        />
      </label>
      <div className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1">
        {CHOICES.map((choice) => (
          <button
            key={choice.label}
            type="button"
            onClick={() => {
              if (input.current) input.current.value = choice.pick(localToday());
            }}
            className="pressable min-h-9 shrink-0 rounded-full bg-surface-sunk px-3.5 text-[13px] font-medium text-muted"
          >
            {choice.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            if (input.current) input.current.value = "";
          }}
          className="pressable min-h-9 shrink-0 rounded-full px-3 text-[13px] font-medium text-muted"
        >
          No date
        </button>
      </div>
    </div>
  );
}
