/**
 * Concentric progress rings. The whole point of the shape is that it can be
 * read from across the room: how much of the day is closed, without a single
 * number being parsed.
 */
export type Ring = {
  label: string;
  done: number;
  total: number;
  /** A CSS colour — usually a token. */
  color: string;
};

export function Rings({
  rings,
  size = 148,
  stroke = 13,
  gap = 4,
  children,
}: {
  rings: Ring[];
  size?: number;
  stroke?: number;
  gap?: number;
  /** Drawn in the hole in the middle. */
  children?: React.ReactNode;
}) {
  const centre = size / 2;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
        // Start at twelve o'clock and run clockwise, like every clock and
        // every ring anyone has closed before.
        className="-rotate-90"
        role="img"
        aria-label={rings.map((ring) => `${ring.label} ${ring.done} of ${ring.total}`).join(", ")}
      >
        {rings.map((ring, index) => {
          const radius = centre - stroke / 2 - index * (stroke + gap);
          const circumference = 2 * Math.PI * radius;
          const fraction = ring.total === 0 ? 0 : Math.min(1, ring.done / ring.total);
          return (
            <g key={ring.label}>
              <circle
                cx={centre}
                cy={centre}
                r={radius}
                fill="none"
                stroke={ring.color}
                strokeOpacity={0.16}
                strokeWidth={stroke}
              />
              <circle
                cx={centre}
                cy={centre}
                r={radius}
                fill="none"
                stroke={ring.color}
                strokeWidth={stroke}
                // A closed ring has no ends: round caps on a full circle
                // overlap at twelve o'clock and show as a seam.
                strokeLinecap={fraction >= 1 ? "butt" : "round"}
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - fraction)}
                // A round cap draws a dot even at zero length; hide the arc
                // entirely until there is something to show.
                opacity={fraction === 0 ? 0 : 1}
                // Drawn in from empty on arrival, each ring a beat after the
                // one outside it; after that, changes ease from where they are.
                className="ring-draw"
                style={
                  {
                    "--circumference": circumference,
                    animationDelay: `${index * 90}ms`,
                    transition:
                      "stroke-dashoffset 700ms var(--ease-out-quint), opacity 200ms linear",
                  } as React.CSSProperties
                }
              />
            </g>
          );
        })}
      </svg>
      {children ? (
        <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
      ) : null}
    </div>
  );
}
