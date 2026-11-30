import { PhotoView } from "@/components/photo-view";
import type { EvidenceEntry } from "@/lib/queries";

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
