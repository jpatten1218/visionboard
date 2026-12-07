import Link from "next/link";

import { EmptyState, Screen, Section } from "@/components/screen";
import {
  MomentRow,
  ResurfacedMoment,
  StreakHero,
  StreakLadder,
  StreakRibbon,
  StreakSources,
} from "@/components/streak";
import { formatDay, getTimezone, todayIn } from "@/lib/dates";
import { summariseMoments, type Moment } from "@/lib/moments";
import { getCategories, getMoments } from "@/lib/queries";

/** How many are listed. The counts above are never capped. */
const LISTED = 60;

/**
 * The winning streak, read back. Today is where moments are written; this is
 * where you come on the evening that says life is going badly, to be shown
 * the ninety days that disagree.
 */
export default async function StreakPage() {
  const timeZone = await getTimezone();
  const today = todayIn(timeZone);
  const [moments, areas] = await Promise.all([getMoments(), getCategories()]);
  const stats = summariseMoments(moments, today, areas);

  // Bucketed by day, so the list reads as a diary rather than a feed.
  const byDay = new Map<string, Moment[]>();
  for (const moment of stats.recent.slice(0, LISTED)) {
    byDay.set(moment.on, [...(byDay.get(moment.on) ?? []), moment]);
  }

  return (
    <Screen
      back={{ href: "/today", label: "Today" }}
      eyebrow="Winning streak"
      title="How good it actually is."
    >
      <div className="card p-5">
        <StreakHero stats={stats} />
      </div>

      {stats.total === 0 ? (
        <>
          <Section>
            <EmptyState
              title="Nothing written down yet"
              body="Open Today and add one good thing. Not a goal and not a task — a moment worth keeping."
            >
              <Link
                href="/today"
                className="pressable inline-flex min-h-12 items-center rounded-2xl bg-accent px-5 text-sm font-semibold text-accent-fg"
              >
                Start it on Today
              </Link>
            </EmptyState>
          </Section>
          <p className="mt-5 px-1 text-sm text-muted text-pretty">
            The idea, from Charlie Rocket: you are already on a winning streak, and the work is
            noticing it. Write the good things down each day and you start seeing more of them,
            which is most of the trick.
          </p>
        </>
      ) : (
        <>
          <Section title="The ladder">
            <StreakLadder stats={stats} />
          </Section>

          {stats.resurfaced ? (
            <Section title="From the pile">
              <ResurfacedMoment moment={stats.resurfaced} today={today} />
            </Section>
          ) : null}

          <Section title="The shape of it">
            <StreakRibbon stats={stats} today={today} />
          </Section>

          <Section title="Where the good comes from">
            <StreakSources stats={stats} />
          </Section>

          <Section
            title="Every one of them"
            aside={`${stats.last30} in 30 days`}
          >
            <div className="space-y-5">
              {[...byDay.entries()].map(([day, items]) => (
                <div key={day}>
                  <h3 className="eyebrow mb-2">{day === today ? "Today" : formatDay(day)}</h3>
                  <ul className="space-y-2">
                    {items.map((moment) => (
                      <MomentRow key={moment.id} moment={moment} today={today} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            {stats.total > LISTED ? (
              <p className="mt-4 px-1 text-xs text-muted">
                The last {LISTED} of {stats.total}.
              </p>
            ) : null}
          </Section>
        </>
      )}
    </Screen>
  );
}
