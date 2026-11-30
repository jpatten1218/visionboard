/**
 * Capacity at a glance. No cap and no scolding — these are the numbers you
 * need to judge what you are already carrying before you add another thing.
 */

export type Tile = {
  label: string;
  value: number;
  /** Shown instead of the raw value — a formatted figure like "$23.3k". */
  display?: string;
  note?: string;
  alert?: boolean;
};

/** The single number a screen leads with. */
export function HeroFigure({
  value,
  display,
  label,
  note,
}: {
  value: number;
  /** Shown instead of the raw value — a formatted figure like "$30,796". */
  display?: string;
  label: string;
  note?: string;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-baseline gap-2">
        <span className="font-display text-[3.5rem] font-bold leading-none tracking-tight tabular-nums">
          {display ?? value}
        </span>
        <span className="text-[15px] font-medium text-muted">{label}</span>
      </div>
      {note ? <p className="mt-2 text-sm text-muted text-pretty">{note}</p> : null}
    </div>
  );
}

export function TileRow({ tiles }: { tiles: Tile[] }) {
  return (
    <ul className="grid grid-cols-3 gap-2.5">
      {tiles.map((tile) => {
        const alert = tile.alert && tile.value > 0;
        return (
          <li key={tile.label} className="card px-3.5 py-3">
            <p
              className={`font-display text-2xl font-bold leading-none tabular-nums ${alert ? "text-foreground" : ""}`}
            >
              {tile.display ?? tile.value}
            </p>
            <p className="mt-1.5 text-[12px] font-medium leading-tight text-muted text-pretty">
              {tile.label}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
