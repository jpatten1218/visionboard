"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Hands over the board as a picture sized for a lock screen. Where the
 * system has a share sheet that takes files (an iPhone does), that is where
 * it goes — "Save Image", then set it as wallpaper. Anywhere else the
 * picture simply opens, to be saved from there.
 */
export function SaveBoard() {
  const [state, setState] = useState<"idle" | "working" | "failed">("idle");
  // Set when the picture is shown in place, to be saved by hand.
  const [picture, setPicture] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (picture && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [picture]);

  async function save() {
    setState("working");
    try {
      const response = await fetch("/lock-screen", { cache: "no-store" });
      if (!response.ok) throw new Error("no picture");
      const blob = await response.blob();
      const file = new File([blob], "vision-board.png", { type: "image/png" });
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          setState("idle");
          return;
        } catch (error) {
          // Dismissing the sheet is an answer, not a failure.
          if ((error as Error).name === "AbortError") {
            setState("idle");
            return;
          }
          // Sharing was refused (some browsers want the tap to be more
          // recent than the download took): fall through and show it.
        }
      }
      // Shown in place rather than opened: an installed app has no back
      // button to return from a bare image.
      setPicture(URL.createObjectURL(blob));
      setState("idle");
    } catch {
      setState("failed");
    }
  }

  return (
    <>
      {/* A native dialog: it sits above the whole page whatever the page is
          doing, takes the focus, and closes on Escape. */}
      <dialog
        ref={dialog}
        aria-label="The board as a picture"
        onClose={() => {
          if (picture) URL.revokeObjectURL(picture);
          setPicture(null);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/85 p-6 backdrop-blur-md backdrop:bg-black/60"
      >
        {picture ? (
          <div className="flex h-full flex-col items-center justify-center gap-4">
            {/* A generated blob, not a file the image optimiser can fetch. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={picture}
              alt="Your vision board"
              className="max-h-[70dvh] w-auto rounded-3xl shadow-float"
            />
            <p className="text-center text-sm font-medium text-white text-pretty">
              Press and hold the picture, then save it and set it as your lock screen.
            </p>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="pressable min-h-12 rounded-full bg-white px-8 text-sm font-semibold text-black"
            >
              Done
            </button>
          </div>
        ) : null}
      </dialog>
      <SaveButton state={state} onSave={save} />
    </>
  );
}

function SaveButton({
  state,
  onSave,
}: {
  state: "idle" | "working" | "failed";
  onSave: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSave}
      disabled={state === "working"}
      className="card pressable mt-3 flex min-h-16 w-full items-center gap-3.5 px-4 py-3 text-left disabled:opacity-70"
    >
      <span
        aria-hidden
        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white"
        style={{ background: "linear-gradient(135deg, var(--cat-1), var(--cat-1-b))" }}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="6.5" y="2.5" width="11" height="19" rx="2.8" />
          <path d="M10.500 6h3M9.500 13.500l2 2 3.500-4" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium leading-tight">
          {state === "working"
            ? "Drawing the board…"
            : state === "failed"
              ? "Couldn't draw it — try again"
              : "Put it on your lock screen"}
        </span>
        <span className="mt-0.5 block text-sm text-muted text-pretty">
          The board as a picture, seen without opening the app
        </span>
      </span>
    </button>
  );
}
