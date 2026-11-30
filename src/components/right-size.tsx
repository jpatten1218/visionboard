import { PRIMARY_BUTTON } from "@/components/fields";
import { Sheet } from "@/components/sheet";
import { setHabitRhythms } from "@/lib/actions";

const CHIP =
  "pressable grid min-h-11 flex-1 cursor-pointer place-items-center rounded-xl bg-surface-sunk text-sm font-semibold text-muted has-checked:bg-accent has-checked:text-accent-fg";

/** What a habit named like this is most likely to be, as a starting answer. */
function guess(name: string): string {
  // Whole words: "Prune inbox" and "Brunch" are not runs.
  return /\b(work ?out|run|bike|ride|lift|strength|gym|swim|sauna|plunge|yoga|hike|train(ing)?)\b/i.test(
    name,
  )
    ? "3"
    : "daily";
}

/**
 * One pass over every habit that asks every single day. A list that asks
 * for six workouts a day reports failure by breakfast, and a list that
 * reports failure is the list people stop opening — so each habit is given
 * what it honestly is: daily, or a number of times a week.
 *
 * Shown while more than three habits are daily; one save and it is gone.
 */
export function RightSize({ habits }: { habits: { id: string; name: string }[] }) {
  return (
    <Sheet
      title="Right-size the week"
      // One line, not a card: it sits above the scoreboard and should not
      // push the day's list off the screen.
      triggerClassName="card pressable mb-3 flex min-h-12 w-full items-center gap-3 rounded-full px-4 py-2 text-left"
      trigger={
        <>
          <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent" />
          <span className="min-w-0 flex-1 truncate text-[15px]">
            <span className="font-semibold">{habits.length} habits ask every day.</span>{" "}
            <span className="text-muted">Give each its number</span>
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
      <form action={setHabitRhythms} className="space-y-4 pb-2">
        <p className="text-[15px] text-muted text-pretty">
          How many times a week is each one, really? A weekly habit is offered every day and only
          asked for when the week is running out.
        </p>
        {habits.map((habit) => {
          const start = guess(habit.name);
          return (
            <fieldset key={habit.id}>
              <legend className="mb-1.5 px-1 text-[15px] font-semibold">{habit.name}</legend>
              <div className="flex gap-1.5">
                {["daily", "2", "3", "4", "5"].map((value) => (
                  <label key={value} className={CHIP}>
                    <input
                      type="radio"
                      name={`rhythm:${habit.id}`}
                      value={value}
                      defaultChecked={value === start}
                      className="sr-only"
                      aria-label={value === "daily" ? "Every day" : `${value} times a week`}
                    />
                    {value === "daily" ? "Daily" : `${value}×`}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}
        <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
          Set the week
        </button>
      </form>
    </Sheet>
  );
}
