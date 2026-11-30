import { DateField } from "@/components/date-field";
import { LABEL_CLASS, PRIMARY_BUTTON, QUIET_BUTTON } from "@/components/fields";
import { Sheet } from "@/components/sheet";
import { endPause, startPause } from "@/lib/actions";
import { formatDay } from "@/lib/dates";
import type { Pause } from "@/lib/pause";

/**
 * Pausing on purpose. Illness, travel and rest are part of a year, and a
 * system that can only read them as failure teaches you to stop opening it.
 * A paused day is not asked for; the run waits where it was.
 */
export function PauseSetting({ pause }: { pause: Pause | null }) {
  return (
    <Sheet
      title={pause ? "Paused" : "Pause"}
      triggerClassName="card pressable flex min-h-16 w-full items-center gap-3.5 px-4 py-3.5 text-left"
      trigger={
        <>
          <span
            aria-hidden
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white"
            style={{ background: "linear-gradient(135deg, var(--cat-1), var(--cat-1-b))" }}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
              <rect x="6.5" y="5" width="4" height="14" rx="1.5" />
              <rect x="13.5" y="5" width="4" height="14" rx="1.5" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium leading-tight">
              {pause ? `Paused until ${formatDay(pause.to)}` : "Pause"}
            </span>
            <span className="mt-0.5 block text-sm text-muted text-pretty">
              {pause
                ? "The run is waiting where you left it."
                : "Sick, travelling, resting. The run waits."}
            </span>
          </span>
        </>
      }
    >
      {pause ? (
        <div className="space-y-3 pb-2">
          <p className="text-[15px] text-muted text-pretty">
            Nothing is being asked of you until {formatDay(pause.to)}
            {pause.why ? ` (${pause.why.toLowerCase()})` : ""}. Anything you do tick still counts.
          </p>
          <form action={endPause}>
            <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
              I&apos;m back — resume today
            </button>
          </form>
        </div>
      ) : (
        <form action={startPause} className="space-y-3 pb-2">
          <p className="text-[15px] text-muted text-pretty">
            Paused days don&apos;t spend reserve days and don&apos;t end a run. Up to a month.
          </p>
          <DateField name="until" label="Through" />
          <fieldset>
            <legend className={LABEL_CLASS}>Why (optional)</legend>
            <div className="flex gap-1.5">
              {["Sick", "Travel", "Rest"].map((reason) => (
                <label
                  key={reason}
                  className="pressable grid min-h-11 flex-1 cursor-pointer place-items-center rounded-2xl bg-surface-sunk text-sm font-medium text-muted has-checked:bg-accent has-checked:text-accent-fg"
                >
                  <input type="radio" name="why" value={reason} className="sr-only" />
                  {reason}
                </label>
              ))}
            </div>
          </fieldset>
          <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
            Pause
          </button>
          <p className={`${QUIET_BUTTON} hidden`} />
        </form>
      )}
    </Sheet>
  );
}
