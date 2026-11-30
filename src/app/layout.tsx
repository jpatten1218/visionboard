import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";

import { CelebrationLayer } from "@/components/celebration";
import { Freshness } from "@/components/freshness";
import { AddSheet } from "@/components/add-sheet";
import { TabBar } from "@/components/tab-bar";
import { TimezoneSync } from "@/components/timezone-sync";
import { getTimezone, todayIn } from "@/lib/dates";
import { isUnlocked } from "@/lib/gate-server";
import { getCategories, getMacroTitles } from "@/lib/queries";
import "./globals.css";

const sans = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

// Outfit carries headings and every number: geometric, friendly, and its
// figures read at a glance, which matters on a screen built around counts.
const display = Outfit({
  variable: "--font-display",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Vision Board",
  description: "Your vision, the next step toward it, and the floor that holds on a bad day.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Vision Board",
    statusBarStyle: "black-translucent",
    // One launch image per iPhone size; iOS ignores any that do not match
    // the device exactly. Regenerate with `npm run icons`.
    startupImage: [
      [390, 844, "1170x2532"],
      [393, 852, "1179x2556"],
      [430, 932, "1290x2796"],
      [402, 874, "1206x2622"],
      [440, 956, "1320x2868"],
    ].map(([width, height, size]) => ({
      url: `/splash-${size}.png`,
      media: `(device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)`,
    })),
  },
  // Stops iOS from turning numbers in goal text into tappable phone links.
  formatDetection: { telephone: false },
  icons: {
    icon: "/icon.svg",
    apple: "/apple-touch-icon.png",
  },
};

// Every screen reads the live board, so nothing here is prerenderable.
export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Locking scale is what keeps the board from drifting when a field takes focus.
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f1f6" },
    { media: "(prefers-color-scheme: dark)", color: "#09090d" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const timeZone = await getTimezone();
  // The unlock screen shares this layout, so nothing about the board is
  // loaded — and the add sheet is not rendered — until the request is let in.
  const unlocked = await isUnlocked();
  // What the add sheet needs to offer. If the database cannot be reached the
  // shell still renders — the page itself will say what went wrong.
  const [categories, macros] = unlocked
    ? await Promise.all([getCategories(), getMacroTitles()]).catch(
        () =>
          [[], []] as [
            Awaited<ReturnType<typeof getCategories>>,
            Awaited<ReturnType<typeof getMacroTitles>>,
          ],
      )
    : [[], []];

  return (
    <html lang="en" className={`${sans.variable} ${display.variable} h-full antialiased`}>
      {/* h-dvh, not h-screen: Safari's toolbars change the visible height. */}
      <body className="flex h-dvh flex-col overflow-hidden">
        {children}
        {unlocked ? (
          <TabBar
            add={
              <AddSheet
                categories={categories}
                goals={macros.filter((goal) => goal.stage === "focus")}
                today={todayIn(timeZone)}
              />
            }
          />
        ) : null}
        <CelebrationLayer />
        <Freshness />
        <TimezoneSync current={timeZone} />
      </body>
    </html>
  );
}
