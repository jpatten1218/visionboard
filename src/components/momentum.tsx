import { categoryColor } from "@/lib/category-color";
import type { EvidenceEntry } from "@/lib/queries";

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
