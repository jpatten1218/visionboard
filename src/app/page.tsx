import Link from "next/link";

import { formatDay, getTimezone, todayIn } from "@/lib/dates";
import { getQuoteOfDay } from "@/lib/queries";
import { PULL_QUOTES } from "@/lib/workbook";

/**
 * The door. Opening the app lands here, on one thought, and nothing else
 * competes with it. Today is one tap behind it.
 */
export default async function QuotePage() {
  const timeZone = await getTimezone();
  const quote = await getQuoteOfDay(timeZone);
  const today = todayIn(timeZone);

  // The table should never be empty, but a blank screen on launch would be
  // the worst possible failure mode, so the workbook's own line stands in.
  //
  // All three fields fall back together, never one at a time. Most quotes
  // carry no source — "widely attributed" is a real answer and so is nothing
  // at all — and filling that gap per-field would print the workbook's name
  // under a line Zig Ziglar wrote.
  const shown = quote ?? {
    text: PULL_QUOTES.direction,
    author: "Matt Vincent",
    source: "Functional Vision Board Workbook",
  };

  return (
    <main className="flex-1 overflow-y-auto scroll-touch pad-safe-x">
      <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col px-6 pad-safe-top">
        <header className="flex items-baseline justify-between gap-3 pt-6 text-2xs uppercase tracking-[0.18em] text-muted">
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
            <p className={`font-serif ${quoteSize(shown.text)}`}>{shown.text}</p>

            <footer className="mt-6 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <cite className="text-sm not-italic">&mdash; {shown.author}</cite>
              {shown.source ? (
                <span className="text-xs text-muted text-pretty">{shown.source}</span>
              ) : null}
            </footer>
          </blockquote>

          {quote ? (
            <p className="mt-7 text-2xs uppercase tracking-[0.18em] text-muted">{quote.theme}</p>
          ) : null}
        </div>

        {/* The one way on. The tab bar stays off this screen so nothing
            competes with the thought or sits over the button. */}
        <Link
          href="/today"
          className="pressable mb-[max(1.5rem,calc(env(safe-area-inset-bottom)+0.5rem))] flex min-h-13 items-center justify-center gap-2 rounded-3xl bg-accent text-base font-semibold text-accent-fg"
        >
          Open today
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
