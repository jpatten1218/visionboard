import { categoryColor } from "@/lib/category-color";
import { daysBetween } from "@/lib/dates";
import type { EvidenceEntry } from "@/lib/queries";

/**
 * Cumulative wins over time. The point of a running total is that it cannot
 * fall — a quiet fortnight flattens the line, it never takes anything back.
 */
export function MomentumCurve({
  entries,
  today,
  days = 84,
}: {
  entries: EvidenceEntry[];
  today: string;
  days?: number;
}) {
  const width = 320;
  const height = 84;

  const perDay = new Map<number, number>();
  let before = 0;
  for (const entry of entries) {
    const offset = daysBetween(entry.on, today);
    if (offset > days) before += 1;
    else if (offset >= 0) perDay.set(days - offset, (perDay.get(days - offset) ?? 0) + 1);
  }

  const series: number[] = [];
  let running = before;
  for (let day = 0; day <= days; day++) {
    running += perDay.get(day) ?? 0;
    series.push(running);
  }

  const max = Math.max(1, series.at(-1) ?? 1);
  const min = series[0];
  // A flat line pinned to the floor looks like nothing happened; give the
  // curve headroom so even a small climb is visible.
  const span = Math.max(1, max - min);
  // The end-dot needs room or it gets sliced by the viewBox edge.
  const inset = 6;
  const x = (index: number) => inset + (index / days) * (width - inset * 2);
  const y = (value: number) => height - 4 - ((value - min) / span) * (height - 14);

  const line = series
    .map((value, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(value).toFixed(1)}`)
    .join(" ");
  const area = `${line} L${x(days)},${height} L${x(0)},${height} Z`;

  return (
    <figure className="mt-1">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Cumulative wins over the last ${days} days, rising from ${min} to ${max}`}
      >
        <path d={area} fill="var(--accent)" fillOpacity="0.1" />
        <path
          d={line}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        {/* The end-dot carries a surface ring so it stays legible over the line. */}
        <circle
          cx={x(days)}
          cy={y(max)}
          r="4"
          fill="var(--accent)"
          stroke="var(--surface)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {/* Without end-labels this is an unlabelled squiggle. The axis is time,
          the height is the running total, and both need saying. */}
      <div className="mt-1 flex items-baseline justify-between text-xs text-muted">
        <span>{Math.round(days / 7)} weeks ago · {min}</span>
        <span className="text-foreground">today · {max}</span>
      </div>
      <figcaption className="mt-1.5 text-xs text-muted text-pretty">
        Your running total of wins. It climbs when you stack one and flattens when you don&apos;t —
        it never goes down.
        {max - min > 0 ? ` Up ${max - min} in the last ${Math.round(days / 7)} weeks.` : ""}
      </figcaption>
    </figure>
  );
}

/**
 * Breadth, not depth. The bad-day feeling is "I'm failing at everything" —
 * seeing three parts of your life with something in them argues back.
 */
export function BreadthBar({
  entries,
  label,
}: {
  entries: EvidenceEntry[];
  label: string;
}) {
  const counts = new Map<string, { name: string; slot: number | null; count: number }>();
  for (const entry of entries) {
    const key = entry.categoryName ?? "Uncategorised";
    const row = counts.get(key) ?? { name: key, slot: entry.categorySlot, count: 0 };
    row.count += 1;
    counts.set(key, row);
  }

  const rows = [...counts.values()].sort((a, b) => b.count - a.count);
  if (rows.length === 0) return null;
  const total = rows.reduce((sum, row) => sum + row.count, 0);

  return (
    <div>
      {/* 2px surface gaps do the separating between segments — no strokes. */}
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full">
        {rows.map((row) => (
          <span
            key={row.name}
            className="h-full first:rounded-l-full last:rounded-r-full"
            style={{ width: `${(row.count / total) * 100}%`, background: categoryColor(row.slot) }}
          />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center gap-1.5 text-xs text-muted">
            <span
              aria-hidden
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: categoryColor(row.slot) }}
            />
            {row.name}
            <span className="tabular-nums">{row.count}</span>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-xs text-muted">{label}</p>
    </div>
  );
}
