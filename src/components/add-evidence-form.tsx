"use client";

import { useRef, useState, useTransition } from "react";

import { addEvidenceEntry } from "@/lib/actions";
import type { CategoryRow } from "@/lib/database.types";
import { shrinkImage } from "@/lib/shrink-image";

const INPUT_CLASS =
  "min-h-11 w-full rounded-xl border border-border bg-surface-sunk px-3 outline-none focus:border-accent";

const LABEL_CLASS = "mb-1 block text-[11px] uppercase tracking-wide text-muted";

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
    <form ref={form} onSubmit={submit} className="space-y-2 border-t border-border px-4 py-3">
      <label className="block">
        <span className={LABEL_CLASS}>What you did</span>
        <input name="title" required placeholder="Ran the Moab route" className={INPUT_CLASS} />
      </label>

      <label className="block">
        <span className={LABEL_CLASS}>Note</span>
        <input name="note" className={INPUT_CLASS} />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className={LABEL_CLASS}>Category</span>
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
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border px-4 text-sm text-muted">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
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
          <img src={preview} alt="" className="h-11 w-11 rounded-xl object-cover" />
        ) : null}
      </div>

      <p className="text-xs text-muted text-pretty">
        A one-off: it lands on the stack and never comes back as something to do. Finished goals
        and logged habits arrive here on their own.
      </p>

      <button
        type="submit"
        disabled={pending}
        className="min-h-11 w-full rounded-xl bg-accent text-sm font-medium text-accent-fg disabled:opacity-60"
      >
        {pending ? "Stacking…" : "Stack it"}
      </button>
      {failed ? <p className="text-xs text-tier-atomic">{failed}</p> : null}
    </form>
  );
}
