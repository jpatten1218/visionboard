"use client";

import { useState } from "react";

import { QUIET_BUTTON } from "@/components/fields";

/**
 * Sends the week to someone, if you want to. Optional on purpose, and about
 * what was done rather than what is intended: reporting progress to another
 * person helps; announcing a goal mostly doesn't.
 *
 * Uses the system share sheet where there is one, and the clipboard where
 * there is not.
 */
export function ShareWeek({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function share() {
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch (error) {
      // Dismissing the share sheet is not a failure.
      if ((error as Error).name !== "AbortError") setState("failed");
    }
  }

  return (
    <button type="button" onClick={share} className={`${QUIET_BUTTON} mt-2.5`}>
      {state === "copied"
        ? "Copied — paste it to someone"
        : state === "failed"
          ? "Couldn't share that"
          : "Send the week to someone"}
    </button>
  );
}
