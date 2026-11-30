"use client";

import { useState } from "react";

import { AddEvidenceForm } from "@/components/add-evidence-form";
import { CuePicker } from "@/components/cue-picker";
import { DateField } from "@/components/date-field";
import { INPUT_CLASS, LABEL_CLASS, PRIMARY_BUTTON } from "@/components/fields";
import { FrequencyField } from "@/components/habit-form";
import { Sheet } from "@/components/sheet";
import { addAvoidanceItem, addHabit, createGoal } from "@/lib/actions";
import type { CategoryRow } from "@/lib/database.types";

type Kind = "win" | "step" | "daily" | "goal" | "idea";

const KINDS: { key: Kind; label: string; hint: string }[] = [
  { key: "win", label: "Win", hint: "Something you did. It goes on the stack." },
  { key: "step", label: "Step", hint: "The next action on a goal in focus." },
  { key: "daily", label: "Daily", hint: "Something to do every day, or on set days." },
  { key: "goal", label: "Goal", hint: "It waits on the dream board until you weigh it." },
  { key: "idea", label: "Idea", hint: "Park it, so it stops costing you attention." },
];

/**
 * The one place anything is added. Five kinds of thing used to be added from
 * five different screens, each with its own form; the plus beside the tab bar
 * is now the answer to "where do I put this?" whatever "this" is.
 */
export function AddSheet({
  categories,
  goals,
  today,
}: {
  categories: CategoryRow[];
  /** Goals in focus, for attaching a step. */
  goals: { id: string; title: string }[];
  today: string;
}) {
  const [kind, setKind] = useState<Kind>("win");
  const [daily, setDaily] = useState<"floor" | "habit">("floor");
  const hint = KINDS.find((entry) => entry.key === kind)!.hint;

  return (
    <Sheet
      title="Add"
      triggerLabel="Add something"
      triggerClassName="pressable pointer-events-auto grid h-16 w-16 shrink-0 place-items-center rounded-full bg-accent text-accent-fg shadow-float"
      trigger={
        <svg
          viewBox="0 0 24 24"
          className="h-7 w-7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          aria-hidden
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      }
    >
      <div
        role="tablist"
        aria-label="What are you adding?"
        className="flex gap-1 rounded-2xl bg-surface-sunk p-1"
      >
        {KINDS.map((entry) => (
          <button
            key={entry.key}
            type="button"
            role="tab"
            aria-selected={kind === entry.key}
            onClick={() => setKind(entry.key)}
            className={`min-h-10 flex-1 rounded-xl text-sm font-semibold transition-colors ${
              kind === entry.key ? "bg-surface-raised text-foreground shadow-card" : "text-muted"
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>
      <p className="mb-4 mt-2.5 px-1 text-[13px] text-muted">{hint}</p>

      {kind === "win" ? <AddEvidenceForm categories={categories} today={today} /> : null}

      {kind === "step" ? (
        goals.length === 0 ? (
          <p className="pb-4 text-[15px] text-muted text-pretty">
            Steps belong to a goal in focus, and nothing is in focus yet. Add a goal first.
          </p>
        ) : (
          <form action={createGoal} className="space-y-3 pb-2">
            <input type="hidden" name="tier" value="micro" />
            <label className="block">
              <span className={LABEL_CLASS}>Toward</span>
              <select name="parent_id" className={INPUT_CLASS}>
                {goals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title}
                  </option>
                ))}
              </select>
            </label>
            <Input name="title" label="Step" placeholder="Book the campsite" />
            <DateField name="target_on" label="Due (optional)" />
            <label className="flex min-h-12 items-center gap-3 rounded-2xl bg-surface-sunk px-4">
              <input
                type="checkbox"
                name="planned_on"
                value={today}
                className="h-5 w-5 accent-(--accent)"
              />
              <span className="text-[15px]">Put it in today&apos;s Big 3</span>
            </label>
            <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
              Add step
            </button>
          </form>
        )
      ) : null}

      {kind === "daily" ? (
        <div className="pb-2">
          <div className="mb-3 grid grid-cols-2 gap-2">
            <Choice
              active={daily === "floor"}
              onClick={() => setDaily("floor")}
              title="Floor"
              note="Every day, no exceptions"
            />
            <Choice
              active={daily === "habit"}
              onClick={() => setDaily("habit")}
              title="Habit"
              note="Built toward a goal"
            />
          </div>
          {daily === "floor" ? (
            <form action={createGoal} className="space-y-3">
              <input type="hidden" name="tier" value="atomic" />
              <Input name="title" label="Non-negotiable" placeholder="10-minute walk" />
              <CuePicker required />
              <Input
                name="floor"
                label="The bad-day version (optional)"
                placeholder="Shoes on, to the end of the street"
                optional
              />
              <CategoryField categories={categories} />
              <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
                Add to the floor
              </button>
            </form>
          ) : (
            <form action={addHabit} className="space-y-3">
              <Input name="name" label="Habit" placeholder="Strength workout" />
              <CuePicker />
              <FrequencyField />
              <label className="block">
                <span className={LABEL_CLASS}>Toward (optional)</span>
                <select name="goal_id" defaultValue="" className={INPUT_CLASS}>
                  <option value="">No goal yet</option>
                  {goals.map((goal) => (
                    <option key={goal.id} value={goal.id}>
                      {goal.title}
                    </option>
                  ))}
                </select>
              </label>
              <CategoryField categories={categories} />
              <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
                Add habit
              </button>
            </form>
          )}
        </div>
      ) : null}

      {kind === "goal" ? (
        <form action={createGoal} className="space-y-3 pb-2">
          <input type="hidden" name="tier" value="macro" />
          <Input name="title" label="What do you want?" placeholder="Run the canyon with Logan" />
          <CategoryField categories={categories} />
          <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
            Add to the dream board
          </button>
        </form>
      ) : null}

      {kind === "idea" ? (
        <form action={addAvoidanceItem} className="space-y-3 pb-2">
          <Input name="idea" label="The idea" placeholder="Start a podcast" />
          <Input
            name="replaces"
            label="What would it replace? (optional)"
            placeholder="Evenings, and the app build"
            optional
          />
          <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
            Park it
          </button>
        </form>
      ) : null}
    </Sheet>
  );
}

function Input({
  name,
  label,
  placeholder,
  optional,
}: {
  name: string;
  label: string;
  placeholder: string;
  optional?: boolean;
}) {
  return (
    <label className="block">
      <span className={LABEL_CLASS}>{label}</span>
      <input
        name={name}
        required={!optional}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="done"
        className={INPUT_CLASS}
      />
    </label>
  );
}

function CategoryField({ categories }: { categories: CategoryRow[] }) {
  return (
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
  );
}

function Choice({
  active,
  onClick,
  title,
  note,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  note: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`pressable rounded-2xl px-4 py-3 text-left ${
        active ? "bg-accent-soft ring-2 ring-accent" : "bg-surface-sunk"
      }`}
    >
      <span className={`block font-semibold ${active ? "text-accent" : ""}`}>{title}</span>
      <span className="mt-0.5 block text-[13px] leading-tight text-muted">{note}</span>
    </button>
  );
}
