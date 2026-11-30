import { EmptyState, Screen, Section } from "@/components/screen";
import { addAvoidanceItem, deleteAvoidanceItem, promoteAvoidanceItem } from "@/lib/actions";
import { formatDay } from "@/lib/dates";
import { getAvoidanceBoard } from "@/lib/queries";

/**
 * The avoidance list. Every shiny idea goes here instead of onto the board —
 * not dead, parked — and one comes off only when a finished goal pays for it.
 */
export default async function ParkedPage() {
  const { items, creditsAvailable, macroGoalsFinished } = await getAvoidanceBoard();
  const parked = items.filter((item) => item.promoted_at === null);
  const promoted = items.filter((item) => item.promoted_at !== null);
  const locked = creditsAvailable < 1;

  return (
    <Screen title="Parked ideas" back={{ href: "/more", label: "More" }}>
      <form action={addAvoidanceItem} className="card flex items-center gap-2 p-2.5">
        <input
          name="idea"
          required
          enterKeyHint="done"
          autoComplete="off"
          placeholder="Park an idea before it costs you"
          aria-label="Park an idea"
          className="min-h-12 min-w-0 flex-1 rounded-2xl bg-surface-sunk px-4 outline-none placeholder:text-muted focus:ring-2 focus:ring-accent"
        />
        <button
          type="submit"
          aria-label="Park it"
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

      <section className="card mt-3 flex items-center gap-4 px-5 py-4" aria-label="Pulls available">
        <span
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-full font-display text-xl font-bold ${
            locked ? "bg-surface-sunk text-muted" : "bg-good-soft text-good"
          }`}
        >
          {creditsAvailable}
        </span>
        <p className="min-w-0 flex-1 text-[15px] leading-snug text-pretty">
          {locked ? (
            <>
              <strong className="font-semibold">Locked.</strong> Finish a goal and one idea can come
              off the list. That is the trade.
            </>
          ) : (
            <>
              <strong className="font-semibold">
                {creditsAvailable} {creditsAvailable === 1 ? "pull" : "pulls"} earned.
              </strong>{" "}
              {macroGoalsFinished} {macroGoalsFinished === 1 ? "goal" : "goals"} finished — pick
              what has waited longest for a reason.
            </>
          )}
        </p>
      </section>

      <Section title="Parked" aside={parked.length > 0 ? `${parked.length}` : undefined}>
        {parked.length === 0 ? (
          <EmptyState
            title="Nothing parked"
            body="The next time a new idea shows up mid-week, put it here instead of on the board."
          />
        ) : (
          <ul className="space-y-2.5">
            {parked.map((item) => (
              <li key={item.id} className="card px-4 py-3.5">
                <p className="font-display text-[17px] font-semibold leading-snug text-pretty">
                  {item.idea}
                </p>
                {item.replaces || item.revisit_on ? (
                  <p className="mt-1 text-[13px] text-muted text-pretty">
                    {[
                      item.replaces ? `Would cost: ${item.replaces}` : null,
                      item.revisit_on ? `Revisit ${formatDay(item.revisit_on)}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                ) : null}
                <div className="mt-3 flex gap-2">
                  <form action={promoteAvoidanceItem.bind(null, item.id)} className="flex-1">
                    <button
                      type="submit"
                      disabled={locked}
                      className="pressable min-h-11 w-full rounded-2xl bg-accent text-sm font-semibold text-accent-fg disabled:bg-surface-sunk disabled:text-muted"
                    >
                      {locked ? "Locked" : "Pull onto the dream board"}
                    </button>
                  </form>
                  <form action={deleteAvoidanceItem.bind(null, item.id)}>
                    <button
                      type="submit"
                      className="pressable min-h-11 rounded-2xl bg-surface-sunk px-4 text-sm font-medium"
                    >
                      Let it go
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {promoted.length > 0 ? (
        <Section title="Earned its place" aside={`${promoted.length}`}>
          <ul className="card divide-y divide-hairline">
            {promoted.map((item) => (
              <li key={item.id} className="px-4 py-3 text-[15px] text-muted">
                {item.idea}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </Screen>
  );
}
