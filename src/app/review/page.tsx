import Link from "next/link";

import { INPUT_CLASS, LABEL_CLASS, PRIMARY_BUTTON } from "@/components/fields";
import { Screen, Section } from "@/components/screen";
import { ShareWeek } from "@/components/share-week";
import { createGoal, saveWeeklyReview } from "@/lib/actions";
import { categoryColor } from "@/lib/category-color";
import { daysBetween, getTimezone, todayIn } from "@/lib/dates";
import { areaIcon } from "@/lib/area-icon";
import { getCategories, getEvidence, getPyramid } from "@/lib/queries";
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
 * The weekly review. Ten minutes, in a fixed order: the score, the wins, what
 * got in the way, and one thing rewritten for next week. Wins come before
 * problems on purpose — a review that opens on what went wrong is one you
 * stop doing.
 */
export default async function ReviewPage({ searchParams }: PageProps<"/review">) {
  const params = await searchParams;
  const timeZone = await getTimezone();
  const [week, focus, categories, evidence] = await Promise.all([
    getWeekReview(timeZone, typeof params.week === "string" ? params.week : undefined),
    getPyramid(timeZone),
    getCategories(),
    getEvidence(timeZone, 1000),
  ]);

  // Life areas with nothing in them for eight weeks. Focus means some areas
  // get less — that is the point of it — but none should sit at zero for
  // long without that being a choice.
  const today = todayIn(timeZone);
  const lastWin = new Map<string, string>();
  for (const entry of evidence) {
    if (!entry.categoryName) continue;
    const seen = lastWin.get(entry.categoryName);
    if (!seen || entry.on > seen) lastWin.set(entry.categoryName, entry.on);
  }
  const quiet = categories
    .map((category) => {
      const last = lastWin.get(category.name);
      return { category, weeks: last ? Math.floor(daysBetween(last, today) / 7) : null };
    })
    .filter((area) => area.weeks === null || area.weeks >= QUIET_WEEKS);
  const call = verdict(week);
  const closedOut = week.review !== null;

  return (
    <Screen
      title="Weekly review"
      eyebrow={`${short(week.weekStart)} – ${short(week.weekEnd)}`}
      back={{ href: "/more", label: "More" }}
    >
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
        <p className="mt-2 text-[15px] text-muted text-pretty">{call.line}</p>

        <ul className="mt-4 grid grid-cols-7 gap-1.5">
          {week.days.map((day) => {
            const fraction = day.asked === 0 ? (day.active ? 1 : 0) : day.closed / day.asked;
            return (
              <li key={day.day} className="flex flex-col items-center gap-1.5">
                <span className="relative h-16 w-full overflow-hidden rounded-xl bg-surface-sunk">
                  <span
                    className="absolute inset-x-0 bottom-0 rounded-xl bg-accent"
                    style={{ height: `${Math.max(fraction * 100, day.active ? 8 : 0)}%` }}
                  />
                </span>
                <span className="text-[11px] font-semibold text-muted">{letter(day.day)}</span>
              </li>
            );
          })}
        </ul>

        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Stat value={`${week.shownUp}/${week.days.length}`} label="days shown up" />
          <Stat value={`${week.closed}/${week.asked}`} label="daily items" />
          <Stat value={String(week.winCount)} label="wins" />
        </dl>
      </section>

      <Section title="1 · Wins first">
        {week.highlights.length > 0 ? (
          <ul className="card mb-3 divide-y divide-hairline">
            {week.highlights.slice(0, 6).map((title, index) => (
              <li key={`${title}-${index}`} className="flex items-center gap-3 px-4 py-2.5">
                <span
                  aria-hidden
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-good-soft text-good"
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
                <span className="min-w-0 flex-1 text-[15px] text-pretty">{title}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <label className="block">
          <span className={LABEL_CLASS}>What was the win of the week?</span>
          <textarea
            form="review"
            name="biggest_win"
            rows={2}
            defaultValue={week.review?.biggest_win ?? ""}
            placeholder="e.g. Got up before the sun five days running."
            className={`${INPUT_CLASS} resize-none py-3 leading-snug`}
          />
        </label>
      </Section>

      <Section title="2 · What got in the way">
        <label className="block">
          <span className={LABEL_CLASS}>Name it plainly. No verdict attached.</span>
          <textarea
            form="review"
            name="lesson"
            rows={2}
            defaultValue={week.review?.lesson ?? ""}
            placeholder="e.g. Travel Thursday and Friday; nothing had a road version."
            className={`${INPUT_CLASS} resize-none py-3 leading-snug`}
          />
        </label>
      </Section>

      <Section title="3 · Next week">
        {focus.length > 0 ? (
          <ul className="mb-3 space-y-2.5">
            {focus.map((goal) => {
              const next = goal.children
                .filter((step) => step.status === "active")
                .sort((a, b) => (a.target_on ?? "9999").localeCompare(b.target_on ?? "9999"))[0];
              return (
                <li key={goal.id} className="card overflow-hidden">
                  <Link
                    href={`/goal/${goal.id}`}
                    className="pressable flex items-center gap-3 px-4 pt-3.5"
                  >
                    <span
                      aria-hidden
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: categoryColor(goal.category?.color_slot) }}
                    />
                    <span className="min-w-0 flex-1 truncate font-semibold">{goal.title}</span>
                  </Link>
                  {next ? (
                    <p className="px-4 pb-3.5 pt-1 text-[15px] text-muted text-pretty">
                      <span className="eyebrow mr-1.5">Next</span>
                      {next.title}
                    </p>
                  ) : (
                    // A goal with no next step will not move next week
                    // either, so the review does not let it stay that way
                    // unnoticed.
                    <form action={createGoal} className="flex items-center gap-2 p-2.5">
                      <input type="hidden" name="tier" value="micro" />
                      <input type="hidden" name="parent_id" value={goal.id} />
                      <input
                        name="title"
                        required
                        enterKeyHint="done"
                        placeholder="No next step yet — what is it?"
                        aria-label={`Next step for ${goal.title}`}
                        className="min-h-11 min-w-0 flex-1 rounded-2xl bg-surface-sunk px-3.5 outline-none placeholder:italic placeholder:text-muted/55 focus:ring-2 focus:ring-accent"
                      />
                      <button
                        type="submit"
                        aria-label="Add step"
                        className="pressable grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent"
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
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}
        <label className="block">
          <span className={LABEL_CLASS}>The one thing I&apos;ll do differently</span>
          <textarea
            form="review"
            name="next_change"
            rows={2}
            defaultValue={week.review?.next_change ?? ""}
            placeholder="e.g. When I travel, the floor is the two-minute version."
            className={`${INPUT_CLASS} resize-none py-3 leading-snug`}
          />
        </label>
      </Section>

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
                <span className="min-w-0 flex-1 text-[16px] font-medium">{category.name}</span>
                <span className="shrink-0 text-[13px] text-muted">
                  {weeks === null ? "Nothing yet" : `${weeks} weeks`}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 px-1 text-[13px] text-muted text-pretty">
            Focus means some areas get less. Decide whether that is a choice — one small win this
            week keeps an area off zero.
          </p>
        </Section>
      ) : null}

      <form id="review" action={saveWeeklyReview} className="mt-6">
        <input type="hidden" name="week_start" value={week.weekStart} />
        <input type="hidden" name="consistency_pct" value={week.score ?? ""} />
        <button type="submit" className={PRIMARY_BUTTON}>
          {closedOut ? "Update the review" : "Close the week"}
        </button>
        {closedOut ? (
          <p className="mt-2.5 text-center text-sm font-medium text-good">
            Week closed. Next week starts clean.
          </p>
        ) : null}
      </form>
      {closedOut ? (
        <ShareWeek
          text={[
            `Week of ${short(week.weekStart)}: ${
              week.score === null ? "" : `${week.score}% of my daily list, `
            }showed up ${week.shownUp} of ${week.days.length} days, ${week.winCount} wins.`,
            week.review?.biggest_win ? `Win: ${week.review.biggest_win}` : null,
            week.review?.next_change ? `Changing: ${week.review.next_change}` : null,
          ]
            .filter(Boolean)
            .join("\n")}
        />
      ) : null}

      {week.past.length > 0 ? (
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

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-surface-sunk px-2 py-2.5">
      <dd className="font-display text-xl font-bold tabular-nums">{value}</dd>
      <dt className="mt-0.5 text-[11px] font-medium text-muted">{label}</dt>
    </div>
  );
}
