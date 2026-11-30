"use client";

import { ConfirmButton } from "@/components/confirm-button";
import { useOptimistic, useTransition } from "react";

import { DateField } from "@/components/date-field";
import { Field, PRIMARY_BUTTON } from "@/components/fields";
import { ProofPhotoButton } from "@/components/proof-photo";
import { Sheet } from "@/components/sheet";
import { completeGoal, createGoal, deleteGoal, reopenGoal, updateGoal } from "@/lib/actions";
import { haptic } from "@/lib/haptics";

export type Step = {
  id: string;
  title: string;
  detail: string | null;
  /** A ready-made phrase such as "Due in 5 days", or null when undated. */
  due: { label: string; overdue: boolean } | null;
  targetOn: string | null;
  done: boolean;
  hasPhoto: boolean;
  /** Smaller actions under this step. */
  parts: { id: string; title: string; done: boolean }[];
};

/**
 * A goal's steps as a checklist. Ticking is optimistic, like everything else
 * you tick in the app; everything rarer — renaming, dating, breaking a step
 * into parts, attaching the photo, deleting — is behind the step's own sheet.
 */
export function StepList({ steps }: { steps: Step[] }) {
  const [optimistic, toggle] = useOptimistic(steps, (state, id: string) =>
    state.map((step) =>
      step.id === id
        ? { ...step, done: !step.done }
        : {
            ...step,
            parts: step.parts.map((part) =>
              part.id === id ? { ...part, done: !part.done } : part,
            ),
          },
    ),
  );
  const [, startTransition] = useTransition();

  function tap(id: string, done: boolean) {
    haptic();
    startTransition(async () => {
      toggle(id);
      await (done ? reopenGoal(id) : completeGoal(id));
    });
  }

  if (optimistic.length === 0) return null;

  return (
    <ul className="card divide-y divide-hairline overflow-hidden">
      {optimistic.map((step) => (
        <li key={step.id}>
          <div className="flex items-stretch">
            <button
              type="button"
              onClick={() => tap(step.id, step.done)}
              aria-pressed={step.done}
              aria-label={`${step.title}${step.done ? ", done" : ""}`}
              className="pressable flex min-h-16 min-w-0 flex-1 items-center gap-3.5 py-3 pl-4 pr-2 text-left"
            >
              <Tick done={step.done} />
              <span className="min-w-0 flex-1">
                <span
                  className={`block text-[17px] font-medium leading-snug text-pretty ${
                    step.done ? "text-muted line-through decoration-muted/50" : ""
                  }`}
                >
                  {step.title}
                </span>
                {!step.done && (step.due || step.detail) ? (
                  <span className="mt-0.5 block truncate text-[13px] text-muted">
                    {step.due ? (
                      <span className={step.due.overdue ? "font-medium text-danger" : ""}>
                        {step.due.label}
                      </span>
                    ) : null}
                    {step.due && step.detail ? " · " : ""}
                    {step.detail}
                  </span>
                ) : null}
              </span>
            </button>

            <Sheet
              title={step.title}
              triggerLabel={`Edit ${step.title}`}
              triggerClassName="pressable grid w-12 shrink-0 place-items-center text-muted"
              trigger={
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                  <circle cx="5" cy="12" r="1.8" />
                  <circle cx="12" cy="12" r="1.8" />
                  <circle cx="19" cy="12" r="1.8" />
                </svg>
              }
            >
              <form action={updateGoal} className="space-y-3">
                <input type="hidden" name="id" value={step.id} />
                <Field name="title" label="Step" defaultValue={step.title} required />
                <Field name="detail" label="Note" defaultValue={step.detail ?? ""} />
                <DateField name="target_on" label="Due" defaultValue={step.targetOn ?? ""} />
                <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
                  Save
                </button>
              </form>

              <h3 className="mb-2 mt-6 px-1 text-[13px] font-medium text-muted">Break it down</h3>
              <div className="divide-y divide-hairline overflow-hidden rounded-3xl bg-surface">
                {step.parts.map((part) => (
                  <div key={part.id} className="flex items-center">
                    <button
                      type="button"
                      onClick={() => tap(part.id, part.done)}
                      aria-pressed={part.done}
                      className="pressable flex min-h-12 min-w-0 flex-1 items-center gap-3 px-4 py-2 text-left"
                    >
                      <Tick done={part.done} small />
                      <span
                        className={`min-w-0 flex-1 text-[15px] ${part.done ? "text-muted line-through" : ""}`}
                      >
                        {part.title}
                      </span>
                    </button>
                    <form action={deleteGoal.bind(null, part.id)}>
                      <ConfirmButton
                        confirm="Remove?"
                        aria-label={`Remove ${part.title}`}
                        className="pressable grid h-12 w-11 place-items-center text-muted/60"
                      >
                        <Cross />
                      </ConfirmButton>
                    </form>
                  </div>
                ))}
                <form action={createGoal} className="flex items-center gap-2 p-2">
                  <input type="hidden" name="tier" value="mini" />
                  <input type="hidden" name="parent_id" value={step.id} />
                  <input
                    name="title"
                    required
                    enterKeyHint="done"
                    placeholder="A smaller piece of it"
                    aria-label={`Smaller piece of ${step.title}`}
                    className="min-h-11 min-w-0 flex-1 rounded-2xl bg-surface-sunk px-3.5 outline-none placeholder:text-muted focus:ring-2 focus:ring-accent"
                  />
                  <button
                    type="submit"
                    aria-label="Add"
                    className="pressable grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent"
                  >
                    <Plus />
                  </button>
                </form>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                {step.done ? (
                  <ProofPhotoButton
                    target="goal"
                    id={step.id}
                    hasPhoto={step.hasPhoto}
                    label="Add a photo of it"
                  />
                ) : (
                  <span />
                )}
                <form action={deleteGoal.bind(null, step.id)}>
                  <ConfirmButton
                    data-sheet-close
                    className="pressable min-h-11 px-2 text-[15px] font-medium text-danger"
                  >
                    Delete step
                  </ConfirmButton>
                </form>
              </div>
            </Sheet>
          </div>

          {/* Parts show under an open step so the next physical action is
              visible without opening anything. */}
          {!step.done && step.parts.some((part) => !part.done) ? (
            <ul className="pb-2 pl-[3.9rem] pr-4">
              {step.parts
                .filter((part) => !part.done)
                .map((part) => (
                  <li key={part.id}>
                    <button
                      type="button"
                      onClick={() => tap(part.id, part.done)}
                      className="pressable flex min-h-10 w-full items-center gap-2.5 text-left text-[15px] text-muted"
                    >
                      <Tick done={false} small />
                      {part.title}
                    </button>
                  </li>
                ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function Tick({ done, small }: { done: boolean; small?: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center transition-colors duration-200 ${
        small ? "h-5 w-5 rounded-md border-2" : "h-8 w-8 rounded-[0.7rem] border-[2.5px]"
      } ${done ? "border-calm bg-calm" : "border-calm/70"}`}
    >
      {done ? (
        <svg
          viewBox="0 0 24 24"
          className={`animate-pop text-(--background) ${small ? "h-3 w-3" : "h-[18px] w-[18px]"}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      ) : null}
    </span>
  );
}

const Plus = () => (
  <svg
    viewBox="0 0 24 24"
    className="h-5 w-5"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    aria-hidden
  >
    <path d="M12 5v14M5 12h14" />
  </svg>
);

const Cross = () => (
  <svg
    viewBox="0 0 24 24"
    className="h-4 w-4"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    aria-hidden
  >
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
