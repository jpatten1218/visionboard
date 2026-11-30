import Link from "next/link";

import { formatDay, getTimezone, todayIn } from "@/lib/dates";
import { getQuoteOfDay } from "@/lib/queries";
import { PULL_QUOTES } from "@/lib/workbook";

/**
 * The door. Opening the app lands here, on one thought, and nothing else
 * competes with it — the board, the day and the evidence are all a tap away
 * on the tab bar, so this screen needs no chrome of its own.
 */
export default async function QuotePage() {
  const timeZone = await getTimezone();
  const quote = await getQuoteOfDay(timeZone);
  const today = todayIn(timeZone);

  // The table should never be empty, but a blank screen on launch would be
  // the worst possible failure mode, so the workbook's own line stands in.
  const text = quote?.text ?? PULL_QUOTES.direction;
  const author = quote?.author ?? "Matt Vincent";
  const source = quote?.source ?? "Functional Vision Board Workbook";

  return (
    <main className="flex-1 overflow-y-auto scroll-touch pad-safe-x">
      <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col px-6 pad-safe-top">
        <header className="flex items-baseline justify-between gap-3 pt-6 text-[11px] uppercase tracking-[0.18em] text-muted">
          <span>{formatDay(today)}</span>
          {quote ? (
            <span className="shrink-0">
              Day {quote.day} of {quote.cycleLength}
            </span>
          ) : null}
        </header>

        {/* The quote takes whatever height is left and sits in the middle of
            it, so a four-word line and a four-line one both read as centred
            rather than pinned to the top. */}
        <div className="flex flex-1 flex-col justify-center py-8">
          <span aria-hidden className="block font-serif text-6xl leading-[0.6] text-accent/30">
            &ldquo;
          </span>

          <blockquote className="mt-1">
            <p className={`font-serif ${quoteSize(text)}`}>{text}</p>

            <footer className="mt-6 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <cite className="text-sm not-italic">&mdash; {author}</cite>
              {source ? <span className="text-xs text-muted text-pretty">{source}</span> : null}
            </footer>
          </blockquote>

          {quote ? (
            <p className="mt-7 text-[11px] uppercase tracking-[0.18em] text-muted">{quote.theme}</p>
          ) : null}
        </div>

        {/* The tab bar can already reach every screen; this is here so the
            door has a handle and the board stays the obvious next move. */}
        <Link
          href="/board"
          className="mb-6 flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-surface text-sm"
        >
          Open the board
          <span aria-hidden>&rarr;</span>
        </Link>
      </div>
    </main>
  );
}

/**
 * Six words deserve a different size to sixty. The ramp is by character count
 * rather than a single fluid size because the short ones are the ones that
 * should land hardest, and a fluid clamp would shrink them on a narrow phone.
 */
function quoteSize(text: string): string {
  if (text.length <= 48) return "text-[2.5rem] leading-[1.1] text-balance";
  if (text.length <= 90) return "text-[2rem] leading-[1.15] text-balance";
  if (text.length <= 150) return "text-[1.6rem] leading-snug text-pretty";
  return "text-[1.35rem] leading-snug text-pretty";
}
