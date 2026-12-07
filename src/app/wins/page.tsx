import Link from "next/link";

import { EmptyState, Screen } from "@/components/screen";
import {
  MilestoneRail,
  ResurfacedWin,
  StreakHero,
  WinItem,
  WinRibbon,
  WinSources,
} from "@/components/win-stats";
import { formatDay, getTimezone, todayIn } from "@/lib/dates";
import { getCategories, getWins, summariseWins } from "@/lib/queries";

/**
 * The whole picture. Today is where wins are written; this is where they are
 * read back, and it exists for the days when life does not feel good and the
 * record says otherwise.
 */
export default async function WinsPage() {
  const timeZone = await getTimezone();
  const today = todayIn(timeZone);
  const [wins, categories] = await Promise.all([getWins(), getCategories()]);
  const stats = summariseWins(wins, today, categories);

  // Grouped by day so the list reads as a diary rather than a feed.
  const days = new Map<string, typeof stats.recent>();
  for (const win of stats.recent) {
    days.set(win.on, [...(days.get(win.on) ?? []), win]);
  }

  return (
    <Screen eyebrow="Winning streak" title="How good it actually is.">
      <div className="rounded-2xl border border-border bg-surface px-5 py-5">
        <StreakHero stats={stats} />
      </div>

      {stats.total === 0 ? (
        <>
          <div className="mt-5">
            <EmptyState
              title="Nothing written down yet"
              body="Open Today and add one good thing. Not a goal and not a task — a moment worth keeping."
            />
          </div>
          <p className="mt-5 px-1 text-sm text-muted text-pretty">
            The idea, from Charlie Rocket: you are already on a winning streak, and the work is
            noticing it. Write the wins down each day and you start seeing more of them, which is
            most of the trick.
          </p>
          <Link
            href="/today"
            className="mt-5 flex min-h-12 items-center justify-center rounded-2xl border border-border bg-surface text-sm"
          >
            Start it on Today
          </Link>
        </>
      ) : (
        <>
          <Section title="The ladder">
            <MilestoneRail stats={stats} />
          </Section>

          {stats.resurfaced ? (
            <Section title="From the pile">
              <ResurfacedWin win={stats.resurfaced} today={today} />
            </Section>
          ) : null}

          <Section title="The shape of it">
            <WinRibbon stats={stats} today={today} />
          </Section>

          {stats.sources.length >= 2 ? (
            <Section title="Where the good comes from">
              <WinSources stats={stats} />
            </Section>
          ) : null}

          <Section
            title="Every one of them"
            note={`${stats.last30} in the last 30 days${
              stats.prior30 > 0 ? `, ${stats.prior30} the month before` : ""
            }`}
          >
            <div className="space-y-5">
              {[...days.entries()].map(([day, items]) => (
                <div key={day}>
                  <h3 className="mb-1.5 px-1 text-[11px] uppercase tracking-[0.16em] text-muted">
                    {day === today ? "Today" : formatDay(day)}
                  </h3>
                  <ul className="space-y-1.5">
                    {items.map((win) => (
                      <WinItem key={win.id} win={win} today={today} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            {stats.total > stats.recent.length ? (
              <p className="mt-4 px-1 text-xs text-muted">
                Showing the last {stats.recent.length} of {stats.total}.
              </p>
            ) : null}
          </Section>
        </>
      )}
    </Screen>
  );
}

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-7">
      <h2 className="mb-2.5 px-1 text-[11px] uppercase tracking-[0.16em] text-muted">{title}</h2>
      {note ? <p className="-mt-1.5 mb-2.5 px-1 text-xs text-muted text-pretty">{note}</p> : null}
      {children}
    </section>
  );
}
