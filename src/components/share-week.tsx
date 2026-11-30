"use client";

import { useState } from "react";

import { PRIMARY_BUTTON, QUIET_BUTTON } from "@/components/fields";

/**
 * Sends the week to someone. It reports what was done rather than what is
 * intended: telling another person how the week went helps; announcing a
 * goal mostly doesn't.
 *
 * With a named person and their number, it opens a message already written
 * and already addressed — one tap, then send. Without a number it uses the
 * system share sheet, and the clipboard where there is none.
 */
export function ShareWeek({
  text,
  name,
  phone,
}: {
  text: string;
  /** The person the week goes to, once one has been named. */
  name?: string;
  phone?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const label = name ? `Send the week to ${name}` : "Send the week to someone";
  // Named and addressed is the main thing to do on a closed week.
  const style = name ? PRIMARY_BUTTON : QUIET_BUTTON;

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

  if (phone) {
    return (
      // "?&body=" is the form both iOS and Android read.
      <a
        href={`sms:${phone}?&body=${encodeURIComponent(text)}`}
        className={`${style} mt-2.5 grid place-items-center`}
      >
        {label}
      </a>
    );
  }

  return (
    <button type="button" onClick={share} className={`${style} mt-2.5`}>
      {state === "copied"
        ? `Copied — paste it to ${name ?? "someone"}`
        : state === "failed"
          ? "Couldn't share that"
          : label}
    </button>
  );
}
