import Link from "next/link";

import { PRIMARY_BUTTON, QUIET_BUTTON } from "@/components/fields";
import { GoalChecks } from "@/components/goal-checks";
import { GoalCover } from "@/components/goal-cover";
import { ReasonTally } from "@/components/goal-state";
import { ParkedSection } from "@/components/parked-section";
import { EmptyState, Screen, Section } from "@/components/screen";
import { Sheet } from "@/components/sheet";
import { createGoal, promoteToFocus, shelveGoal, swapIntoFocus, undropGoal } from "@/lib/actions";
import { categoryColor } from "@/lib/category-color";
import type { CategoryRow, GoalRow } from "@/lib/database.types";
import { formatDay, getTimezone, localDateOf } from "@/lib/dates";
import {
  getAvoidanceBoard,
  getCategories,
  getMacroStages,
  getPyramid,
  type GoalNode,
} from "@/lib/queries";
import { FOCUS_CAP } from "@/lib/workbook";

/**
 * Where goals wait. Capturing is frictionless; committing is a decision —
 * and once focus is full, a trade.
 */
export default async function DreamBoardPage() {
  const timeZone = await getTimezone();
  const [focus, { dreams, shelved, dropped }, parked, categories] = await Promise.all([
    getPyramid(timeZone),
    getMacroStages(),
    getAvoidanceBoard(),
    getCategories(),
  ]);
  const full = focus.length >= FOCUS_CAP;
  const areaOf = (goal: GoalRow) =>
    categories.find((category) => category.id === goal.category_id) ?? null;

  return (
    <Screen title="Dream board" back={{ href: "/vision", label: "Vision" }}>
      {/* Capture first, evaluate later — so the input sits at the top and asks
          for nothing but the idea. */}
      <form action={createGoal} className="card flex items-center gap-2 p-2.5">
        <input type="hidden" name="tier" value="macro" />
        <input
          name="title"
          required
          enterKeyHint="done"
          autoComplete="off"
          placeholder="What else do you want?"
          aria-label="New dream"
          className="min-h-12 min-w-0 flex-1 rounded-2xl bg-surface-sunk px-4 outline-none placeholder:text-muted focus:ring-2 focus:ring-accent"
        />
        <button
          type="submit"
          aria-label="Add dream"
          className="pressable grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent text-accent-fg"
        >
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
        </button>
      </form>

      {/* Focus as the covers that hold it, so "full" is something you can
          see: three places, and what is in each. */}
      <Section title={`${focus.length} in focus`} aside={`room for ${FOCUS_CAP}`}>
        <ul className="grid grid-cols-3 gap-2">
          {focus.map((goal, index) => (
            <li key={goal.id}>
              <Link href={`/goal/${goal.id}`} className="pressable block">
                <GoalCover
                  seed={goal.id}
                  imageUrl={goal.imageUrl}
                  slot={goal.category?.color_slot}
                  area={goal.category?.name}
                  sizes="130px"
                  className={`aspect-square rounded-2xl ${
                    index >= FOCUS_CAP
                      ? "ring-2 ring-foreground/45 ring-offset-2 ring-offset-background"
                      : ""
                  }`}
                >
                  <span className="flex h-full items-end p-2.5">
                    <span className="line-clamp-2 font-display text-[13px] font-bold leading-tight text-white">
                      {goal.title}
                    </span>
                  </span>
                </GoalCover>
              </Link>
            </li>
          ))}
          {/* An open place is drawn, so room reads as room. */}
          {Array.from({ length: Math.max(0, FOCUS_CAP - focus.length) }, (_, index) => (
            <li
              key={`open-${index}`}
              aria-hidden
              className="grid aspect-square place-items-center rounded-2xl border-2 border-dashed border-hairline text-[13px] font-medium text-muted"
            >
              Open
            </li>
          ))}
        </ul>
        {focus.length > FOCUS_CAP ? (
          <p className="mt-2.5 px-1 text-sm text-muted text-pretty">
            That is {focus.length - FOCUS_CAP} more than fits. Halfway on all of them is how none
            get finished — set one aside from its page and the rest speed up.
          </p>
        ) : null}
      </Section>

      <Section title="To weigh" aside={dreams.length > 0 ? `${dreams.length}` : undefined}>
        {dreams.length === 0 ? (
          <EmptyState
            title="Nothing waiting"
            body="Dream freely and unreasonably. Nothing here is a commitment until you move it into focus."
          />
        ) : (
          <ul className="grid grid-cols-2 gap-2.5">
            {dreams.map((goal, index) => (
              <Candidate
                key={goal.id}
                goal={goal}
                area={areaOf(goal)}
                focus={focus}
                full={full}
                wide={dreams.length % 2 === 1 && index === dreams.length - 1}
              />
            ))}
          </ul>
        )}
      </Section>

      {shelved.length > 0 ? (
        <Section title="Set aside" aside={`${shelved.length}`}>
          <ul className="grid grid-cols-2 gap-2.5">
            {shelved.map((goal, index) => (
              <Candidate
                key={goal.id}
                goal={goal}
                area={areaOf(goal)}
                focus={focus}
                full={full}
                shelved
                wide={shelved.length % 2 === 1 && index === shelved.length - 1}
              />
            ))}
          </ul>
        </Section>
      ) : null}

      <ParkedSection board={parked} />

      {dropped.length > 0 ? (
        <Section title="Let go" aside={`${dropped.length}`}>
          <ReasonTally dropped={dropped} />
          <details className="group mt-2.5">
            <summary
              className={`${QUIET_BUTTON} flex cursor-pointer list-none items-center justify-center`}
            >
              <span className="group-open:hidden">Show what you let go</span>
              <span className="hidden group-open:inline">Hide</span>
            </summary>
            <ul className="card mt-2.5 divide-y divide-hairline">
              {dropped.map((goal) => (
                <li key={goal.id} className="px-4 py-3">
                  <p className="font-medium leading-snug text-pretty">{goal.title}</p>
                  <p className="mt-0.5 text-[13px] text-muted text-pretty">
                    {goal.dropped_at ? formatDay(localDateOf(goal.dropped_at, timeZone)) : ""}
                    {goal.dropped_reason ? ` · ${goal.dropped_reason}` : ""}
                  </p>
                  {goal.dropped_note ? (
                    <p className="mt-1.5 text-sm text-pretty">&ldquo;{goal.dropped_note}&rdquo;</p>
                  ) : null}
                  <form action={undropGoal.bind(null, goal.id)} className="mt-1">
                    <button
                      type="submit"
                      className="pressable min-h-9 text-sm font-medium text-accent"
                    >
                      Pick it back up
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </details>
        </Section>
      ) : null}
    </Screen>
  );
}

/**
 * A dream as a tile: a picture and a name. Everything that can be done with
 * it — weigh it, bring it in, set it aside — is one tap away in its sheet,
 * rather than three buttons on every card.
 */
function Candidate({
  goal,
  area,
  focus,
  full,
  shelved,
  wide = false,
}: {
  goal: GoalRow;
  area: CategoryRow | null;
  focus: GoalNode[];
  full: boolean;
  shelved?: boolean;
  /** The odd one out takes its row, so the grid never ends beside a hole. */
  wide?: boolean;
}) {
  const answers = [goal.check_alignment, goal.check_energy, goal.check_impact];
  const answered = answers.filter(Boolean).length;
  const strong = answers.filter((value) => value === "high").length;

  return (
    <li className={wide ? "col-span-2" : ""}>
      <Sheet
        title={goal.title}
        triggerLabel={`Open ${goal.title}`}
        triggerClassName="pressable block w-full text-left"
        trigger={
          <GoalCover
            seed={goal.id}
            // A dream with no life area yet still gets a colour of its own —
            // a board of grey tiles is not much of a dream board.
            slot={area?.color_slot ?? (hueOf(goal.id) % 8) + 1}
            area={area?.name}
            sizes="200px"
            className={`rounded-3xl ${wide ? "aspect-[16/7]" : "aspect-[4/5]"}`}
          >
            <span className="flex h-full flex-col justify-between p-3.5">
              <span className="self-start rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                {shelved ? "Set aside" : answered === 0 ? "Weigh it" : `${strong}/3 strong`}
              </span>
              <span className="font-display text-[17px] font-bold leading-tight text-white text-balance">
                {goal.title}
              </span>
            </span>
          </GoalCover>
        }
      >
        <div className="space-y-5 pb-2">
          <GoalChecks goal={goal} />

          {full ? (
            <div>
              <p className="text-[15px] text-pretty">
                <strong className="font-semibold">Focus is full.</strong> One in, one out — which
                goal makes room?
              </p>
              <ul className="mt-3 space-y-2">
                {focus.map((current) => (
                  <li key={current.id}>
                    <form action={swapIntoFocus.bind(null, goal.id, current.id)}>
                      <button
                        type="submit"
                        data-sheet-close
                        className={`${QUIET_BUTTON} flex items-center gap-3 px-4 text-left`}
                      >
                        <span
                          aria-hidden
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ background: categoryColor(current.category?.color_slot) }}
                        />
                        <span className="min-w-0 flex-1 truncate">Set aside {current.title}</span>
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
              {/* A tool that refuses outright is a tool you route around, so
                  the override exists — small, and worded as what it is. */}
              <form action={promoteToFocus.bind(null, goal.id)} className="mt-2 text-center">
                <button
                  type="submit"
                  data-sheet-close
                  className="pressable min-h-11 px-3 text-sm text-muted underline decoration-muted/40"
                >
                  Add it anyway and carry {focus.length + 1}
                </button>
              </form>
            </div>
          ) : (
            <form action={promoteToFocus.bind(null, goal.id)}>
              <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
                Bring into focus
              </button>
            </form>
          )}

          <div className="flex gap-2">
            {shelved ? null : (
              <form action={shelveGoal.bind(null, goal.id)} className="flex-1">
                <button type="submit" data-sheet-close className={QUIET_BUTTON}>
                  Set aside
                </button>
              </form>
            )}
            <Link
              href={`/goal/${goal.id}`}
              className={`${QUIET_BUTTON} grid flex-1 place-items-center`}
            >
              Open it
            </Link>
          </div>
        </div>
      </Sheet>
    </li>
  );
}

/** A small stable number from an id, to give each dream a colour that stays put. */
function hueOf(id: string): number {
  let sum = 0;
  for (const char of id) sum += char.charCodeAt(0);
  return sum;
}
