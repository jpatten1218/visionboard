import Link from "next/link";

import { PauseSetting } from "@/components/pause-setting";
import { ReminderSetting } from "@/components/reminder-setting";
import { Screen } from "@/components/screen";
import { getTimezone } from "@/lib/dates";
import { getAvoidanceBoard, getHabits, getMacroStages, getPrograms, getToday } from "@/lib/queries";
import { getMomentum } from "@/lib/scoreboard";

/**
 * Everything that is not the daily loop. These are real parts of the system,
 * but none of them is something you open every morning, so they share one tab
 * instead of each claiming a slot beside the things you do.
 */
export default async function MorePage() {
  const timeZone = await getTimezone();
  const [{ atomic }, habits, stages, parked, programs, momentum] = await Promise.all([
    getToday(timeZone),
    getHabits(timeZone),
    getMacroStages(),
    getAvoidanceBoard(),
    getPrograms(timeZone),
    getMomentum(timeZone, 1),
  ]);

  const waiting = parked.items.filter((item) => item.promoted_at === null).length;

  const rows: Row[] = [
    {
      href: "/review",
      title: "Weekly review",
      note: "Score the week, wins first, set up the next",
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
      href: "/compass",
      title: "Compass",
      note: "Directions, life areas, Strava",
      tint: "var(--cat-6)",
      icon: "M12 3a9 9 0 100 18 9 9 0 000-18zm3.5 5.5l-2 5-5 2 2-5 5-2z",
    },
    {
      href: "/dreams",
      title: "Dream board",
      note:
        [
          stages.dreams.length > 0 ? `${stages.dreams.length} to weigh` : null,
          stages.shelved.length > 0 ? `${stages.shelved.length} waiting` : null,
          waiting > 0 ? `${waiting} parked` : null,
        ]
          .filter(Boolean)
          .join(" · ") || "Dreams, shelved goals and parked ideas",
      tint: "var(--cat-7)",
      icon: "M12 3l2.2 5.6L20 9.3l-4.4 3.9L17 19l-5-3-5 3 1.4-5.8L4 9.3l5.8-.7z",
    },
    {
      href: "/programs",
      title: "Programs",
      note: `${programs.activeCount} active · ${programs.programs.length} bought`,
      tint: "var(--cat-1)",
      icon: "M4 5.5A1.5 1.5 0 015.5 4H20v16H5.5A1.5 1.5 0 014 18.5zM8 8h8M8 12h8",
    },
  ];

  // Three short lists read faster than one long one: what you do on a
  // rhythm, what the board is made of, and how the app behaves.
  const groups = [
    { title: "Rhythm", rows: rows.filter((row) => ["/review", "/daily"].includes(row.href)) },
    { title: "The board", rows: rows.filter((row) => !["/review", "/daily"].includes(row.href)) },
  ];

  return (
    <Screen title="More">
      {groups.map((group) => (
        <section key={group.title} className="mb-6">
          <h2 className="eyebrow mb-2 px-1">{group.title}</h2>
          <ul className="card divide-y divide-hairline overflow-hidden">
            {group.rows.map((row) => (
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
      ))}

      <section>
        <h2 className="eyebrow mb-2 px-1">Settings</h2>
        <div className="space-y-2.5">
          <ReminderSetting publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null} />
          <PauseSetting pause={momentum.pause} />
        </div>
      </section>
    </Screen>
  );
}

type Row = { href: string; title: string; note: string; tint: string; icon: string };
