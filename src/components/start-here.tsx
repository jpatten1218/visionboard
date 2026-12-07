import { INPUT_CLASS, LABEL_CLASS, PRIMARY_BUTTON } from "@/components/fields";
import { Sheet } from "@/components/sheet";
import { addEvidenceEntry, createGoal, saveNorthStar } from "@/lib/actions";
import type { CategoryRow } from "@/lib/database.types";

export type Setup = {
  northStar: boolean;
  firstWin: boolean;
  goalInFocus: boolean;
  firstStep: boolean;
  floor: boolean;
};

export const setupDone = (setup: Setup) => Object.values(setup).every(Boolean);

/**
 * The first five minutes. An empty board is a blank page, and a blank page
 * is where most goal apps lose people — so the first screen is five small
 * asks, in the order that makes each one easier than the last.
 *
 * It starts in the past on purpose: something already done goes on the stack
 * before anything is promised, so the record is never empty and the first
 * thing the app shows you is evidence, not a gap.
 *
 * Nothing is stored about the guide itself. Each step is ticked by the thing
 * it creates existing, and the card goes away when all five do.
 */
export function StartHere({
  setup,
  categories,
  focus,
  today,
}: {
  setup: Setup;
  categories: CategoryRow[];
  focus: { id: string; title: string }[];
  today: string;
}) {
  const steps: Step[] = [
    {
      key: "northStar",
      done: setup.northStar,
      title: "Name who you're becoming",
      note: "One sentence. Everything else serves it.",
      sheet: (
        <form action={saveNorthStar} className="space-y-3 pb-2">
          <label className="block">
            <span className={LABEL_CLASS}>Your north star</span>
            <textarea
              name="north_star"
              required
              rows={3}
              placeholder="A present dad who keeps his word to himself."
              className={`${INPUT_CLASS} resize-none py-3 font-display text-lg font-semibold leading-snug`}
            />
          </label>
          <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
            Save
          </button>
        </form>
      ),
    },
    {
      key: "firstWin",
      done: setup.firstWin,
      title: "Stack a win you already have",
      note: "Start from proof, not from zero.",
      sheet: (
        <form action={addEvidenceEntry} className="space-y-3 pb-2">
          <label className="block">
            <span className={LABEL_CLASS}>Something you did that you are glad you did</span>
            <input
              name="title"
              required
              autoComplete="off"
              placeholder="Ran my first 10K"
              className={INPUT_CLASS}
            />
          </label>
          <label className="block">
            <span className={LABEL_CLASS}>When</span>
            <input
              type="date"
              name="happened_on"
              defaultValue={today}
              max={today}
              className={INPUT_CLASS}
            />
          </label>
          <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
            Stack it
          </button>
        </form>
      ),
    },
    {
      key: "goalInFocus",
      done: setup.goalInFocus,
      title: "Put one goal in focus",
      note: "Six to eighteen months. Just one for now.",
      sheet: (
        <form action={createGoal} className="space-y-3 pb-2">
          <input type="hidden" name="tier" value="macro" />
          <input type="hidden" name="stage" value="focus" />
          <label className="block">
            <span className={LABEL_CLASS}>What do you want?</span>
            <input
              name="title"
              required
              autoComplete="off"
              placeholder="Ten strict pull-ups"
              className={INPUT_CLASS}
            />
          </label>
          {categories.length > 0 ? (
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
          ) : null}
          <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
            Put it in focus
          </button>
        </form>
      ),
    },
    {
      key: "firstStep",
      done: setup.firstStep,
      // A step needs a goal to belong to.
      locked: !setup.goalInFocus,
      title: "Give it a first step",
      note: "Small enough to do this week.",
      sheet: (
        <form action={createGoal} className="space-y-3 pb-2">
          <input type="hidden" name="tier" value="micro" />
          {focus.length === 1 ? (
            <input type="hidden" name="parent_id" value={focus[0].id} />
          ) : (
            <label className="block">
              <span className={LABEL_CLASS}>Toward</span>
              <select name="parent_id" className={INPUT_CLASS}>
                {focus.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block">
            <span className={LABEL_CLASS}>
              {focus.length === 1 ? `First step toward ${focus[0].title}` : "First step"}
            </span>
            <input
              name="title"
              required
              autoComplete="off"
              placeholder="Hang a bar in the garage"
              className={INPUT_CLASS}
            />
          </label>
          <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
            Add the step
          </button>
        </form>
      ),
    },
    {
      key: "floor",
      done: setup.floor,
      title: "Set your floor",
      note: "One thing you do even on the worst day.",
      sheet: (
        <form action={createGoal} className="space-y-3 pb-2">
          <input type="hidden" name="tier" value="atomic" />
          <label className="block">
            <span className={LABEL_CLASS}>Every day, as small as it needs to be</span>
            <input
              name="title"
              required
              autoComplete="off"
              placeholder="10-minute walk"
              className={INPUT_CLASS}
            />
          </label>
          <label className="block">
            <span className={LABEL_CLASS}>When? (the moment that triggers it)</span>
            <input
              name="cue"
              autoComplete="off"
              placeholder="After I pour coffee"
              className={INPUT_CLASS}
            />
          </label>
          <label className="block">
            <span className={LABEL_CLASS}>The bad-day version</span>
            <input
              name="floor"
              autoComplete="off"
              placeholder="Shoes on, to the end of the street"
              className={INPUT_CLASS}
            />
          </label>
          <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
            Set the floor
          </button>
        </form>
      ),
    },
  ];

  const done = steps.filter((step) => step.done).length;
  const next = steps.find((step) => !step.done && !step.locked);

  return (
    <section className="card mb-4 overflow-hidden" aria-label="Start here">
      <div className="relative overflow-hidden px-5 pb-4 pt-5">
        <span
          aria-hidden
          className="pointer-events-none absolute -right-14 -top-20 h-52 w-52 rounded-full bg-accent/25 blur-3xl"
        />
        <p className="eyebrow relative !text-accent">Start here</p>
        <h2 className="relative mt-1 font-display text-2xl font-bold leading-tight tracking-tight">
          Five minutes to a board that works
        </h2>
        <div className="relative mt-3.5 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-sunk">
            <span
              className="block h-full rounded-full bg-accent transition-[width] duration-700"
              style={{ width: `${(done / steps.length) * 100}%` }}
            />
          </div>
          <span className="font-display text-sm font-bold tabular-nums text-muted">
            {done}/{steps.length}
          </span>
        </div>
      </div>

      <ol className="divide-y divide-hairline border-t border-hairline">
        {steps.map((step, index) => {
          const current = step === next;
          const row = (
            <>
              <span
                aria-hidden
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full font-display text-sm font-bold ${
                  step.done
                    ? "bg-good text-(--background)"
                    : current
                      ? "bg-accent text-accent-fg"
                      : "bg-surface-sunk text-muted"
                }`}
              >
                {step.done ? (
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12.5l4.500 4.500L19 7.500" />
                  </svg>
                ) : (
                  index + 1
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={`block text-base font-medium leading-snug ${step.done ? "text-muted line-through decoration-muted/50" : ""}`}
                >
                  {step.title}
                </span>
                {current ? (
                  <span className="mt-0.5 block text-xs text-muted">{step.note}</span>
                ) : null}
              </span>
              {current ? (
                <span className="shrink-0 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-fg">
                  Do it
                </span>
              ) : null}
            </>
          );

          return (
            <li key={step.key}>
              {step.done || step.locked ? (
                <div
                  className={`flex min-h-14 items-center gap-3.5 px-5 py-3 ${step.locked ? "opacity-50" : ""}`}
                >
                  {row}
                </div>
              ) : (
                <Sheet
                  title={step.title}
                  triggerClassName="pressable flex min-h-14 w-full items-center gap-3.5 px-5 py-3 text-left"
                  trigger={row}
                >
                  {step.sheet}
                </Sheet>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

type Step = {
  key: keyof Setup;
  done: boolean;
  locked?: boolean;
  title: string;
  note: string;
  sheet: React.ReactNode;
};
