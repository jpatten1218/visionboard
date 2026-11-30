import Link from "next/link";

export function Screen({
  title,
  eyebrow,
  quote,
  back,
  action,
  children,
}: {
  title: string;
  eyebrow?: string;
  quote?: string;
  /** Where the back chevron goes. Only sub-screens have one. */
  back?: { href: string; label: string };
  /** A control that sits opposite the title — at most one. */
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="flex-1 overflow-y-auto scroll-touch pad-safe-x">
      {/* The bottom padding clears the floating tab bar and the home
          indicator, so the last card is never trapped underneath them. */}
      <div
        // Each screen rises into place as it replaces its skeleton. A server
        // action re-renders in place without remounting, so this plays on
        // arrival and never on a tick.
        className="animate-rise mx-auto w-full max-w-2xl px-4 pad-safe-top"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 7.5rem)" }}
      >
        {back ? <NavBar back={back} title={title} /> : null}
        <header className={`flex items-end gap-3 pb-5 ${back ? "pt-1" : "pt-5"}`}>
          <div className="min-w-0 flex-1">
            {eyebrow ? <p className="eyebrow mb-1">{eyebrow}</p> : null}
            <h1 className="font-display text-[2rem] font-bold leading-[1.1] tracking-tight text-balance">
              {title}
            </h1>
          </div>
          {action ? <div className="shrink-0 pb-0.5">{action}</div> : null}
        </header>
        {quote ? <p className="-mt-2 mb-5 text-sm text-muted text-pretty">{quote}</p> : null}
        {children}
      </div>
    </main>
  );
}

/**
 * The bar across the top of a sub-screen. It stays put while the page
 * scrolls, so the way back is always under the thumb's reach and never
 * scrolled off; the screen's name fades into it as the large title leaves.
 */
export function NavBar({
  back,
  title,
  action,
}: {
  back: { href: string; label: string };
  title: string;
  /** A control at the trailing edge — settings, usually. */
  action?: React.ReactNode;
}) {
  return (
    <div
      className="nav-bar sticky z-20 -mx-4 flex min-h-12 items-center gap-2 px-4"
      // Below the status bar, which the layout already keeps clear.
      style={{ top: "env(safe-area-inset-top)" }}
    >
      <div className="flex min-w-0 flex-1 justify-start">
        <BackLink {...back} />
      </div>
      <p
        aria-hidden
        className="nav-title min-w-0 max-w-[45%] truncate text-center text-[15px] font-semibold"
      >
        {title}
      </p>
      <div className="flex min-w-0 flex-1 justify-end">{action}</div>
    </div>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="pressable -ml-1.5 inline-flex min-h-11 items-center gap-0.5 pr-3 text-[15px] font-medium text-accent"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M15 5l-7 7 7 7" />
      </svg>
      {label}
    </Link>
  );
}

/** A titled group of cards. The heading is small; the cards do the talking. */
export function Section({
  title,
  aside,
  children,
  className = "",
}: {
  title?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`mt-7 ${className}`}>
      {title || aside ? (
        <div className="mb-2.5 flex items-baseline justify-between gap-3 px-1">
          {title ? (
            <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>
          ) : (
            <span />
          )}
          {aside ? <div className="shrink-0 text-sm text-muted">{aside}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function EmptyState({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-border px-5 py-8 text-center">
      <p className="font-display text-lg font-semibold">{title}</p>
      <p className="mx-auto mt-1 max-w-xs text-sm text-muted text-pretty">{body}</p>
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}
