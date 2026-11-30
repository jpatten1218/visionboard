import { PRIMARY_BUTTON } from "@/components/fields";
import { Sheet } from "@/components/sheet";
import { setCues } from "@/lib/actions";
import { ANCHORS } from "@/lib/workbook";

/**
 * One pass to tie every daily item that has no "when" to a moment that
 * already happens. New items are asked as they are made; this is for the
 * ones that were there before the question existed — which, on a board that
 * has been in use, is most of them.
 */
export function GiveMoments({
  items,
}: {
  items: { kind: "floor" | "habit"; id: string; title: string }[];
}) {
  return (
    <Sheet
      title="When does each one happen?"
      triggerClassName="card pressable mb-3 flex min-h-12 w-full items-center gap-3 rounded-full px-4 py-2 text-left"
      trigger={
        <>
          <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent" />
          <span className="min-w-0 flex-1 truncate text-[15px]">
            <span className="font-semibold">{items.length} have no moment yet.</span>{" "}
            <span className="text-muted">Tie each to one</span>
          </span>
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4 shrink-0 text-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M9 5l7 7-7 7" />
          </svg>
        </>
      }
    >
      <form action={setCues} className="space-y-4 pb-2">
        <p className="text-[15px] text-muted text-pretty">
          Something done &ldquo;after coffee&rdquo; gets done. Something done &ldquo;sometime
          today&rdquo; gets remembered at 10pm. Pick the moment for each; skip any you like.
        </p>
        {items.map((item) => (
          <fieldset key={item.id}>
            <legend className="mb-1.5 px-1 text-[15px] font-semibold">{item.title}</legend>
            <div className="no-scrollbar fade-right -mx-5 flex gap-1.5 overflow-x-auto py-0.5 pl-5 pr-10">
              {ANCHORS.map((anchor) => (
                <label
                  key={anchor}
                  className="pressable grid min-h-11 shrink-0 cursor-pointer place-items-center rounded-full bg-surface-sunk px-4 text-sm font-semibold text-foreground has-checked:bg-accent has-checked:text-accent-fg"
                >
                  <input
                    type="radio"
                    name={`cue:${item.kind}:${item.id}`}
                    value={anchor}
                    className="sr-only"
                  />
                  {anchor}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
          Save the moments
        </button>
      </form>
    </Sheet>
  );
}
