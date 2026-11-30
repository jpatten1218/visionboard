import Link from "next/link";

import { INPUT_CLASS, LABEL_CLASS, PRIMARY_BUTTON, QUIET_BUTTON } from "@/components/fields";
import { ReviewFlow } from "@/components/review-flow";
import { Screen, Section } from "@/components/screen";
import { ShareWeek } from "@/components/share-week";
import { Sheet } from "@/components/sheet";
import { saveWeekPartner } from "@/lib/actions";
import { categoryColor } from "@/lib/category-color";
import { daysBetween, getTimezone, todayIn } from "@/lib/dates";
import { areaIcon } from "@/lib/area-icon";
import { getCategories, getEvidence, getJournal, getPyramid } from "@/lib/queries";
import { PARTNER_NAME_KEY, PARTNER_PHONE_KEY } from "@/lib/workbook";
import { EXECUTING_AT, IN_THE_GAME_AT, getWeekReview, type WeekReview } from "@/lib/scoreboard";

/** An area with no win for this long is worth a look. */
const QUIET_WEEKS = 8;

const short = (isoDate: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(
    new Date(`${isoDate}T12:00:00Z`),
  );

const letter = (isoDate: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "narrow" }).format(
    new Date(`${isoDate}T12:00:00Z`),
  );

function verdict(week: WeekReview): { label: string; tone: string; line: string } {
  if (week.score === null) {
    return {
      label: "Nothing asked",
      tone: "bg-surface-sunk text-muted",
      line: "Set a floor and next week has a score.",
    };
  }
  if (week.score >= EXECUTING_AT) {
    return {
      label: "Executing",
      tone: "bg-good-soft text-good",
      line: "This is what a week that works looks like. Notice what made it easy.",
    };
  }
  if (week.score >= IN_THE_GAME_AT) {
    return {
      label: "In the game",
      tone: "bg-accent-soft text-accent",
      line: "Not perfect, and still moving. That is the whole method.",
    };
  }
  return {
    label: "Still standing",
    tone: "bg-surface-sunk text-foreground",
    line: `${week.score}% happened. Celebrate it, then aim for ${Math.min(100, week.score + 5)}%.`,
  };
}

/**
 * The weekly review. About five minutes, in a fixed order: the score, the
 * win, what got in the way and the plan for it, then up to three commitments
 * for the week ahead. An open week is the four-step flow; a closed one is its
 * summary, with the way back in to change it.
 */
export default async function ReviewPage({ searchParams }: PageProps<"/review">) {
  const params = await searchParams;
  const timeZone = await getTimezone();
  const [fresh, focus, categories, evidence, journal] = await Promise.all([
    getWeekReview(timeZone, typeof params.week === "string" ? params.week : undefined),
    getPyramid(timeZone),
    getCategories(),
    getEvidence(timeZone, 1000),
    getJournal(),
  ]);
  const partner = {
    name: journal.get(PARTNER_NAME_KEY) ?? "",
    phone: journal.get(PARTNER_PHONE_KEY) ?? "",
  };

  const closedOut = fresh.review !== null;
  // A closed week keeps the score it was closed on. The live figure is
  // recounted against today's setup, so letting an item go in the review
  // would otherwise rewrite a week that has already been signed off.
  const week =
    closedOut && fresh.review!.consistency_pct !== null
      ? { ...fresh, score: fresh.review!.consistency_pct }
      : fresh;
  const editing = !closedOut || params.edit === "1";
  // Reviewed on Monday for the week just gone: the plan is for the week
  // already under way.
  const underway = week.planWeek <= todayIn(timeZone);

  const goals = focus.map((goal) => ({
    id: goal.id,
    title: goal.title,
    color: categoryColor(goal.category?.color_slot),
    steps: goal.children
      .filter((step) => step.status === "active")
      .sort((a, b) => (a.target_on ?? "9999").localeCompare(b.target_on ?? "9999"))
      .map((step) => ({ id: step.id, title: step.title })),
  }));
  // Every step under a goal in focus, finished or not, so a commitment
  // already kept still shows where it belongs.
  const home = new Map(
    focus.flatMap((goal) =>
      goal.children
        .flatMap((step) => [step, ...step.children])
        .map((step) => [
          step.id,
          { goal: goal.title, color: categoryColor(goal.category?.color_slot) },
        ]),
    ),
  );
  const committed = week.planned.map((step) => ({
    ...step,
    goal: home.get(step.id)?.goal ?? "",
    color: home.get(step.id)?.color ?? "var(--color-muted)",
  }));
  const offered = new Set(goals.flatMap((goal) => goal.steps.map((step) => step.id)));

  return (
    <Screen
      bare
      title="Weekly review"
      eyebrow={`${short(week.weekStart)} – ${short(week.weekEnd)}`}
      back={{ href: "/more", label: "More" }}
    >
      {editing ? (
        <ReviewFlow
          weekStart={week.weekStart}
          score={week.score}
          highlights={week.highlights}
          kept={week.kept}
          goals={goals}
          // Only what can be seen and unticked here; a commitment already
          // kept is counted, not offered again.
          planned={week.planned
            .filter((step) => !step.done && offered.has(step.id))
            .map((step) => step.id)}
          keptAlready={week.planned.filter((step) => step.done).length}
          slipping={week.slipping}
          initial={{
            win: week.review?.biggest_win ?? "",
            lesson: week.review?.lesson ?? "",
            plan: week.review?.next_change ?? "",
          }}
          closedOut={closedOut}
          underway={underway}
        >
          <ScoreCard week={week} />
        </ReviewFlow>
      ) : (
        <Summary
          week={week}
          committed={committed}
          partner={partner}
          quiet={quietAreas(categories, evidence, todayIn(timeZone))}
        />
      )}

      {week.past.length > 0 && !(editing && closedOut) ? (
        <Section title="Earlier weeks">
          <ul className="card divide-y divide-hairline">
            {week.past.map((row) => (
              <li key={row.id}>
                <Link href={`/review?week=${row.week_start}`} className="pressable block px-4 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium">Week of {short(row.week_start)}</span>
                    {row.consistency_pct !== null ? (
                      <span className="font-display font-semibold tabular-nums text-muted">
                        {row.consistency_pct}%
                      </span>
                    ) : null}
                  </div>
                  {(row.biggest_win ?? row.note) ? (
                    <p className="mt-0.5 text-sm text-muted text-pretty">
                      {row.biggest_win ?? row.note}
                    </p>
                  ) : null}
                  {row.next_change ? (
                    <p className="mt-0.5 text-sm text-pretty">→ {row.next_change}</p>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </Screen>
  );
}

/**
 * Life areas with nothing in them for eight weeks. Focus means some areas get
 * less — that is the point of it — but none should sit at zero for long
 * without that being a choice.
 */
function quietAreas(
  categories: Awaited<ReturnType<typeof getCategories>>,
  evidence: Awaited<ReturnType<typeof getEvidence>>,
  today: string,
) {
  const lastWin = new Map<string, string>();
  for (const entry of evidence) {
    if (!entry.categoryName) continue;
    const seen = lastWin.get(entry.categoryName);
    if (!seen || entry.on > seen) lastWin.set(entry.categoryName, entry.on);
  }
  return categories
    .map((category) => {
      const last = lastWin.get(category.name);
      return { category, weeks: last ? Math.floor(daysBetween(last, today) / 7) : null };
    })
    .filter((area) => area.weeks === null || area.weeks >= QUIET_WEEKS);
}

function ScoreCard({ week, frozen = false }: { week: WeekReview; frozen?: boolean }) {
  const call = verdict(week);
  return (
    <section className="card p-5" aria-label="The week in numbers">
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-baseline gap-1">
          <span className="font-display text-[4rem] font-bold leading-none tracking-tight tabular-nums">
            {week.score ?? "–"}
          </span>
          {week.score !== null ? (
            <span className="font-display text-2xl font-bold text-muted">%</span>
          ) : null}
        </p>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${call.tone}`}>
          {call.label}
        </span>
      </div>
      <p className="mt-2 text-sm text-muted text-pretty">{call.line}</p>

      <ul className="mt-4 grid grid-cols-7 gap-1.5">
        {week.days.map((day) => {
          const fraction = day.asked === 0 ? (day.active ? 1 : 0) : day.closed / day.asked;
          return (
            <li key={day.day} className="flex flex-col items-center gap-1.5">
              <span className="relative h-16 w-full overflow-hidden rounded-xl bg-surface-sunk">
                <span
                  className="absolute inset-x-0 bottom-0 rounded-xl bg-good"
                  style={{ height: `${Math.max(fraction * 100, day.active ? 8 : 0)}%` }}
                />
              </span>
              <span className="text-2xs font-semibold text-muted">{letter(day.day)}</span>
            </li>
          );
        })}
      </ul>

      {frozen ? (
        // A closed week keeps the score it was closed on. The counts behind
        // it are recounted as days are filled in, so they are not printed
        // beside a figure they may no longer add up to.
        <p className="mt-3 text-xs font-medium text-muted">Closed on {week.score}%.</p>
      ) : (
        <dl className="mt-4 flex gap-2 text-center">
          <Stat value={`${week.shownUp}/${week.days.length}`} label="days shown up" />
          <Stat value={`${week.closed}/${week.asked}`} label="daily items" />
          {/* A zero is left out rather than shown: the row carries what there
              is something to say about. */}
          {week.winCount > 0 ? (
            <Stat value={String(week.winCount)} label={week.winCount === 1 ? "win" : "wins"} />
          ) : null}
        </dl>
      )}
    </section>
  );
}

/** A closed week: what it came to, what was decided, and who to send it to. */
function Summary({
  week,
  committed,
  partner,
  quiet,
}: {
  week: WeekReview;
  partner: { name: string; phone: string };
  committed: { id: string; title: string; done: boolean; goal: string; color: string }[];
  quiet: ReturnType<typeof quietAreas>;
}) {
  const review = week.review!;
  return (
    <>
      <ScoreCard week={week} frozen={week.review?.consistency_pct != null} />

      <dl className="card mt-3 divide-y divide-hairline">
        <Answer label="Win of the week" value={review.biggest_win} />
        <Answer label="What got in the way" value={review.lesson} />
        <Answer label="When it happens again" value={review.next_change} />
      </dl>

      <Section
        // Named by its dates: on an older review "this week" would be wrong.
        title={`Committed for the week of ${short(week.planWeek)}`}
        aside={`${committed.length}`}
      >
        {committed.length > 0 ? (
          <ul className="card divide-y divide-hairline">
            {committed.map((step) => (
              <li key={step.id} className="px-4 py-3">
                <p
                  className={`text-base font-medium text-pretty ${
                    step.done ? "text-muted line-through decoration-muted/50" : ""
                  }`}
                >
                  {step.title}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                  <span
                    aria-hidden
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ background: step.color }}
                  />
                  <span className="truncate">{step.goal}</span>
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="card px-4 py-3.5 text-sm text-muted text-pretty">
            Nothing committed. A week with one chosen step moves further than a week with a list.
          </p>
        )}
      </Section>

      <p className="mt-5 text-center text-sm font-medium text-good">
        Week closed. Next week starts clean.
      </p>
      <ShareWeek
        name={partner.name || undefined}
        phone={partner.phone || undefined}
        text={[
          `Week of ${short(week.weekStart)}: ${
            week.score === null ? "" : `${week.score}% of my daily list, `
          }showed up ${week.shownUp} of ${week.days.length} days, ${week.winCount} wins.`,
          review.biggest_win ? `Win: ${review.biggest_win}` : null,
          review.next_change ? `Next week: ${review.next_change}` : null,
          committed.length > 0
            ? `Committed to: ${committed.map((step) => step.title).join("; ")}`
            : null,
        ]
          .filter(Boolean)
          .join("\n")}
      />
      {/* Who it goes to, named once. A week reported to a person is kept
          more often than a week reported to no one. */}
      <Sheet
        title="Who gets your week?"
        triggerClassName={`${QUIET_BUTTON} mt-2.5`}
        trigger={partner.name ? `Change who gets it` : "Name the person who gets your week"}
      >
        <form action={saveWeekPartner} className="space-y-3 pb-2">
          <p className="text-sm text-muted text-pretty">
            One person who will ask how it went. Closing a week then opens a message to them,
            already written.
          </p>
          <label className="block">
            <span className={LABEL_CLASS}>Their name</span>
            <input
              name="partner_name"
              defaultValue={partner.name}
              placeholder="Sam"
              autoComplete="off"
              className={INPUT_CLASS}
            />
          </label>
          <label className="block">
            <span className={LABEL_CLASS}>Their mobile number (optional)</span>
            <input
              name="partner_phone"
              type="tel"
              inputMode="tel"
              defaultValue={partner.phone}
              placeholder="+1 555 010 0199"
              autoComplete="off"
              className={INPUT_CLASS}
            />
          </label>
          <p className="px-1 text-xs text-muted text-pretty">
            With a number, the message opens addressed to them. Clear the name to stop.
          </p>
          <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
            Save
          </button>
        </form>
      </Sheet>
      <Link
        href={`/review?week=${week.weekStart}&edit=1`}
        className={`${QUIET_BUTTON} mt-2.5 grid place-items-center`}
      >
        Change the review
      </Link>

      {quiet.length > 0 ? (
        <Section title="Quiet areas">
          <ul className="card divide-y divide-hairline">
            {quiet.map(({ category, weeks }) => (
              <li key={category.id} className="flex items-center gap-3 px-4 py-3">
                <span
                  aria-hidden
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white"
                  style={{
                    background: `linear-gradient(135deg, ${categoryColor(category.color_slot)}, var(--cat-${category.color_slot}-b))`,
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={areaIcon(category.name)} />
                  </svg>
                </span>
                <span className="min-w-0 flex-1 text-base font-medium">{category.name}</span>
                <span className="shrink-0 text-xs text-muted">
                  {weeks === null ? "Nothing yet" : `${weeks} weeks`}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 px-1 text-xs text-muted text-pretty">
            Focus means some areas get less. Decide whether that is a choice — one small win this
            week keeps an area off zero.
          </p>
        </Section>
      ) : null}
    </>
  );
}

function Answer({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="px-4 py-3">
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1 text-base text-pretty">{value}</dd>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex-1 rounded-2xl bg-surface-sunk px-2 py-2.5">
      <dd className="font-display text-xl font-bold tabular-nums">{value}</dd>
      <dt className="mt-0.5 text-2xs font-medium text-muted">{label}</dt>
    </div>
  );
}
