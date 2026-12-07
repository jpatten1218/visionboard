"use client";

import { useTransition } from "react";

import { celebrate } from "@/components/celebration";
import { completeGoal } from "@/lib/actions";

/**
 * Finishing a whole goal is the largest thing that happens in this app, and
 * the only one that takes over the screen.
 */
export function FinishGoalButton({
  id,
  title,
  ready,
}: {
  id: string;
  title: string;
  /** Every step is ticked, so this is the obvious next tap. */
  ready: boolean;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await completeGoal(id);
          celebrate({
            size: "finish",
            title,
            detail: "It is on the wall under Wins now. Add the photo while you still have it.",
          });
        })
      }
      className={`pressable min-h-14 w-full rounded-2xl text-base font-semibold disabled:opacity-60 ${
        ready
          ? "bg-good text-(--background)"
          : // Still a live button with steps open — outlined in the colour it
            // will fill with, rather than greyed like something switched off.
            "bg-surface text-good shadow-card ring-1 ring-good/50"
      }`}
    >
      {pending
        ? "Finishing…"
        : ready
          ? "Every step done — finish the goal"
          : "Mark the whole goal finished"}
    </button>
  );
}
