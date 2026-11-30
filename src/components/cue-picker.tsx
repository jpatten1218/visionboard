"use client";

import { useEffect, useRef, useState } from "react";

import { INPUT_CLASS, LABEL_CLASS } from "@/components/fields";

/**
 * Moments that already happen every day. A habit tied to one of them needs
 * far less remembering than one tied to a time or an intention.
 */
const ANCHORS = [
  "After I wake up",
  "After coffee",
  "After drop-off",
  "At lunch",
  "When I get home",
  "After dinner",
  "Before bed",
];

/**
 * When it happens. This is the part of a daily item that does the work, and
 * the part most people leave blank when it is an empty box — so it is asked
 * as a pick, with the box still there for a moment of your own.
 */
export function CuePicker({
  defaultValue,
  required = false,
}: {
  defaultValue?: string | null;
  /** The floor has to be tied to a moment; a habit may be. */
  required?: boolean;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  const field = useRef<HTMLInputElement>(null);

  // A form is reset once it has been saved, but a controlled value is not —
  // so a "when" picked for one item would ride along into the next. Follow
  // the form's own reset.
  useEffect(() => {
    const form = field.current?.form;
    if (!form) return;
    const reset = () => setValue(defaultValue ?? "");
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [defaultValue]);

  return (
    <div>
      <span className={LABEL_CLASS}>When? Tie it to something that already happens</span>
      <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 pb-0.5">
        {ANCHORS.map((anchor) => (
          <button
            key={anchor}
            type="button"
            aria-pressed={value === anchor}
            onClick={() => setValue(value === anchor ? "" : anchor)}
            className={`pressable min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold ${
              value === anchor ? "bg-accent text-accent-fg" : "bg-surface-sunk text-foreground"
            }`}
          >
            {anchor}
          </button>
        ))}
      </div>
      <input
        ref={field}
        name="cue"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        required={required}
        placeholder="Or your own: After I park at work"
        aria-label="When"
        className={`${INPUT_CLASS} mt-1.5`}
      />
    </div>
  );
}
