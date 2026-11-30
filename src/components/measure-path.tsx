"use client";

import { useTransition } from "react";

import { celebrate } from "@/components/celebration";
import { bumpMeasure } from "@/lib/actions";
import { haptic } from "@/lib/haptics";
import { stageCrossed, stagesOf, type Measure } from "@/lib/measure";

/**
 * The way to a goal's number, drawn as a path: the line fills as the count
 * rises, with a mark at each quarter. The marks behind you are filled; the
 * next one is the place to get to.
 */
export function MeasurePath({ measure }: { measure: Measure }) {
  const stages = stagesOf(measure);
  const next = stages.find((stage) => !stage.reached);

  return (
    <div>
      <div className="relative mx-2 mt-5 h-2.5 rounded-full bg-surface-sunk">
        <span
          className="absolute inset-y-0 left-0 rounded-full bg-good transition-[width] duration-700"
          style={{ width: `${measure.fraction * 100}%` }}
        />
        {stages.map((stage) => (
          <span
            key={stage.at}
            aria-hidden
            className={`absolute top-1/2 grid h-5 w-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full ring-[3px] ring-surface ${
              stage.reached ? "bg-good text-(--background)" : "bg-surface-sunk"
            } ${stage === next ? "outline outline-2 outline-good/60" : ""}`}
            style={{ left: `${Math.min(100, (stage.at / measure.target) * 100)}%` }}
          >
            {stage.reached ? (
              <svg
                viewBox="0 0 24 24"
                className="h-3 w-3"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12.5l4.500 4.500L19 7.500" />
              </svg>
            ) : null}
          </span>
        ))}
      </div>
      <p className="mt-3.5 text-[13px] text-muted text-pretty">
        {next
          ? `Next: ${next.label.toLowerCase()} at ${next.at} — ${next.at - measure.value} to go.`
          : "Target reached."}
      </p>
    </div>
  );
}

/** The plus-one: counts, and says so when it lands on a stage. */
export function MeasureBump({ goalId, measure }: { goalId: string; measure: Measure }) {
  const [pending, startTransition] = useTransition();

  function bump(by: 1 | -1) {
    haptic();
    const stage = stageCrossed(measure.value, measure.value + by, measure.target);
    if (stage) {
      celebrate({
        size: stage.label === "Done" ? "finish" : "burst",
        title: stage.label === "Done" ? `${measure.target} ${measure.label}` : stage.label,
        detail:
          stage.label === "Done"
            ? "The number is reached."
            : `${measure.value + by} of ${measure.target} ${measure.label}.`,
      });
    }
    startTransition(() => bumpMeasure(goalId, by));
  }

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        onClick={() => bump(-1)}
        aria-label={`One fewer ${measure.label}`}
        disabled={pending || measure.value === 0}
        className="pressable grid h-11 w-11 place-items-center rounded-full bg-surface-sunk text-lg font-semibold text-muted disabled:opacity-40"
      >
        −
      </button>
      <button
        type="button"
        onClick={() => bump(1)}
        aria-label={`One more ${measure.label}`}
        disabled={pending}
        className="pressable grid h-11 min-w-16 place-items-center rounded-full bg-accent px-4 font-display text-base font-bold text-accent-fg disabled:opacity-70"
      >
        +1
      </button>
    </div>
  );
}
