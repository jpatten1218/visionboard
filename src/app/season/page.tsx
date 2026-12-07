import Link from "next/link";
import { redirect } from "next/navigation";

import { ConfirmButton } from "@/components/confirm-button";
import { QUIET_BUTTON } from "@/components/fields";
import { MeasureBadge, GoalCover } from "@/components/goal-cover";
import { Screen, Section } from "@/components/screen";
import { SeasonTrack, StartSeasonForm } from "@/components/season-card";
import { Sheet } from "@/components/sheet";
import { startSeason } from "@/lib/actions";
import { formatDay, getTimezone } from "@/lib/dates";
import { getPyramid } from "@/lib/queries";
import { getSeasonReport } from "@/lib/scoreboard";
import { SEASON_WEEKS } from "@/lib/season";

/**
 * The season: what these twelve weeks have held, and — once they are over —
 * the look back and the choice. Every number is read from the record; none
 * of it is a grade.
 */
export default async function SeasonPage() {
  const timeZone = await getTimezone();
  const [report, focus] = await Promise.all([getSeasonReport(timeZone), getPyramid(timeZone)]);
  if (!report) redirect("/vision");

  const { season, standing } = report;
  // Only what there is something to say about: a figure at zero is left out.
  const figures = [
    { label: report.wins === 1 ? "win" : "wins", value: report.wins },
    { label: "days shown up", value: report.daysShownUp },
    {
      label: report.reviewsClosed === 1 ? "week closed" : "weeks closed",
      value: report.reviewsClosed,
    },
  ].filter((figure) => figure.value > 0);

  return (
    <Screen
      title={standing.over ? "Season complete" : `Week ${standing.week} of ${SEASON_WEEKS}`}
      eyebrow={`${formatDay(season.start)} – ${formatDay(standing.end)}`}
      back={{ href: "/vision", label: "Vision" }}
    >
      <section className="card p-5" aria-label="The season so far">
        {season.name ? (
          <p className="mb-3 font-display text-lg font-semibold text-pretty">{season.name}</p>
        ) : null}
        <SeasonTrack standing={standing} weeks={report.weeks} />
        <p className="mt-3 text-xs text-muted">
          {standing.over
            ? "Twelve weeks, done. Whatever they held is yours to keep."
            : `${standing.daysLeft} ${standing.daysLeft === 1 ? "day" : "days"} left. Closing a week stamps it.`}
          {standing.midway ? " Halfway: still the right three?" : ""}
        </p>
        <dl className="mt-4 flex gap-2 text-center empty:hidden">
          {figures.map((figure) => (
            <div key={figure.label} className="flex-1 rounded-2xl bg-surface-sunk px-2 py-2.5">
              <dd className="font-display text-xl font-bold tabular-nums">{figure.value}</dd>
              <dt className="mt-0.5 text-2xs font-medium text-muted">{figure.label}</dt>
            </div>
          ))}
        </dl>
        {report.commitmentsMade > 0 ? (
          <p className="mt-3 text-sm text-pretty">
            <strong className="font-semibold">
              {report.commitmentsKept} of {report.commitmentsMade}
            </strong>{" "}
            <span className="text-muted">weekly commitments done.</span>
          </p>
        ) : null}
      </section>

      {report.finished.length > 0 ? (
        <Section title="Finished this season" aside={`${report.finished.length}`}>
          <ul className="card divide-y divide-hairline">
            {report.finished.map((title) => (
              <li key={title} className="flex items-center gap-3 px-4 py-3">
                <span
                  aria-hidden
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-good text-(--background)"
                >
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
                </span>
                <span className="min-w-0 flex-1 text-base font-medium text-pretty">{title}</span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Section title={standing.over ? "Choose again" : "In focus this season"}>
        {standing.over ? (
          <p className="mb-2.5 px-1 text-sm text-muted text-pretty">
            For each one: keep it, make it smaller, or set it aside. Open a goal to decide.
          </p>
        ) : null}
        {focus.length === 0 ? (
          <p className="card px-4 py-3.5 text-sm text-muted text-pretty">
            Nothing is in focus. Bring a goal in from the dream board.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-2.5">
            {focus.map((goal) => {
              const total = goal.children.length;
              const done = goal.children.filter((step) => step.status === "done").length;
              return (
                <li key={goal.id}>
                  <Link href={`/goal/${goal.id}`} className="pressable block">
                    <GoalCover
                      seed={goal.id}
                      imageUrl={goal.imageUrl}
                      slot={goal.category?.color_slot}
                      area={goal.category?.name}
                      sizes="(max-width: 42rem) 50vw, 21rem"
                      className="aspect-[5/6] rounded-3xl"
                    >
                      <span className="flex h-full flex-col justify-between p-3">
                        <span className="self-end">
                          {goal.measure ? (
                            <MeasureBadge measure={goal.measure} />
                          ) : total > 0 ? (
                            <span className="rounded-full bg-black/35 px-2.5 py-1 text-2xs font-semibold text-white backdrop-blur-md">
                              {done}/{total} steps
                            </span>
                          ) : null}
                        </span>
                        <span className="font-display text-lg font-bold leading-[1.12] text-white text-balance">
                          {goal.title}
                        </span>
                      </span>
                    </GoalCover>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <div className="mt-6">
        {standing.over ? (
          <Sheet
            title="The next twelve weeks"
            triggerClassName={QUIET_BUTTON}
            trigger="Start the next twelve weeks"
          >
            <StartSeasonForm again />
          </Sheet>
        ) : (
          <form action={startSeason} className="text-center">
            <input type="hidden" name="season_name" value={season.name ?? ""} />
            <ConfirmButton
              confirm="Tap again to restart"
              className="pressable min-h-11 px-3 text-sm text-muted underline decoration-muted/40"
            >
              Start the twelve weeks over from this Monday
            </ConfirmButton>
          </form>
        )}
      </div>

      {report.past.length > 0 ? (
        <Section title="Earlier seasons">
          <ul className="card divide-y divide-hairline">
            {report.past.map((past, index) => (
              <li key={`${past.start}-${index}`} className="px-4 py-3">
                <p className="font-medium">
                  {past.name ?? "Season"}{" "}
                  <span className="font-normal text-muted">
                    · {formatDay(past.start)} – {formatDay(past.end)}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-muted text-pretty">
                  {past.wins} wins · {past.daysShownUp} days shown up
                  {past.commitmentsMade > 0
                    ? ` · ${past.commitmentsKept}/${past.commitmentsMade} commitments`
                    : ""}
                  {past.finished.length > 0 ? ` · finished ${past.finished.join(", ")}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </Screen>
  );
}
