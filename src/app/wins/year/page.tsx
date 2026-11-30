import Image from "next/image";
import Link from "next/link";

import { EmptyState, Screen } from "@/components/screen";
import { areaIcon } from "@/lib/area-icon";
import { categoryColor } from "@/lib/category-color";
import { formatMonth, getTimezone, todayIn } from "@/lib/dates";
import { getEvidence, type EvidenceEntry } from "@/lib/queries";
import { getScoreboard } from "@/lib/scoreboard";

const dayOfMonth = (isoDate: string) => Number(isoDate.slice(8));

/**
 * The year so far, as a résumé: what was finished and what was written down,
 * month by month, newest first. The daily ticks are counted but not listed —
 * this is the page for remembering what the year was actually made of.
 */
export default async function YearPage({ searchParams }: PageProps<"/wins/year">) {
  const params = await searchParams;
  const timeZone = await getTimezone();
  const today = todayIn(timeZone);
  const thisYear = today.slice(0, 4);
  const year =
    typeof params.y === "string" && /^\d{4}$/.test(params.y) && params.y <= thisYear
      ? params.y
      : thisYear;

  const [entries, board] = await Promise.all([
    getEvidence(timeZone, 0, { highlightsOnly: true }),
    getScoreboard(timeZone),
  ]);

  const inYear = entries.filter((entry) => entry.on.startsWith(year));
  // Already only what was finished or written down, for the whole record.
  const highlights = inYear;
  const goals = highlights.filter((entry) => entry.tier === "macro").length;
  const photos = highlights.filter((entry) => entry.imageUrl).length;
  const earlier = entries.some((entry) => entry.on < `${year}-01-01`);

  const byMonth = new Map<string, EvidenceEntry[]>();
  for (const entry of highlights) {
    const month = entry.on.slice(0, 7);
    byMonth.set(month, [...(byMonth.get(month) ?? []), entry]);
  }

  return (
    <Screen title={year} eyebrow="The year so far" back={{ href: "/wins", label: "Wins" }}>
      <section className="card grid grid-cols-3 divide-x divide-hairline text-center">
        <Stat value={highlights.length} label="things to remember" />
        <Stat value={goals} label={goals === 1 ? "goal finished" : "goals finished"} />
        <Stat
          value={year === thisYear ? board.momentum.daysBanked : photos}
          label={year === thisYear ? "days shown up, all time" : "with a photo"}
        />
      </section>

      {byMonth.size === 0 ? (
        <div className="mt-6">
          <EmptyState
            title={`Nothing written for ${year} yet`}
            body="Finish a step or stack a win and it shows up here, in the month it happened."
          />
        </div>
      ) : (
        [...byMonth.entries()].map(([month, list]) => (
          <section key={month} className="mt-7">
            <div className="mb-2.5 flex items-baseline justify-between px-1">
              <h2 className="font-display text-lg font-semibold tracking-tight">
                {formatMonth(month).replace(` ${year}`, "")}
              </h2>
              <span className="font-display text-sm font-medium tabular-nums text-muted">
                {list.length}
              </span>
            </div>

            {/* Photos first, large: a month is remembered by its pictures. */}
            {list.some((entry) => entry.imageUrl) ? (
              <ul className="mb-2.5 grid grid-cols-2 gap-2.5">
                {list
                  .filter((entry) => entry.imageUrl)
                  .map((entry, index, photos) => (
                    <li
                      key={entry.id}
                      // An odd one out leads at full width, so the grid never
                      // ends on a tile beside a hole.
                      className={`relative overflow-hidden rounded-3xl bg-surface-sunk ${
                        photos.length % 2 === 1 && index === 0
                          ? "col-span-2 aspect-[16/10]"
                          : "aspect-[4/5]"
                      }`}
                    >
                      <Image
                        src={entry.imageUrl!}
                        alt=""
                        fill
                        sizes="(max-width: 42rem) 100vw, 42rem"
                        className="object-cover"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-3 pb-2.5 pt-10">
                        <span className="block font-display text-[15px] font-bold leading-tight text-white text-balance">
                          {entry.title}
                        </span>
                        <span className="mt-0.5 block text-xs font-medium text-white/75">
                          {dayOfMonth(entry.on)} {formatMonth(month).split(" ")[0].slice(0, 3)}
                        </span>
                      </span>
                    </li>
                  ))}
              </ul>
            ) : null}

            {list.some((entry) => !entry.imageUrl) ? (
              <ul className="card divide-y divide-hairline">
                {list
                  .filter((entry) => !entry.imageUrl)
                  .map((entry) => (
                    <li key={entry.id} className="flex items-center gap-3 px-4 py-2.5">
                      <span className="w-6 shrink-0 text-center font-display text-sm font-semibold tabular-nums text-muted">
                        {dayOfMonth(entry.on)}
                      </span>
                      <svg
                        viewBox="0 0 24 24"
                        className="h-[18px] w-[18px] shrink-0"
                        fill="none"
                        stroke={categoryColor(entry.categorySlot)}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        <path d={areaIcon(entry.categoryName)} />
                      </svg>
                      <span className="min-w-0 flex-1 text-[15px] font-medium leading-snug text-pretty">
                        {entry.title}
                      </span>
                      {entry.tier === "macro" ? (
                        <span className="shrink-0 rounded-full bg-good-soft px-2 py-0.5 text-[11px] font-semibold text-good">
                          Goal
                        </span>
                      ) : null}
                    </li>
                  ))}
              </ul>
            ) : null}
          </section>
        ))
      )}

      {earlier ? (
        <Link
          href={`/wins/year?y=${Number(year) - 1}`}
          className="pressable mt-7 flex min-h-12 items-center justify-center rounded-2xl bg-surface-sunk text-[15px] font-medium"
        >
          {Number(year) - 1}
        </Link>
      ) : null}
    </Screen>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="px-2 py-4">
      <p className="font-display text-[2rem] font-bold leading-none tabular-nums">{value}</p>
      <p className="mx-auto mt-1.5 max-w-[6.5rem] text-[12px] font-medium leading-tight text-muted">
        {label}
      </p>
    </div>
  );
}
