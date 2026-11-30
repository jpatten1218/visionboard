import { AddEvidenceForm } from "@/components/add-evidence-form";
import { BreadthBar } from "@/components/momentum";
import { PhotoView } from "@/components/photo-view";
import { PhotoStrip } from "@/components/proof";
import { ProofPhotoButton } from "@/components/proof-photo";
import { Heatmap, LevelCard, Milestones, RunTiles } from "@/components/scoreboard";
import { EmptyState, Screen, Section } from "@/components/screen";
import { Sheet } from "@/components/sheet";
import { deleteEvidenceEntry } from "@/lib/actions";
import { categoryColor } from "@/lib/category-color";
import { daysBetween, formatDay, getTimezone, recentDays, todayIn } from "@/lib/dates";
import { nextUp } from "@/lib/milestones";
import { getCategories, getEvidence, summariseEvidence, type EvidenceEntry } from "@/lib/queries";
import { getScoreboard } from "@/lib/scoreboard";

/** How many recent wins are listed. The counts above are never capped. */
const LISTED = 40;

export default async function WinsPage() {
  const timeZone = await getTimezone();
  const today = todayIn(timeZone);
  const [entries, categories, board] = await Promise.all([
    getEvidence(timeZone, 400),
    getCategories(),
    getScoreboard(timeZone),
  ]);
  const stats = summariseEvidence(entries, today);

  const last30 = new Set(recentDays(today, 30));
  const recent30 = entries.filter((entry) => last30.has(entry.on));
  const areas = new Set(recent30.map((entry) => entry.categoryName ?? "Uncategorised")).size;

  // Newest first, bucketed by the day they happened.
  const byDay = new Map<string, EvidenceEntry[]>();
  for (const entry of entries.slice(0, LISTED)) {
    byDay.set(entry.on, [...(byDay.get(entry.on) ?? []), entry]);
  }

  const earned = board.milestones.filter((milestone) => milestone.earned).reverse();

  return (
    <Screen
      title="Wins"
      action={
        <Sheet
          title="Add a win"
          triggerLabel="Add a win"
          triggerClassName="pressable grid h-11 w-11 place-items-center rounded-full bg-accent text-accent-fg"
          trigger={
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
              <path d="M12 5v14M5 12h14" />
            </svg>
          }
        >
          <AddEvidenceForm categories={categories} today={today} />
        </Sheet>
      }
    >
      <LevelCard wins={board.wins} level={board.level} last30={board.last30} prior30={board.prior30} />
      <RunTiles momentum={board.momentum} />

      <Section title="Last 17 weeks">
        <Heatmap heat={board.heat} />
      </Section>

      <Section
        title="Milestones"
        aside={`${earned.length} of ${board.milestones.length}`}
      >
        <Milestones earned={earned} next={nextUp(board.milestones)} />
      </Section>

      <PhotoStrip entries={stats.withPhotos} />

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

      <Section title="Recent">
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
                    <WinRow key={entry.id} entry={entry} />
                  ))}
                </ul>
              </div>
            ))}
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

function WinRow({ entry }: { entry: EvidenceEntry }) {
  return (
    <li className="flex items-center gap-3 px-4 py-2.5">
      {entry.imageUrl ? (
        <PhotoView
          src={entry.imageUrl}
          title={entry.title}
          width={96}
          height={96}
          sizes="48px"
          className="h-12 w-12 shrink-0 rounded-2xl"
        />
      ) : (
        <span
          aria-hidden
          className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl"
          style={{ background: `color-mix(in srgb, ${categoryColor(entry.categorySlot)} 18%, transparent)` }}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={categoryColor(entry.categorySlot)} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-medium leading-snug text-pretty">{entry.title}</span>
        <span className="mt-0.5 block truncate text-[13px] text-muted">
          {[KIND_LABEL[entry.kind], entry.categoryName, entry.note].filter(Boolean).join(" · ")}
        </span>
      </span>
      {entry.photoTarget && !entry.imageUrl ? (
        <ProofPhotoButton
          compact
          target={entry.photoTarget.target}
          id={entry.photoTarget.id}
          hasPhoto={false}
        />
      ) : null}
      {entry.kind === "added" ? (
        <form action={deleteEvidenceEntry.bind(null, entry.id.replace("added:", ""))}>
          <button
            type="submit"
            aria-label={`Remove ${entry.title}`}
            className="pressable -mr-2 grid h-11 w-9 place-items-center text-muted/60"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </form>
      ) : null}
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
