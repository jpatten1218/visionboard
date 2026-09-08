"use client";

import { useRef, useTransition } from "react";

import { attachProofPhoto, removeProofPhoto } from "@/lib/actions";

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
}: {
  target: "goal" | "entry";
  id: string;
  hasPhoto: boolean;
  label?: string;
}) {
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  function choose(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    const data = new FormData();
    data.set("image", file);
    startTransition(async () => {
      await attachProofPhoto(target, id, data);
      if (input.current) input.current.value = "";
    });
  }

  return (
    <div className="flex items-center gap-3">
      <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 text-xs text-muted">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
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
    </div>
  );
}
