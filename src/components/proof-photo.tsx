"use client";

import { useRef, useState, useTransition } from "react";

import { attachProofPhoto, removeProofPhoto, uploadGoalImage } from "@/lib/actions";
import { shrinkImage } from "@/lib/shrink-image";

/**
 * Attaching the photo. A bare file input opens iOS's own sheet — Photo
 * Library, Take Photo, Choose File — which is the native affordance and
 * better than anything a web page could draw. It submits on selection: a
 * separate upload button would be one more thing to forget, and the picker
 * closing is already the confirmation that something was chosen.
 */
export function ProofPhotoButton({
  target,
  id,
  hasPhoto,
  label = "Add photo",
  compact,
}: {
  target: "goal" | "entry";
  id: string;
  hasPhoto: boolean;
  label?: string;
  /** Just the camera, for sitting at the end of a row. */
  compact?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  function choose(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;

    startTransition(async () => {
      try {
        // Shrunk in the browser first: a Server Action body is capped well
        // below what a phone camera produces, and the failure is a redacted
        // crash rather than a message you could act on.
        const data = new FormData();
        data.set("image", await shrinkImage(file));
        await attachProofPhoto(target, id, data);
        setFailed(null);
      } catch {
        setFailed("That photo wouldn't upload. Try another.");
      }
      if (input.current) input.current.value = "";
    });
  }

  if (compact) {
    return (
      <label
        className={`pressable grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-surface-sunk ${
          failed ? "text-danger" : "text-muted"
        } ${pending ? "animate-pulse" : ""}`}
      >
        <span className="sr-only">{failed ?? (hasPhoto ? "Replace photo" : label)}</span>
        <svg
          viewBox="0 0 24 24"
          className="h-[18px] w-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <circle cx="12" cy="12.5" r="3.5" />
        </svg>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => choose(event.target.files)}
        />
      </label>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <label className="pressable inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-surface-sunk px-4 text-sm font-medium">
        <svg
          viewBox="0 0 24 24"
          className="h-3.5 w-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <circle cx="12" cy="12.5" r="3.5" />
        </svg>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => choose(event.target.files)}
        />
        {pending ? "Uploading…" : hasPhoto ? "Replace photo" : label}
      </label>

      {hasPhoto && !pending ? (
        <button
          type="button"
          onClick={() => startTransition(async () => void (await removeProofPhoto(target, id)))}
          className="min-h-9 text-xs text-muted"
        >
          Remove
        </button>
      ) : null}

      {failed ? <span className="text-xs text-danger">{failed}</span> : null}
    </div>
  );
}

/**
 * The vision image on a macro goal. Same mechanics as a proof photo, pointed
 * at the other column — this is the picture of what you are aiming at.
 */
export function VisionPhotoButton({
  goalId,
  hasImage,
  onCover,
}: {
  goalId: string;
  hasImage: boolean;
  /** A pill that sits on a cover with no photo yet — one tap to the library. */
  onCover?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  function choose(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    startTransition(async () => {
      try {
        const data = new FormData();
        data.set("image", await shrinkImage(file));
        await uploadGoalImage(goalId, data);
        setFailed(null);
      } catch {
        setFailed("That image wouldn't upload. Try another.");
      }
      if (input.current) input.current.value = "";
    });
  }

  if (onCover) {
    return (
      <label className="pressable inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-black/40 px-4 text-sm font-semibold text-white backdrop-blur-md">
        <svg
          viewBox="0 0 24 24"
          className="h-[18px] w-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <circle cx="12" cy="12.5" r="3.5" />
        </svg>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => choose(event.target.files)}
        />
        {pending ? "Uploading…" : failed ? "Try another" : "Add a picture"}
      </label>
    );
  }

  return (
    <div>
      <label className="pressable flex min-h-12 cursor-pointer items-center justify-center rounded-2xl bg-surface-sunk text-[15px] font-medium">
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => choose(event.target.files)}
        />
        {pending ? "Uploading…" : hasImage ? "Choose a new picture" : "Choose a picture"}
      </label>
      {failed ? <p className="mt-1.5 text-xs text-danger">{failed}</p> : null}
    </div>
  );
}
