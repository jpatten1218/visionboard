import { StravaSync } from "@/components/strava-sync";
import type { StravaActivityRow } from "@/lib/database.types";
import { describeActivity, sportLabel } from "@/lib/strava";

/**
 * What Strava says you did on the day. It sits under the floor because it is
 * a record, not a task — nothing here is a thing to go and do.
 */
export function StravaStrip({
  activities,
  linked,
  day,
  isToday,
}: {
  activities: StravaActivityRow[];
  /** Sport types that are pointed at something, so they ticked it. */
  linked: Set<string>;
  day: string;
  isToday: boolean;
}) {
  return (
    <div className="mt-5">
      <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
        <h3 className="text-[11px] uppercase tracking-[0.16em] text-muted">From Strava</h3>
        <StravaSync day={day} isToday={isToday} />
      </div>

      {activities.length === 0 ? (
        <p className="px-1 text-xs text-muted text-pretty">
          Nothing on Strava for this day yet.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {activities.map((activity) => {
            const ticked = linked.has(activity.sport_type);
            const detail = describeActivity(activity);
            return (
              <li
                key={activity.id}
                className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm leading-snug text-pretty">
                    {activity.name ?? sportLabel(activity.sport_type)}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {sportLabel(activity.sport_type)}
                    {detail ? ` · ${detail}` : ""}
                  </span>
                </span>
                <span
                  className={`shrink-0 text-[10px] uppercase tracking-wider ${
                    ticked ? "text-emerald-600" : "text-muted"
                  }`}
                >
                  {ticked ? "Logged" : "Not linked"}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
