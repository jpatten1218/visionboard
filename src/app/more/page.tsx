import Link from "next/link";

import { PauseSetting } from "@/components/pause-setting";
import { ReminderSetting } from "@/components/reminder-setting";
import { Screen } from "@/components/screen";
import { getTimezone, todayIn } from "@/lib/dates";
import { summariseMoments } from "@/lib/moments";
import { getHabits, getMoments, getPrograms, getToday } from "@/lib/queries";
import { getMomentum } from "@/lib/scoreboard";

/**
 * Everything that is not the daily loop. These are real parts of the system,
 * but none of them is something you open every morning, so they share one tab
 * instead of each claiming a slot beside the things you do.
 */
export default async function MorePage() {
  const timeZone = await getTimezone();
  const today = todayIn(timeZone);
  const [{ atomic }, habits, programs, momentum, moments] = await Promise.all([
    getToday(timeZone),
    getHabits(timeZone),
    getPrograms(timeZone),
    getMomentum(timeZone, 1),
    getMoments(),
  ]);

  const streak = summariseMoments(moments, today);

  const rows: Row[] = [
    {
      href: "/review",
      title: "Weekly review",
      note: "Wins first, then next week",
      tint: "var(--cat-2)",
      icon: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4",
    },
    {
      href: "/daily",
      title: "Daily setup",
      note: `${atomic.length} on the floor · ${habits.length} habits`,
      tint: "var(--cat-3)",
      icon: "M5 12.5l4.500 4.500L19 7.500",
    },
    {
      href: "/streak",
      title: "Winning streak",
      note:
        streak.streak > 0
          ? `${streak.streak} days · ${streak.total} noticed`
          : "Good things, written down",
      tint: "var(--cat-4)",
      icon: "M4 18h16M6.5 18a5.5 5.5 0 0111 0M12 4v2.5M5 7l1.5 1.5M19 7l-1.5 1.5",
    },
    {
      href: "/compass",
      title: "Compass",
      note: "Directions, life areas, Strava",
      tint: "var(--cat-6)",
      icon: "M12 3a9 9 0 100 18 9 9 0 000-18zm3.5 5.5l-2 5-5 2 2-5 5-2z",
    },
    {
      href: "/programs",
      title: "Programs",
      note: `${programs.activeCount} active · ${programs.programs.length} bought`,
      tint: "var(--cat-1)",
      icon: "M4 5.5A1.5 1.5 0 015.5 4H20v16H5.5A1.5 1.5 0 014 18.5zM8 8h8M8 12h8",
    },
  ];

  // Two lists: what is done on a rhythm, and everything that is set once and
  // left — the compass, programs, the reminder and pausing.
  const rhythm = rows.filter((row) => ["/review", "/daily"].includes(row.href));
  const settings = rows.filter((row) => !["/review", "/daily"].includes(row.href));

  return (
    <Screen title="More">
      <section className="mb-6">
        <h2 className="eyebrow mb-2 px-1">Rhythm</h2>
        <ul className="card divide-y divide-hairline overflow-hidden">
          {rhythm.map((row) => (
            <li key={row.href}>
              <Link
                href={row.href}
                className="pressable flex min-h-16 items-center gap-3.5 px-4 py-3"
              >
                <span
                  aria-hidden
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white"
                  style={{ background: row.tint }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={row.icon} />
                  </svg>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium leading-tight">{row.title}</span>
                  <span className="mt-0.5 block truncate text-sm text-muted">{row.note}</span>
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
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="eyebrow mb-2 px-1">Settings</h2>
        <ul className="card divide-y divide-hairline overflow-hidden">
          {settings.map((row) => (
            <li key={row.href}>
              <Link
                href={row.href}
                className="pressable flex min-h-16 items-center gap-3.5 px-4 py-3"
              >
                <span
                  aria-hidden
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white"
                  style={{ background: row.tint }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={row.icon} />
                  </svg>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium leading-tight">{row.title}</span>
                  <span className="mt-0.5 block truncate text-sm text-muted">{row.note}</span>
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
            </li>
          ))}
          <li>
            <ReminderSetting publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null} />
          </li>
          <li>
            <PauseSetting pause={momentum.pause} />
          </li>
        </ul>
      </section>
    </Screen>
  );
}

type Row = { href: string; title: string; note: string; tint: string; icon: string };
