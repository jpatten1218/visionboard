import { formatDay, formatMonth, recentDays, weekEndOf } from "@/lib/calendar";
import { DAY_NAMES, type ItemRecord } from "@/lib/habits";

/**
 * The history of one daily item — a habit or a floor item, drawn the same
 * way. Everything on it is a count of something that happened: days done,
 * this week, the best week, the last twelve. There is no streak to break and
 * no tally of misses, because neither one helps tomorrow.
 */
export function ItemHistory({
  record,
  loggedDates,
  today,
  /** A third figure particular to the item: ceiling days, times logged. */
  extra,
}: {
  record: ItemRecord;
  loggedDates: string[];
  today: string;
  extra?: { label: string; value: number };
}) {
  const met = new Set(loggedDates);
  const week = recentDays(weekEndOf(today), 7);
  const { done, target } = record.week;
  const lastFour = record.weeks.slice(-4).reduce((sum, entry) => sum + entry.done, 0);

  // The month you are in, plus any earlier month that actually holds
  // history. Three is as far back as a phone is worth scrolling.
  const months = [...new Set([today.slice(0, 7), ...loggedDates.map((day) => day.slice(0, 7))])]
    .sort((a, b) => b.localeCompare(a))
    .slice(0, 3);

  return (
    <>
      <section className="card p-5">
        <p className="flex items-baseline gap-2">
          <span className="font-display text-[3.5rem] font-bold leading-none tracking-tight tabular-nums">
            {record.days}
          </span>
          <span className="text-sm font-medium text-muted">
            {record.days === 1 ? "day done" : "days done"}
          </span>
        </p>

        {/* This week, Monday to Sunday: what the next tap adds to. */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <ol className="flex gap-1.5" aria-label={`This week: ${done} of ${target}`}>
            {week.map((day) => (
              <li key={day} className="flex flex-col items-center gap-1">
                <span
                  aria-hidden
                  className={`grid h-8 w-8 place-items-center rounded-full text-2xs font-semibold ${
                    met.has(day)
                      ? "bg-good text-(--background)"
                      : day === today
                        ? "ring-2 ring-good/60 text-foreground"
                        : "bg-surface-sunk text-muted"
                  }`}
                >
                  {DAY_NAMES[new Date(`${day}T00:00:00Z`).getUTCDay()].slice(0, 1)}
                </span>
              </li>
            ))}
          </ol>
          <p className="shrink-0 text-right">
            <span className="font-display text-xl font-bold tabular-nums">
              {done}
              <span className="text-muted">/{target}</span>
            </span>
            <span className="block text-xs font-medium text-muted">this week</span>
          </p>
        </div>
      </section>

      <ul className="mt-2.5 grid grid-cols-3 gap-2.5">
        <Tile label="Last four weeks" value={lastFour} />
        <Tile label="Best week" value={record.bestWeek} />
        {extra ? (
          <Tile label={extra.label} value={extra.value} />
        ) : (
          <Tile
            label="This month"
            value={loggedDates.filter((day) => day.startsWith(today.slice(0, 7))).length}
          />
        )}
      </ul>

      <section className="mt-8">
        <h2 className="mb-2.5 px-1 font-display text-lg font-semibold tracking-tight">
          Last twelve weeks
        </h2>
        <WeekBars weeks={record.weeks} />
      </section>

      {months.map((month) => (
        <section key={month} className="mt-8">
          <h2 className="mb-2.5 px-1 font-display text-lg font-semibold tracking-tight">
            {month === today.slice(0, 7) ? "This month" : formatMonth(month)}
          </h2>
          <MonthCalendar met={met} today={today} month={month} />
        </section>
      ))}
    </>
  );
}

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <li className="card px-3.5 py-3">
      <p className="font-display text-2xl font-bold leading-none tabular-nums">{value}</p>
      <p className="mt-1.5 text-xs font-medium leading-tight text-muted text-pretty">{label}</p>
    </li>
  );
}

/**
 * One bar per week, all from the same baseline. A week that reached what it
 * asked is solid; the rest are the same green, lighter — less, not wrong.
 */
function WeekBars({ weeks }: { weeks: ItemRecord["weeks"] }) {
  const scale = Math.max(1, ...weeks.map((week) => Math.max(week.done, week.target)));
  const total = weeks.reduce((sum, week) => sum + week.done, 0);

  return (
    <figure className="card p-4">
      <ol className="flex h-24 items-end gap-1.5" aria-hidden>
        {weeks.map((week) => (
          <li key={week.start} className="flex h-full flex-1 items-end rounded-md bg-surface-sunk">
            <span
              title={`Week of ${formatDay(week.start)}: ${week.done} of ${week.target}`}
              className={`block w-full rounded-md ${
                week.target > 0 && week.done >= week.target ? "bg-good" : "bg-good/45"
              }`}
              style={{ height: `${(week.done / scale) * 100}%` }}
            />
          </li>
        ))}
      </ol>
      <figcaption className="mt-3 flex items-center justify-between text-xs text-muted">
        <span>
          <strong className="font-semibold text-foreground">{total}</strong>{" "}
          {total === 1 ? "day" : "days"} in twelve weeks
        </span>
        {weeks.some((week) => week.target > 0 && week.done >= week.target) ? (
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-good" />
            week met
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}

/** A month: the days it was done, filled. Nothing else is marked. */
function MonthCalendar({ met, today, month }: { met: Set<string>; today: string; month: string }) {
  const [year, monthNumber] = month.split("-").map(Number);
  const firstOfMonth = new Date(Date.UTC(year, monthNumber - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

  const cells: ({ iso: string; day: number } | null)[] = [];
  // Blank leading cells so the first lands on its weekday; weeks run Monday
  // to Sunday, like everything else in the app.
  for (let i = 0; i < (firstOfMonth.getUTCDay() + 6) % 7; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ iso: `${month}-${String(day).padStart(2, "0")}`, day });
  }

  return (
    <div className="card p-4">
      <div className="grid grid-cols-7 gap-1 text-center text-2xs font-semibold text-muted">
        {[1, 2, 3, 4, 5, 6, 0].map((weekday) => (
          <div key={weekday}>{DAY_NAMES[weekday].slice(0, 1)}</div>
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-7 gap-1">
        {cells.map((cell, index) => {
          if (!cell) return <div key={`pad-${index}`} />;
          const done = met.has(cell.iso);
          return (
            <div
              key={cell.iso}
              title={`${formatDay(cell.iso)}${done ? " — done" : ""}`}
              className={`grid aspect-square place-items-center rounded-full text-xs tabular-nums ${
                done
                  ? "bg-good font-semibold text-(--background)"
                  : cell.iso === today
                    ? "font-semibold ring-2 ring-good/60"
                    : cell.iso > today
                      ? "text-muted/40"
                      : "text-muted"
              }`}
            >
              {cell.day}
            </div>
          );
        })}
      </div>
    </div>
  );
}
