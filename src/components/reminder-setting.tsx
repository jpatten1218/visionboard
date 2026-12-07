"use client";

import { useEffect, useState, useTransition } from "react";

import { removePushSubscription, savePushSubscription, sendTestReminder } from "@/lib/actions";

type State =
  | "checking"
  | "unconfigured"
  | "needs-install"
  | "unsupported"
  | "blocked"
  | "off"
  | "on";

function keyBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = window.atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let index = 0; index < raw.length; index++) bytes[index] = raw.charCodeAt(index);
  return bytes;
}

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent);

/**
 * One evening reminder, and only when it would help: it is sent if today has
 * not been counted yet, or a weekly review is waiting, and not otherwise.
 *
 * iOS delivers web notifications only to an app installed on the home screen,
 * and only asks permission in response to a tap — so each state says plainly
 * what is in the way, instead of showing a switch that does nothing.
 */
export function ReminderSetting({ publicKey }: { publicKey: string | null }) {
  const [state, setState] = useState<State>("checking");
  const [failed, setFailed] = useState<string | null>(null);
  const [tested, setTested] = useState<"sent" | "gone" | "failed" | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let next: State;
      if (!publicKey) next = "unconfigured";
      else if (isIOS() && !isStandalone()) next = "needs-install";
      else if (!("serviceWorker" in navigator) || !("PushManager" in window)) next = "unsupported";
      else if (Notification.permission === "denied") next = "blocked";
      else {
        const registration = await navigator.serviceWorker.getRegistration();
        const existing = await registration?.pushManager.getSubscription();
        next = existing ? "on" : "off";
        // Saved again on every visit. It costs one write, it repairs a save
        // that failed the first time, and it keeps the time zone current.
        if (existing) {
          const json = existing.toJSON();
          if (json.endpoint && json.keys?.p256dh && json.keys.auth) {
            void savePushSubscription(
              { endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } },
              Intl.DateTimeFormat().resolvedOptions().timeZone,
            ).catch(() => {});
          }
        }
      }
      if (!cancelled) setState(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [publicKey]);

  function turnOn() {
    startTransition(async () => {
      try {
        // Asked here, inside the tap, because iOS ignores a permission
        // request that no gesture led to.
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setState(permission === "denied" ? "blocked" : "off");
          return;
        }
        const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes(publicKey!),
        });
        const json = subscription.toJSON();
        await savePushSubscription(
          { endpoint: json.endpoint!, keys: { p256dh: json.keys!.p256dh, auth: json.keys!.auth } },
          Intl.DateTimeFormat().resolvedOptions().timeZone,
        );
        setFailed(null);
        setState("on");
      } catch {
        setFailed("That didn't turn on. Try again in a moment.");
      }
    });
  }

  function sendTest() {
    startTransition(async () => {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        if (!subscription) {
          setState("off");
          return;
        }
        const result = await sendTestReminder(subscription.endpoint);
        setTested(result);
        if (result === "gone") setState("off");
      } catch {
        setTested("failed");
      }
    });
  }

  function turnOff() {
    startTransition(async () => {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) {
          await removePushSubscription(subscription.endpoint);
          await subscription.unsubscribe();
        }
        setState("off");
      } catch {
        setFailed("That didn't turn off. Try again in a moment.");
      }
    });
  }

  const on = state === "on";
  const canToggle = state === "on" || state === "off";

  const note: Record<State, string> = {
    checking: "Checking…",
    unconfigured: "Not set up on the server yet. The README has the two keys it needs.",
    "needs-install": "Add the app to your home screen first: Share, then Add to Home Screen.",
    unsupported: "This browser can't show reminders.",
    blocked: "Notifications are blocked for this app. Allow them in Settings to turn this on.",
    off: "One nudge in the evening, only if today isn't counted yet.",
    on: "On. One nudge in the evening, only if today isn't counted yet.",
  };

  return (
    <section className="flex min-h-16 items-center gap-3.5 px-4 py-3" aria-label="Evening reminder">
      <span
        aria-hidden
        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white"
        style={{ background: "linear-gradient(135deg, var(--flame-a), var(--flame-b))" }}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 16V11a6 6 0 1112 0v5l1.5 2h-15zM10 20a2 2 0 004 0" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium leading-tight">Evening reminder</span>
        <span className="mt-0.5 block text-sm text-muted text-pretty">{failed ?? note[state]}</span>
        {/* The reminder only arrives when there is something to say, so
            "nothing tonight" and "not working" look the same. This tells
            them apart, on the phone it is meant for. */}
        {on ? (
          <button
            type="button"
            onClick={sendTest}
            disabled={pending}
            className="pressable mt-1 min-h-11 text-sm font-semibold text-accent disabled:opacity-60"
          >
            {tested === "sent"
              ? "Sent — it should arrive in a moment"
              : tested === "failed"
                ? "That didn't send. Try again"
                : tested === "gone"
                  ? "This device needs turning on again"
                  : "Send a test now"}
          </button>
        ) : null}
      </span>
      {canToggle ? (
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="Evening reminder"
          disabled={pending}
          onClick={on ? turnOff : turnOn}
          className={`relative h-8 w-[3.25rem] shrink-0 rounded-full transition-colors disabled:opacity-60 ${
            on ? "bg-good" : "bg-surface-sunk ring-1 ring-hairline"
          }`}
        >
          <span
            className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-[left] duration-200 ${
              on ? "left-[1.5rem]" : "left-1"
            }`}
          />
        </button>
      ) : null}
    </section>
  );
}
