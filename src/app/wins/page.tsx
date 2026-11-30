import { BreadthBar } from "@/components/momentum";
import Image from "next/image";
import Link from "next/link";

import { ConfirmButton } from "@/components/confirm-button";
import {
  CategorySelect,
  Field,
  INPUT_CLASS,
  LABEL_CLASS,
  PRIMARY_BUTTON,
} from "@/components/fields";
import { MilestoneWatcher } from "@/components/milestone-watcher";
import { PhotoView } from "@/components/photo-view";
import { PhotoStrip } from "@/components/proof";
import { ProofPhotoButton } from "@/components/proof-photo";
import { Heatmap, LevelCard, Milestones, RunTiles } from "@/components/scoreboard";
import { EmptyState, Screen, Section } from "@/components/screen";
import { Sheet } from "@/components/sheet";
import { deleteEvidenceEntry, updateEvidenceEntry } from "@/lib/actions";
import { areaIcon } from "@/lib/area-icon";
import { categoryColor } from "@/lib/category-color";
import { daysBetween, formatDay, getTimezone, recentDays, todayIn } from "@/lib/dates";
import { nextUp } from "@/lib/milestones";
import type { CategoryRow } from "@/lib/database.types";
import { getCategories, getEvidence, summariseEvidence, type EvidenceEntry } from "@/lib/queries";
import { getScoreboard } from "@/lib/scoreboard";

/** How many recent wins are listed. The counts above are never capped. */
const LISTED = 40;

export default async function WinsPage({ searchParams }: PageProps<"/wins">) {
  const params = await searchParams;
  // Highlights are what you finished and what you wrote down. The daily
  // ticks are counted above and drawn in the heatmap; listing eleven of them
  // a day buries the things worth reading back.
  const everything = params.show === "all";
  const asked = Number(typeof params.n === "string" ? params.n : "");
  const listed = Number.isFinite(asked) && asked > 0 ? Math.min(asked, 2000) : LISTED;

  const timeZone = await getTimezone();
  const today = todayIn(timeZone);
  // Two reads of the record. Highlights are everything finished or written
  // down, however far back. The recent list of every tick is capped — there
  // are too many to carry, and the counts above already include them all.
  const [entries, highlights, board, categories] = await Promise.all([
    getEvidence(timeZone, 400),
    getEvidence(timeZone, 0, { highlightsOnly: true }),
    getScoreboard(timeZone),
    getCategories(),
  ]);
  // Photos and the remembered win are drawn from the highlights, so an older
  // one is never out of reach because of how many ticks came after it.
  const stats = summariseEvidence(highlights, today);

  const last30 = new Set(recentDays(today, 30));
  const recent30 = entries.filter((entry) => last30.has(entry.on));
  const areas = new Set(recent30.map((entry) => entry.categoryName ?? "Uncategorised")).size;

  // Newest first, bucketed by the day they happened.
  const byDay = new Map<string, EvidenceEntry[]>();
  const pool = everything ? entries : highlights;
  for (const entry of pool.slice(0, listed)) {
    byDay.set(entry.on, [...(byDay.get(entry.on) ?? []), entry]);
  }
  const listHref = (show: boolean, count: number) => {
    const query = new URLSearchParams();
    if (show) query.set("show", "all");
    if (count !== LISTED) query.set("n", String(count));
    const text = query.toString();
    return text ? `/wins?${text}` : "/wins";
  };

  const earned = board.milestones.filter((milestone) => milestone.earned).reverse();

  return (
    <Screen title="Wins">
      <LevelCard
        wins={board.wins}
        level={board.level}
        last30={board.last30}
        prior30={board.prior30}
      />
      <RunTiles momentum={board.momentum} />
      <MilestoneWatcher
        level={board.level.level}
        earned={board.milestones
          .filter((milestone) => milestone.earned)
          .map((milestone) => ({
            key: milestone.key,
            title: milestone.title,
            detail: milestone.detail,
          }))}
      />

      <Section title="Last 17 weeks">
        <Heatmap heat={board.heat} />
      </Section>

      <Section title="Milestones" aside={`${earned.length} of ${board.milestones.length}`}>
        <Milestones earned={earned} next={nextUp(board.milestones)} />
      </Section>

      <PhotoStrip entries={stats.withPhotos} />

      {/* The long view: the same record, read as a year. */}
      <Link
        href="/wins/year"
        className="card pressable mt-4 flex min-h-16 items-center gap-3.5 px-4 py-3"
      >
        <span
          aria-hidden
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl font-display text-sm font-bold text-white"
          style={{ background: "linear-gradient(135deg, var(--cat-5), var(--cat-5-b))" }}
        >
          {today.slice(2, 4)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium leading-tight">The year so far</span>
          <span className="mt-0.5 block text-sm text-muted">
            What {today.slice(0, 4)} has been made of, month by month
          </span>
        </span>
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 shrink-0 text-muted"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M9 5l7 7-7 7" />
        </svg>
      </Link>

      {/* One thing from further back, handed to you rather than waiting to
          be scrolled to. */}
      {stats.resurfaced ? (
        <Section title="Remember this">
          <Resurfaced entry={stats.resurfaced} today={today} />
        </Section>
      ) : null}

      {recent30.length > 0 ? (
        <Section title="Where it came from" aside="30 days">
          <div className="card p-4">
            <BreadthBar
              entries={recent30}
              label={`${recent30.length} wins across ${areas} ${areas === 1 ? "part" : "parts"} of your life.`}
            />
          </div>
        </Section>
      ) : null}

      <Section title="The record">
        {entries.length > 0 ? (
          <nav
            aria-label="What to list"
            className="mb-3 flex gap-1 rounded-2xl bg-surface-sunk p-1"
          >
            {[
              { label: "Highlights", on: !everything, href: listHref(false, LISTED) },
              { label: "Everything", on: everything, href: listHref(true, LISTED) },
            ].map((tab) => (
              <Link
                key={tab.label}
                href={tab.href}
                scroll={false}
                aria-current={tab.on ? "true" : undefined}
                className={`grid min-h-10 flex-1 place-items-center rounded-xl text-sm font-semibold ${
                  tab.on ? "bg-surface-raised text-foreground shadow-card" : "text-muted"
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
        ) : null}
        {entries.length === 0 ? (
          <EmptyState
            title="Nothing stacked yet"
            body="Tick something on Today, finish a step, or add a win with the plus. Every one lands here."
          />
        ) : (
          <div className="space-y-4">
            {[...byDay.entries()].map(([day, list]) => (
              <div key={day}>
                <h3 className="eyebrow mb-1.5 px-1">{relativeDay(day, today)}</h3>
                <ul className="card divide-y divide-hairline overflow-hidden">
                  {list.map((entry) => (
                    <WinRow key={entry.id} entry={entry} categories={categories} today={today} />
                  ))}
                </ul>
              </div>
            ))}
            {pool.length > listed ? (
              <Link
                href={listHref(everything, listed + LISTED)}
                scroll={false}
                className="pressable flex min-h-12 items-center justify-center rounded-2xl bg-surface-sunk text-[15px] font-medium"
              >
                Show earlier
              </Link>
            ) : byDay.size === 0 ? (
              <p className="px-1 text-sm text-muted text-pretty">
                Nothing finished or written down yet. Everything you tick is under Everything.
              </p>
            ) : null}
          </div>
        )}
      </Section>
    </Screen>
  );
}

function relativeDay(day: string, today: string): string {
  const ago = daysBetween(day, today);
  if (ago === 0) return "Today";
  if (ago === 1) return "Yesterday";
  return formatDay(day);
}

const KIND_LABEL: Record<EvidenceEntry["kind"], string> = {
  finished: "Finished",
  logged: "Floor",
  habit: "Habit",
  added: "Win",
};

function WinRow({
  entry,
  categories,
  today,
}: {
  entry: EvidenceEntry;
  categories: CategoryRow[];
  today: string;
}) {
  const face = (
    <>
      {entry.imageUrl ? (
        <Image
          src={entry.imageUrl}
          alt=""
          width={96}
          height={96}
          sizes="48px"
          className="h-12 w-12 shrink-0 rounded-2xl object-cover"
        />
      ) : (
        <span
          aria-hidden
          className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl"
          style={{
            background: `color-mix(in srgb, ${categoryColor(entry.categorySlot)} 18%, transparent)`,
          }}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke={categoryColor(entry.categorySlot)}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={areaIcon(entry.categoryName)} />
          </svg>
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-medium leading-snug text-pretty">
          {entry.title}
        </span>
        <span className="mt-0.5 block truncate text-[13px] text-muted">
          {[KIND_LABEL[entry.kind], entry.categoryName, entry.note].filter(Boolean).join(" · ")}
        </span>
      </span>
    </>
  );

  // A ticked day is a fact with nothing to edit. A finished goal or a win
  // written by hand can carry a photo, and the hand-written one can be
  // corrected — so those open a sheet, and everything about them is in it.
  if (!entry.photoTarget) {
    return <li className="flex items-center gap-3 px-4 py-2.5">{face}</li>;
  }

  const entryId = entry.id.replace("added:", "");

  return (
    <li>
      <Sheet
        title={entry.kind === "added" ? "Win" : "Finished"}
        triggerLabel={`Open ${entry.title}`}
        triggerClassName="pressable flex w-full items-center gap-3 px-4 py-2.5 text-left"
        trigger={
          <>
            {face}
            {entry.imageUrl ? null : (
              <svg
                viewBox="0 0 24 24"
                className="h-[18px] w-[18px] shrink-0 text-muted/70"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <circle cx="12" cy="12.5" r="3.5" />
              </svg>
            )}
          </>
        }
      >
        <div className="space-y-4 pb-2">
          {entry.imageUrl ? (
            <PhotoView
              src={entry.imageUrl}
              title={entry.title}
              width={900}
              height={675}
              sizes="(max-width: 42rem) 100vw, 42rem"
              className="aspect-[4/3] w-full rounded-3xl"
            />
          ) : null}
          <ProofPhotoButton
            target={entry.photoTarget.target}
            id={entry.photoTarget.id}
            hasPhoto={entry.imageUrl !== null}
            label="Add the photo"
          />

          {entry.kind === "added" ? (
            <>
              <form action={updateEvidenceEntry.bind(null, entryId)} className="space-y-3">
                <Field name="title" label="What you did" defaultValue={entry.title} required />
                <Field name="note" label="Note" defaultValue={entry.note ?? ""} />
                <div className="grid grid-cols-2 gap-2">
                  <CategorySelect categories={categories} defaultValue={entry.categoryId ?? ""} />
                  <label className="block">
                    <span className={LABEL_CLASS}>When</span>
                    <input
                      type="date"
                      name="happened_on"
                      defaultValue={entry.on}
                      max={today}
                      className={INPUT_CLASS}
                    />
                  </label>
                </div>
                <button type="submit" data-sheet-close className={PRIMARY_BUTTON}>
                  Save
                </button>
              </form>
              <form action={deleteEvidenceEntry.bind(null, entryId)} className="text-center">
                <ConfirmButton
                  data-sheet-close
                  className="pressable min-h-11 px-3 text-[15px] font-medium text-muted"
                >
                  Remove this win
                </ConfirmButton>
              </form>
            </>
          ) : (
            <p className="text-[15px] text-muted text-pretty">
              <span className="font-medium text-foreground">{entry.title}</span> —{" "}
              {formatDay(entry.on)}
              {entry.categoryName ? ` · ${entry.categoryName}` : ""}.
            </p>
          )}
        </div>
      </Sheet>
    </li>
  );
}

function Resurfaced({ entry, today }: { entry: EvidenceEntry; today: string }) {
  const ago = daysBetween(entry.on, today);
  return (
    <div className="card overflow-hidden">
      {entry.imageUrl ? (
        <PhotoView
          src={entry.imageUrl}
          title={entry.title}
          width={900}
          height={600}
          sizes="(max-width: 42rem) 100vw, 42rem"
          className="aspect-[3/2] w-full"
        />
      ) : null}
      <div className="flex items-center gap-3 px-4 py-3.5">
        <span
          aria-hidden
          className="h-9 w-1.5 shrink-0 rounded-full"
          style={{ background: categoryColor(entry.categorySlot) }}
        />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg font-semibold leading-tight text-pretty">
            {entry.title}
          </span>
          <span className="mt-0.5 block text-[13px] text-muted">
            {ago} days ago{entry.categoryName ? ` · ${entry.categoryName}` : ""}
          </span>
        </span>
      </div>
    </div>
  );
}
