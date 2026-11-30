import { PhotoView } from "@/components/photo-view";
import { ProofPhotoButton } from "@/components/proof-photo";
import { categoryColor } from "@/lib/category-color";
import { daysBetween, formatDay } from "@/lib/dates";
import type { EvidenceEntry, EvidenceStats } from "@/lib/queries";

/**
 * Growth rather than accumulation. A running total is static — it says the
 * same thing on your best day and your worst — where "forty-seven this month
 * against two last month" is a fact about a man who turned a corner.
 *
 * The one rule this obeys: a quieter month is never shown as a decline. No
 * red, no down arrow. It falls back to the all-time total, which is a number
 * that cannot go down. This page is not allowed to punish you.
 */
export function TrendHero({ stats }: { stats: EvidenceStats }) {
  const climbing = stats.last30 > stats.prior30;

  if (!climbing) {
    return (
      <div>
        <div className="flex items-baseline gap-2">
          <span className="text-5xl font-semibold">{stats.total}</span>
          <span className="text-sm text-muted">
            {stats.total === 1 ? "win stacked" : "wins stacked"}
          </span>
        </div>
        <p className="mt-1.5 text-sm text-muted text-pretty">
          {stats.last30 > 0
            ? `${stats.last30} of them in the last 30 days. Quieter month than the one before — all of it still happened.`
            : "A quiet month. Every one of these still happened, and none of them can be taken back."}
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className="text-5xl font-semibold">{stats.last30}</span>
        <span className="text-sm text-muted">in the last 30 days</span>
      </div>
      <p className="mt-1.5 text-sm text-pretty">
        Up from <strong className="font-medium">{stats.prior30}</strong> the month before.{" "}
        <span className="text-muted">{stats.total} stacked all time.</span>
      </p>
    </div>
  );
}

/**
 * Twelve weeks of rhythm, a row per week. Deliberately not a streak counter:
 * a streak resets to zero and shames you for it, where a ribbon shows the
 * gaps as part of a shape you can still read as working.
 *
 * One hue, four steps of it. Magnitude is the only variable, so a sequential
 * ramp is the right instrument and colour has no second job.
 */
export function ConsistencyRibbon({ stats, today }: { stats: EvidenceStats; today: string }) {
  const busiest = Math.max(1, ...stats.ribbon.map((cell) => cell.count));
  const shade = (count: number) => {
    if (count === 0) return "bg-foreground/6";
    const step = Math.ceil((count / busiest) * 3);
    return ["bg-accent/30", "bg-accent/60", "bg-accent"][Math.min(2, step - 1)];
  };

  return (
    <figure>
      {/* A week per column, seven rows deep. Laid out the other way it is
          twelve rows of finger-sized squares — a wall rather than a shape. */}
      <div className="grid grid-flow-col grid-rows-7 gap-1">
        {stats.ribbon.map((cell) => (
          <span
            key={cell.day}
            title={`${formatDay(cell.day)} — ${cell.count} ${cell.count === 1 ? "win" : "wins"}`}
            className={`aspect-square rounded-[2px] ${
              cell.day > today ? "bg-transparent" : shade(cell.count)
            }`}
          />
        ))}
      </div>
      <figcaption className="mt-2 text-xs text-muted text-pretty">
        Twelve weeks, a column each. You moved something on{" "}
        <strong className="font-medium text-foreground">{stats.activeLast30}</strong> of the last 30
        days. Darker is a day that carried more than one.
      </figcaption>
    </figure>
  );
}

/**
 * The specifics. On a bad day an aggregate does not reach you and a named
 * thing you actually did does, so this sits above every chart on the page.
 */
export function ProofReel({ entries, today }: { entries: EvidenceEntry[]; today: string }) {
  if (entries.length === 0) return null;

  return (
    <ul className="space-y-2">
      {entries.map((entry) => (
        <ProofRow key={entry.id} entry={entry} today={today} />
      ))}
    </ul>
  );
}

export function ProofRow({
  entry,
  today,
  resurfaced,
}: {
  entry: EvidenceEntry;
  today: string;
  resurfaced?: boolean;
}) {
  const ago = daysBetween(entry.on, today);

  return (
    <li
      className={`relative overflow-hidden rounded-2xl border ${
        resurfaced ? "border-accent/30 bg-accent/5" : "border-border bg-surface"
      }`}
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-1"
        style={{ background: categoryColor(entry.categorySlot) }}
      />
      {/* The resurfaced card is the one place a large image costs nothing:
          it is a single card, and it is the memory the page is handing you.
          Everywhere else a photo stays a marker beside the name. */}
      {resurfaced && entry.imageUrl ? (
        <PhotoView
          src={entry.imageUrl}
          title={entry.title}
          width={900}
          height={675}
          sizes="(max-width: 640px) 100vw, 640px"
          className="aspect-[4/3] w-full"
        />
      ) : null}

      <div className="flex items-center gap-3 py-3 pl-5 pr-4">
        {entry.imageUrl && !resurfaced ? (
          <PhotoView
            src={entry.imageUrl}
            title={entry.title}
            width={112}
            height={112}
            sizes="56px"
            className="h-14 w-14 shrink-0 rounded-xl"
          />
        ) : null}
        <span className="min-w-0 flex-1">
          {resurfaced ? (
            <span className="mb-0.5 block text-[10px] uppercase tracking-wider text-accent">
              Remember this
            </span>
          ) : null}
          <span className="block leading-snug text-pretty">{entry.title}</span>
          <span className="mt-0.5 block text-xs text-muted">
            {ago === 0 ? "Today" : ago === 1 ? "Yesterday" : `${ago} days ago`}
            {entry.categoryName ? ` · ${entry.categoryName}` : ""}
          </span>
        </span>
      </div>
      {entry.photoTarget ? (
        <div className="border-t border-border px-5 py-1.5">
          <ProofPhotoButton
            target={entry.photoTarget.target}
            id={entry.photoTarget.id}
            hasPhoto={entry.imageUrl !== null}
          />
        </div>
      ) : null}
    </li>
  );
}

/**
 * The wall. Photos get room proportional to what they are worth on a bad
 * day, without adding six full-width cards to a page that also has to carry
 * charts. It scrolls sideways and bleeds to the screen edges, so the tiles
 * read as a roll of film rather than a grid crammed into the column.
 *
 * Hidden below two pictures: one lonely tile on an otherwise empty rail
 * leads with an absence, which is the opposite of this page's job.
 */
export function PhotoStrip({ entries }: { entries: EvidenceEntry[] }) {
  if (entries.length < 2) return null;

  return (
    <section className="mt-7">
      <h2 className="mb-2.5 px-1 font-display text-lg font-semibold tracking-tight">Proof</h2>
      <div className="no-scrollbar -mx-4 overflow-x-auto scroll-touch px-4">
        <ul className="flex w-max gap-2">
          {entries.map((entry) => (
            <li key={entry.id} className="w-33 shrink-0">
              <PhotoView
                src={entry.imageUrl!}
                title={entry.title}
                width={264}
                height={352}
                sizes="132px"
                className="aspect-[3/4] w-full rounded-3xl"
              >
                {/* A scrim rather than a solid bar: the bottom of a photo is
                    usually the least interesting part of it, and this keeps
                    the title legible without covering the picture. */}
                <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2.5 pb-2 pt-8 text-left">
                  <span className="line-clamp-2 text-xs font-medium leading-tight text-white">
                    {entry.title}
                  </span>
                </span>
              </PhotoView>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
