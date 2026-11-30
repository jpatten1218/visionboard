"use client";

import { useState } from "react";

import { INPUT_CLASS, LABEL_CLASS, PRIMARY_BUTTON } from "@/components/fields";
import { bringIntoFocus } from "@/lib/actions";

/** What most often stops a goal, each with a plan to start from. */
const OBSTACLES: { label: string; plan: string }[] = [
  { label: "No time", plan: "do ten minutes of it before anything else" },
  { label: "Too tired by evening", plan: "do the small version before dinner" },
  { label: "Travel", plan: "do the version that fits in a hotel room" },
  { label: "Not sure what's next", plan: "write the next step before I stop for the day" },
  { label: "Other things win", plan: "put it on Today before I open anything else" },
];

/**
 * The way into focus. A goal is weighed with three questions; it is let in
 * with three answers: what the first step is, why it matters, and what will
 * be done when the likeliest thing gets in the way. A goal with none of
 * those is a picture — and a picture in one of three places is what makes
 * the other two slower. Whatever the goal already has is not asked again.
 */
export function FocusGate({
  goalId,
  has,
  focus,
  full,
}: {
  goalId: string;
  has: { step: boolean; why: boolean; plan: boolean };
  /** What is in focus now, for choosing what makes room. */
  focus: { id: string; title: string; color: string }[];
  full: boolean;
}) {
  const [obstacle, setObstacle] = useState("");
  const [plan, setPlan] = useState("");

  return (
    <form action={bringIntoFocus} className="space-y-3">
      <input type="hidden" name="id" value={goalId} />
      {!has.step || !has.why || !has.plan ? (
        <p className="text-sm font-semibold">To bring it into focus</p>
      ) : null}

      {!has.step ? (
        <label className="block">
          <span className={LABEL_CLASS}>Its first step</span>
          <input
            name="first_step"
            required
            placeholder="Something that could be done this week"
            autoComplete="off"
            className={INPUT_CLASS}
          />
        </label>
      ) : null}

      {!has.why ? (
        <label className="block">
          <span className={LABEL_CLASS}>Why it matters to you</span>
          <textarea
            name="why"
            required
            rows={2}
            placeholder="One sentence, in your own words"
            className={`${INPUT_CLASS} resize-none py-3 leading-snug`}
          />
        </label>
      ) : null}

      {!has.plan ? (
        <div>
          <span className={LABEL_CLASS}>What is most likely to get in the way?</span>
          <div className="flex flex-wrap gap-2">
            {OBSTACLES.map((entry) => (
              <button
                key={entry.label}
                type="button"
                aria-pressed={obstacle === entry.label}
                onClick={() => {
                  setObstacle(entry.label);
                  // A plan already written is kept; a suggested one is swapped.
                  if (plan === "" || OBSTACLES.some((other) => other.plan === plan))
                    setPlan(entry.plan);
                }}
                className={`pressable min-h-11 rounded-full px-4 text-sm font-semibold ${
                  obstacle === entry.label
                    ? "bg-accent text-accent-fg"
                    : "bg-surface-sunk text-foreground"
                }`}
              >
                {entry.label}
              </button>
            ))}
          </div>
          <label className="mt-2 block">
            <span className="sr-only">Or say what it is</span>
            <input
              name="obstacle"
              required
              value={obstacle}
              onChange={(event) => setObstacle(event.target.value)}
              placeholder="Or say what it is"
              autoComplete="off"
              className={INPUT_CLASS}
            />
          </label>
          <label className="mt-3 block">
            <span className={LABEL_CLASS}>When that happens, I will…</span>
            <input
              name="obstacle_plan"
              required
              value={plan}
              onChange={(event) => setPlan(event.target.value)}
              placeholder="do the small version before dinner"
              autoComplete="off"
              className={INPUT_CLASS}
            />
          </label>
        </div>
      ) : null}

      {full ? (
        <fieldset>
          <legend className="mb-1.5 text-sm text-pretty">
            <strong className="font-semibold">Focus is full.</strong> One in, one out — which goal
            makes room?
          </legend>
          <div className="space-y-2">
            {focus.map((current) => (
              <label
                key={current.id}
                className="pressable flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl bg-surface-sunk px-4 text-sm font-medium has-checked:bg-accent has-checked:text-accent-fg"
              >
                <input
                  type="radio"
                  name="make_room"
                  value={current.id}
                  required
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: current.color }}
                />
                <span className="min-w-0 flex-1 truncate">Set aside {current.title}</span>
              </label>
            ))}
            {/* A tool that refuses outright is a tool you route around, so
                the override exists — last, and worded as what it is. */}
            <label className="pressable flex min-h-11 cursor-pointer items-center justify-center rounded-2xl px-4 text-sm text-muted underline decoration-muted/40 has-checked:bg-surface-sunk has-checked:text-foreground has-checked:no-underline">
              <input type="radio" name="make_room" value="none" required className="sr-only" />
              Add it anyway and carry {focus.length + 1}
            </label>
          </div>
        </fieldset>
      ) : null}

      <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
        Bring into focus
      </button>
    </form>
  );
}
