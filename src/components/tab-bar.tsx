"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Tab = {
  href: string;
  label: string;
  match: (path: string) => boolean;
  icon: React.ReactNode;
};

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/**
 * Four places, not six. Today is where the work happens, Vision is what it is
 * for, Wins is the proof it is working, and everything you touch once a month
 * lives behind More — out of the way of the thing you touch every morning.
 */
const TABS: Tab[] = [
  {
    href: "/today",
    label: "Today",
    match: (path) => path === "/today",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" {...stroke} aria-hidden>
        <circle cx="12" cy="12" r="9" />
        <path d="M8.5 12.5l2.5 2.5 4.5-5" />
      </svg>
    ),
  },
  {
    href: "/vision",
    label: "Vision",
    match: (path) =>
      path.startsWith("/vision") ||
      path.startsWith("/goal") ||
      path === "/dreams" ||
      path === "/season",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" {...stroke} aria-hidden>
        <path d="M3 19l6-10 4 6 2.5-3.5L21 19z" />
        <circle cx="17" cy="6" r="1.6" />
      </svg>
    ),
  },
  {
    href: "/wins",
    label: "Wins",
    match: (path) => path.startsWith("/wins"),
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" {...stroke} aria-hidden>
        <path d="M8 4h8v5a4 4 0 01-8 0z" />
        <path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8.5 20h7M10 17h4" />
      </svg>
    ),
  },
  {
    href: "/more",
    label: "More",
    match: (path) =>
      ["/more", "/compass", "/programs", "/habits", "/non-negotiable", "/review", "/daily"].some(
        (prefix) => path.startsWith(prefix),
      ),
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" {...stroke} aria-hidden>
        <rect x="4" y="4" width="6.5" height="6.5" rx="1.8" />
        <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" />
        <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" />
        <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" />
      </svg>
    ),
  },
];

export function TabBar({ add }: { add?: React.ReactNode }) {
  const pathname = usePathname();
  // The weekly review is one thing done start to finish; the way out is the
  // bar at its top, not four tabs and a plus floating over its last button.
  // The opening quote is one thought with one way on; the bar would sit on
  // top of that button.
  if (pathname === "/review" || pathname === "/") return null;

  return (
    // The wrapper ignores touches so the page scrolls behind the gaps either
    // side of the pill; only the pill itself is a target.
    <nav
      aria-label="Main"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-center justify-center gap-2.5"
      // Sixteen points clear of each edge, or the safe area where that is
      // wider (landscape). Set here because a utility for one would override
      // the other rather than take the larger.
      style={{
        paddingBottom: "max(env(safe-area-inset-bottom), 0.75rem)",
        paddingLeft: "max(env(safe-area-inset-left), 1rem)",
        paddingRight: "max(env(safe-area-inset-right), 1rem)",
      }}
    >
      <ul
        className="pointer-events-auto flex min-w-0 max-w-sm flex-1 items-stretch gap-0.5 rounded-[1.75rem] border border-hairline bg-surface-raised/92 p-1.5 shadow-float backdrop-blur-2xl"
        style={{ viewTransitionName: "tab-bar" }}
      >
        {TABS.map((tab) => {
          const active = tab.match(pathname);
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`pressable flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-[1.25rem] text-2xs font-semibold tracking-wide transition-colors ${
                  active ? "bg-accent-soft text-accent" : "text-muted"
                }`}
              >
                {tab.icon}
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
      {/* An action, so it sits beside the bar rather than in it: tabs are
          places, and this is the one thing you do from any of them. */}
      {add}
    </nav>
  );
}
