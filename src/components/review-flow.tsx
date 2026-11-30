"use client";

import { useEffect, useRef, useState } from "react";

import { INPUT_CLASS, LABEL_CLASS, PRIMARY_BUTTON, QUIET_BUTTON } from "@/components/fields";
import { saveWeeklyReview } from "@/lib/actions";
import type { Slipping } from "@/lib/scoreboard";
import { WEEK_COMMITMENTS } from "@/lib/workbook";

export type ReviewGoal = {
  id: string;
  title: string;
  color: string;
  /** Open steps, soonest first. */
  steps: { id: string; title: string }[];
};

/**
 * What usually gets in the way, each with a plan to start from. Picking
 * beats writing here: most people skip an empty "if-then" box, and a vague
 * plan does worse than none — so the plan arrives specific and is edited
 * rather than composed.
 */
const OBSTACLES: { label: string; plan: string }[] = [
  { label: "Travel", plan: "When I travel, the floor is the two-minute version." },
  { label: "Run down or sick", plan: "When I'm run down, I pause instead of pushing through." },
  { label: "Work ran over", plan: "When work runs late, I do the floor before dinner." },
  {
    label: "Too much on the list",
    plan: "When the list is long, I pick one thing and drop the rest.",
  },
  { label: "Lost the mornings", plan: "When the morning gets away, I do the floor at lunch." },
  { label: "It went to plan", plan: "" },
];

const STEPS = ["The week", "The win", "What got in the way", "Next week"];

/**
 * The weekly review as four short steps instead of one long form. About five
 * minutes, mostly taps, in a fixed order — wins before problems, because a
 * review that opens on what went wrong is one you stop doing — and it ends
 * in the two things the next week is run on: a plan for the obstacle, and up
 * to three commitments.
 */
export function ReviewFlow({
  weekStart,
  score,
  highlights,
  kept,
  goals,
  planned,
  keptAlready,
  slipping,
  initial,
  closedOut,
  underway,
  children,
}: {
  weekStart: string;
  score: number | null;
  highlights: string[];
  /** Last week's commitments and how each went. */
  kept: { id: string; title: string; done: boolean }[];
  goals: ReviewGoal[];
  /** Open steps already committed to for next week. */
  planned: string[];
  /** Commitments for that week already done: counted, not offered again. */
  keptAlready: number;
  /** Daily items that mostly did not happen this week. */
  slipping: Slipping[];
  initial: { win: string; lesson: string; plan: string };
  closedOut: boolean;
  /**
   * The week being planned has already begun — a review done on Monday for
   * the week just gone — so it is "this week", not "next".
   */
  underway: boolean;
  /** The score card, drawn on the server. */
  children: React.ReactNode;
}) {
  const [step, setStep] = useState(0);
  const [win, setWin] = useState(initial.win);
  const [lesson, setLesson] = useState(initial.lesson);
  const [plan, setPlan] = useState(initial.plan);
  const [chosen, setChosen] = useState<string[]>(planned);
  // What to do about each item that kept slipping; "keep" until answered.
  const [fixes, setFixes] = useState<Record<string, string>>({});
  const [smaller, setSmaller] = useState<Record<string, string>>(
    Object.fromEntries(slipping.map((item) => [item.id, item.small ?? ""])),
  );
  // Goals being set down with this review: back to waiting their turn.
  const [setDown, setSetDown] = useState<string[]>([]);
  // A step written here rather than picked, keyed by its goal.
  const [written, setWritten] = useState<Record<string, string>>({});

  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(0);
  // Moving to another step is moving to another screen: it opens at its
  // top, and its name is what a screen reader lands on.
  useEffect(() => {
    // Only on a real change of step — not on arrival, and not when an
    // effect is simply run again.
    if (shown.current === step) return;
    shown.current = step;
    heading.current?.closest("main")?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const last = step === STEPS.length - 1;
  const commitments =
    keptAlready +
    chosen.length +
    Object.values(written).filter((title) => title.trim() !== "").length;
  const full = commitments >= WEEK_COMMITMENTS;

  function pick(goal: ReviewGoal, id: string) {
    const others = chosen.filter((entry) => !goal.steps.some((item) => item.id === entry));
    // One step per goal: picking another swaps it; picking the same clears it.
    if (chosen.includes(id)) return setChosen(others);
    if (
      keptAlready + others.length + Object.values(written).filter((t) => t.trim()).length >=
      WEEK_COMMITMENTS
    )
      return;
    setChosen([...others, id]);
    setWritten((current) => ({ ...current, [goal.id]: "" }));
  }

  return (
    <form
      action={saveWeeklyReview}
      onSubmit={(event) => {
        // Return on a keyboard moves on; only the last step saves — or the
        // quick close, which saves from wherever it is pressed.
        const quick =
          (event.nativeEvent as SubmitEvent).submitter?.getAttribute("name") === "quick";
        if (!last && !quick) {
          event.preventDefault();
          setStep(step + 1);
        }
      }}
    >
      <input type="hidden" name="week_start" value={weekStart} />
      <input type="hidden" name="consistency_pct" value={score ?? ""} />
      <input type="hidden" name="plans" value="1" />
      <input type="hidden" name="biggest_win" value={win} />
      <input type="hidden" name="lesson" value={lesson} />
      <input type="hidden" name="next_change" value={plan} />
      {chosen.map((id) => (
        <input key={id} type="hidden" name="commit" value={id} />
      ))}
      {setDown.map((id) => (
        <input key={id} type="hidden" name="shelve" value={id} />
      ))}
      {slipping.map((item) => (
        <span key={item.id}>
          <input
            type="hidden"
            name={`fix:${item.kind}:${item.id}`}
            value={fixes[item.id] ?? "keep"}
          />
          <input type="hidden" name={`small:${item.id}`} value={smaller[item.id] ?? ""} />
        </span>
      ))}
      {Object.entries(written).map(([goalId, title]) =>
        title.trim() ? (
          <input key={goalId} type="hidden" name={`new_step:${goalId}`} value={title} />
        ) : null,
      )}

      <ol className="mb-4 flex items-center gap-1.5" aria-label="Steps">
        {STEPS.map((name, index) => (
          <li key={name} className="flex-1">
            <button
              type="button"
              onClick={() => setStep(index)}
              aria-current={index === step ? "step" : undefined}
              aria-label={`Step ${index + 1}: ${name}`}
              className="block h-6 w-full"
            >
              <span
                className={`block h-1.5 rounded-full transition-colors ${
                  index <= step ? "bg-accent" : "bg-surface-sunk"
                }`}
              />
            </button>
          </li>
        ))}
      </ol>
      <h2
        ref={heading}
        tabIndex={-1}
        // Focused so a screen reader lands on it; it is not a control, so it
        // draws no ring.
        style={{ outline: "none" }}
        className="mb-3 px-1 font-display text-xl font-semibold tracking-tight"
      >
        <span className="text-muted">{step + 1} · </span>
        {last && underway ? "This week" : STEPS[step]}
      </h2>

      {step === 0 ? (
        <div className="space-y-3">
          {/* What was committed to leads: it is the part of the week that
              was chosen, and the part that moves a goal. The daily score
              follows it. */}
          {kept.length > 0 ? (
            <section className="card p-5" aria-label="What you committed to">
              <p className="flex items-baseline gap-2">
                <span className="font-display text-[3.5rem] font-bold leading-none tracking-tight tabular-nums">
                  {kept.filter((entry) => entry.done).length}
                  <span className="text-muted">/{kept.length}</span>
                </span>
                <span className="text-sm font-medium text-muted">commitments done</span>
              </p>
              <ul className="mt-3.5 space-y-2">
                {kept.map((entry) => (
                  <li key={entry.id} className="flex items-start gap-2.5 text-sm">
                    <Mark done={entry.done} />
                    <span
                      className={`min-w-0 flex-1 text-pretty ${entry.done ? "" : "text-muted"}`}
                    >
                      {entry.title}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {children}
          {/* A week closed in ten seconds is still a week closed: it keeps
              the rhythm and stamps the season. The full review is better;
              this is for the week there is no time for it. */}
          {closedOut ? null : (
            <button
              type="submit"
              name="quick"
              value="1"
              className="pressable mx-auto block min-h-11 px-3 text-sm font-medium text-muted underline decoration-muted/40"
            >
              Short on time? Close the week as it stands
            </button>
          )}
        </div>
      ) : null}

      {step === 1 ? (
        <div>
          {highlights.length > 0 ? (
            <>
              <p className={LABEL_CLASS}>Tap the one that mattered most</p>
              <ul className="card mb-3 divide-y divide-hairline overflow-hidden">
                {highlights.slice(0, 6).map((title, index) => (
                  <li key={`${title}-${index}`}>
                    <button
                      type="button"
                      onClick={() => setWin(title)}
                      aria-pressed={win === title}
                      className="pressable flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left"
                    >
                      <Mark done={win === title} />
                      <span className="min-w-0 flex-1 text-sm text-pretty">{title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <label className="block">
            <span className={LABEL_CLASS}>
              {highlights.length > 0 ? "Or in your own words" : "What was the win of the week?"}
            </span>
            <textarea
              rows={2}
              value={win}
              onChange={(event) => setWin(event.target.value)}
              placeholder="e.g. Got up before the sun five days running."
              className={`${INPUT_CLASS} resize-none py-3 leading-snug`}
            />
          </label>
        </div>
      ) : null}

      {step === 2 ? (
        <div>
          <p className={LABEL_CLASS}>Name it plainly. No verdict attached.</p>
          <div className="flex flex-wrap gap-2">
            {OBSTACLES.map((obstacle) => {
              const active = lesson === obstacle.label;
              return (
                <button
                  key={obstacle.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setLesson(obstacle.label);
                    // A plan already written is kept; a suggested one is swapped.
                    if (plan === "" || OBSTACLES.some((entry) => entry.plan === plan))
                      setPlan(obstacle.plan);
                  }}
                  className={`pressable min-h-11 rounded-full px-4 text-sm font-semibold ${
                    active ? "bg-accent text-accent-fg" : "bg-surface-sunk text-foreground"
                  }`}
                >
                  {obstacle.label}
                </button>
              );
            })}
          </div>
          <label className="mt-3 block">
            <span className={LABEL_CLASS}>Or say what it was</span>
            <input
              value={OBSTACLES.some((entry) => entry.label === lesson) ? "" : lesson}
              onChange={(event) => setLesson(event.target.value)}
              placeholder="e.g. Two late nights in a row"
              enterKeyHint="next"
              className={INPUT_CLASS}
            />
          </label>
          <label className="mt-5 block">
            <span className={LABEL_CLASS}>When it happens again, I will…</span>
            <textarea
              rows={2}
              value={plan}
              onChange={(event) => setPlan(event.target.value)}
              placeholder="e.g. When I travel, the floor is the two-minute version."
              className={`${INPUT_CLASS} resize-none py-3 leading-snug`}
            />
          </label>
          <p className="mt-2 px-1 text-xs text-muted text-pretty">
            This sits on Today all {underway ? "this" : "next"} week.
          </p>

          {/* One question for anything that kept not happening. A daily ask
              that fails all week is not a discipline problem to push
              through; it is the wrong size, the wrong moment, or the wrong
              thing — and the list should change rather than the nagging. */}
          {slipping.map((item) => {
            const answer = fixes[item.id] ?? "keep";
            const less =
              item.kind === "habit" ? String(item.weekly ? item.weekly - 1 : 2) : "smaller";
            const options: [string, string][] = [
              ["keep", "Keep it"],
              [
                less,
                item.kind === "floor"
                  ? "Make it smaller"
                  : less === "1"
                    ? "Once a week"
                    : `${less}× a week`,
              ],
              ["drop", "Let it go"],
            ];
            return (
              <fieldset key={item.id} className="card mt-5 px-4 py-3.5">
                <legend className="sr-only">{item.title}</legend>
                <p className="font-semibold text-pretty">
                  {item.title}
                  <span className="font-normal text-muted">
                    {" "}
                    happened {item.done} of {item.asked} {item.weekly ? "times" : "days"}.
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-muted">Change the ask, not the effort.</p>
                <div className="mt-3 flex gap-1.5">
                  {options.map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={answer === value}
                      onClick={() => setFixes((current) => ({ ...current, [item.id]: value }))}
                      className={`pressable min-h-11 flex-1 rounded-full px-2 text-xs font-semibold ${
                        answer === value
                          ? "bg-accent text-accent-fg"
                          : "bg-surface-sunk text-foreground"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {item.kind === "floor" && answer === "smaller" ? (
                  <input
                    value={smaller[item.id] ?? ""}
                    onChange={(event) =>
                      setSmaller((current) => ({ ...current, [item.id]: event.target.value }))
                    }
                    placeholder="Its two-minute version"
                    aria-label={`A smaller version of ${item.title}`}
                    enterKeyHint="next"
                    className={`${INPUT_CLASS} mt-2.5`}
                  />
                ) : null}
              </fieldset>
            );
          })}
        </div>
      ) : null}

      {step === 3 ? (
        <div>
          <p className="mb-3 px-1 text-sm text-muted text-pretty">
            Still want each of these? One step per goal, three at most. These are what{" "}
            {underway ? "this" : "next"} week is for.{" "}
            <strong className="font-semibold text-foreground">
              {commitments} of {WEEK_COMMITMENTS} chosen
            </strong>
          </p>
          {goals.length === 0 ? (
            <p className="card px-4 py-3.5 text-sm text-muted text-pretty">
              No goal is in focus yet, so there is nothing to commit to. Bring one into focus from
              the dream board.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {goals.map((goal) => {
                const mine = chosen.some((id) => goal.steps.some((item) => item.id === id));
                const typed = (written[goal.id] ?? "").trim() !== "";
                const locked = full && !mine && !typed;
                const down = setDown.includes(goal.id);
                // "Still want it?" asked every week, in one tap. A goal that
                // has gone stale is set down here, on purpose, before it
                // quietly takes the others with it.
                const toggle = (
                  <button
                    type="button"
                    aria-pressed={down}
                    onClick={() => {
                      if (down) return setSetDown(setDown.filter((id) => id !== goal.id));
                      setSetDown([...setDown, goal.id]);
                      // Setting it down takes its commitment with it.
                      setChosen(chosen.filter((id) => !goal.steps.some((item) => item.id === id)));
                      setWritten((current) => ({ ...current, [goal.id]: "" }));
                    }}
                    className="pressable -my-1 min-h-11 shrink-0 px-1 text-xs font-semibold text-muted"
                  >
                    {down ? "Keep it" : "Set aside"}
                  </button>
                );
                if (down) {
                  return (
                    <li key={goal.id} className="card flex items-center gap-2.5 px-4 py-2.5">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-muted line-through decoration-muted/50">
                          {goal.title}
                        </span>
                        <span className="block text-xs text-muted">
                          Set aside on the dream board. Nothing is lost.
                        </span>
                      </span>
                      {toggle}
                    </li>
                  );
                }
                return (
                  <li
                    key={goal.id}
                    className={`card overflow-hidden ${locked ? "opacity-50" : ""}`}
                  >
                    <p className="flex items-center gap-2.5 px-4 pt-2.5 font-semibold">
                      <span
                        aria-hidden
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ background: goal.color }}
                      />
                      <span className="min-w-0 flex-1 truncate">{goal.title}</span>
                      {toggle}
                    </p>
                    <ul className="mt-1.5">
                      {goal.steps
                        // The first three, and any already chosen further down:
                        // a commitment must never be on the week unseen.
                        .filter((item, index) => index < 3 || chosen.includes(item.id))
                        .map((item) => {
                          const on = chosen.includes(item.id);
                          return (
                            <li key={item.id}>
                              <button
                                type="button"
                                disabled={locked}
                                aria-pressed={on}
                                onClick={() => pick(goal, item.id)}
                                className="pressable flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left"
                              >
                                <Mark done={on} />
                                <span className="min-w-0 flex-1 text-sm text-pretty">
                                  {item.title}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                    </ul>
                    <div className="p-2.5 pt-1">
                      <input
                        value={written[goal.id] ?? ""}
                        disabled={locked}
                        onChange={(event) => {
                          const title = event.target.value;
                          setWritten((current) => ({ ...current, [goal.id]: title }));
                          // Writing one replaces a pick for the same goal.
                          if (title.trim() && mine) {
                            setChosen(
                              chosen.filter((id) => !goal.steps.some((item) => item.id === id)),
                            );
                          }
                        }}
                        placeholder={
                          goal.steps.length > 0
                            ? "Or write this week's step"
                            : "Write its next step"
                        }
                        aria-label={`A new step for ${goal.title}`}
                        enterKeyHint="done"
                        className="min-h-11 w-full rounded-2xl bg-surface-sunk px-3.5 outline-none placeholder:italic placeholder:text-muted focus:ring-2 focus:ring-accent"
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}

      {/* Always in reach: the way on stays at the foot of the screen however
          long the step is. */}
      <div
        className="nav-foot sticky bottom-0 z-10 -mx-4 mt-6 flex gap-2.5 px-4 pt-3"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.75rem)" }}
      >
        {step > 0 ? (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className={`${QUIET_BUTTON} !mt-0 !w-auto shrink-0 px-6`}
          >
            Back
          </button>
        ) : null}
        <button type="submit" className={PRIMARY_BUTTON}>
          {last ? (closedOut ? "Update the review" : "Close the week") : "Next"}
        </button>
      </div>
    </form>
  );
}

function Mark({ done }: { done: boolean }) {
  return (
    <span
      aria-hidden
      className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors ${
        done ? "bg-good text-(--background)" : "ring-2 ring-inset ring-hairline"
      }`}
    >
      {done ? (
        <svg
          viewBox="0 0 24 24"
          className="h-3.5 w-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12.5l4.500 4.500L19 7.500" />
        </svg>
      ) : null}
    </span>
  );
}
