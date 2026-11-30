"use client";

import { useRef, useState, useTransition } from "react";

import { INPUT_CLASS, LABEL_CLASS } from "@/components/fields";
import { addEvidenceEntry } from "@/lib/actions";
import type { CategoryRow } from "@/lib/database.types";
import { shrinkImage } from "@/lib/shrink-image";

/**
 * A win that was never on the board, with its photo attached from the start.
 * The form is a client component so the picture can be shrunk before it is
 * sent — a raw phone photo is several times what a Server Action will carry.
 */
export function AddEvidenceForm({
  categories,
  today,
}: {
  categories: CategoryRow[];
  today: string;
}) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const photo = useRef<HTMLInputElement>(null);

  function choose(files: FileList | null) {
    const file = files?.[0];
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return file ? URL.createObjectURL(file) : null;
    });
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const data = new FormData(element);

    startTransition(async () => {
      try {
        const file = photo.current?.files?.[0];
        if (file && file.size > 0) data.set("image", await shrinkImage(file));
        else data.delete("image");

        await addEvidenceEntry(data);
        element.reset();
        // Closed here, once the win is saved — not on submit, where a failure
        // would be reported inside a sheet that had already gone.
        element.closest("dialog")?.dispatchEvent(new Event("cancel", { cancelable: true }));
        setPreview((old) => {
          if (old) URL.revokeObjectURL(old);
          return null;
        });
        setFailed(null);
      } catch {
        setFailed("That didn't save. Try again.");
      }
    });
  }

  return (
    <form ref={form} onSubmit={submit} className="space-y-3 pb-2">
      <label className="block">
        <span className={LABEL_CLASS}>What you did</span>
        <input
          name="title"
          required
          placeholder="Ran the canyon loop"
          autoComplete="off"
          className={INPUT_CLASS}
        />
      </label>

      <label className="block">
        <span className={LABEL_CLASS}>Note</span>
        <input name="note" className={INPUT_CLASS} />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className={LABEL_CLASS}>Life area</span>
          <select name="category_id" defaultValue="" className={INPUT_CLASS}>
            <option value="">None</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={LABEL_CLASS}>When</span>
          <input type="date" name="happened_on" defaultValue={today} className={INPUT_CLASS} />
        </label>
      </div>

      {/* Same native sheet as everywhere else — Photo Library, Take Photo,
          Choose File — with a thumbnail so you can see what you picked. */}
      <div className="flex items-center gap-3">
        <label className="pressable inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl bg-surface-sunk px-4 text-[15px] font-medium text-muted">
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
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
            ref={photo}
            type="file"
            name="image"
            accept="image/*"
            className="sr-only"
            onChange={(event) => choose(event.target.files)}
          />
          {preview ? "Change photo" : "Add a photo"}
        </label>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-12 w-12 rounded-2xl object-cover" />
        ) : null}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="pressable min-h-13 w-full rounded-2xl bg-accent text-base font-semibold text-accent-fg disabled:opacity-60"
      >
        {pending ? "Stacking…" : "Stack it"}
      </button>
      {failed ? <p className="text-xs text-tier-atomic">{failed}</p> : null}
    </form>
  );
}
