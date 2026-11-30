import Image from "next/image";

import { areaIcon } from "@/lib/area-icon";
import { categoryGradient } from "@/lib/category-color";
import type { Measure } from "@/lib/measure";

/**
 * The face of a goal: its photo if it has one, its life area's gradient if
 * not. The gradient is not a placeholder to apologise for — two soft lights
 * give it depth so a board with no photos still looks like a board.
 */
/**
 * Four ways to dress a cover that has no photo. Two goals in the same life
 * area share a colour; without this they would also share a face. Which one
 * a goal gets is fixed by its id, so it is the same every time it is drawn.
 */
const DRESS = [
  {
    angle: 135,
    icon: "-right-[6%] top-[8%] h-[70%]",
    light: "-right-10 -top-16",
    shade: "-bottom-20 -left-10",
  },
  {
    angle: 165,
    icon: "-left-[8%] bottom-[14%] h-[78%] -rotate-12",
    light: "-left-12 -top-16",
    shade: "-bottom-20 -right-10",
  },
  {
    angle: 105,
    icon: "left-1/2 top-1/2 h-[96%] -translate-x-1/2 -translate-y-1/2",
    light: "-bottom-16 -right-10",
    shade: "-left-10 -top-20",
  },
  {
    angle: 200,
    icon: "right-[4%] top-[6%] h-[48%] rotate-6",
    light: "-left-10 -bottom-16",
    shade: "-right-10 -top-20",
  },
];

function dressFor(seed: string | undefined) {
  if (!seed) return DRESS[0];
  let sum = 0;
  for (const char of seed) sum += char.charCodeAt(0);
  return DRESS[sum % DRESS.length];
}

export function GoalCover({
  imageUrl,
  slot,
  area,
  seed,
  sizes,
  priority,
  className = "",
  children,
}: {
  imageUrl?: string | null;
  slot: number | null | undefined;
  /** The life area's name, for the icon a cover wears when it has no photo. */
  area?: string | null;
  /** The goal's id: picks which of the cover's faces it wears. */
  seed?: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const dress = dressFor(seed);
  return (
    <div
      className={`relative isolate overflow-hidden ${className}`}
      style={{ background: categoryGradient(slot, dress.angle) }}
    >
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt=""
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      ) : (
        <>
          <span
            aria-hidden
            className={`absolute h-48 w-48 rounded-full bg-white/25 blur-2xl ${dress.light}`}
          />
          <span
            aria-hidden
            className={`absolute h-48 w-48 rounded-full bg-black/25 blur-2xl ${dress.shade}`}
          />
          <svg
            viewBox="0 0 24 24"
            aria-hidden
            className={`absolute text-white/20 ${dress.icon}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={areaIcon(area)} />
          </svg>
        </>
      )}
      {/* Text sits on the cover, so the bottom is darkened enough to carry
          white type. A photo can be anything and gets the full scrim; a
          gradient is a known colour and needs far less — a heavy one only
          turns it to mud. */}
      <span
        aria-hidden
        className={`absolute inset-0 bg-gradient-to-t ${
          imageUrl
            ? "from-black/75 via-black/20 to-black/10"
            : "from-black/45 via-black/5 to-transparent"
        }`}
      />
      <div className="relative h-full">{children}</div>
    </div>
  );
}

/** A small ring with the percentage inside, for sitting on a cover. */
export function ProgressDial({
  done,
  total,
  size = 48,
}: {
  done: number;
  total: number;
  size?: number;
}) {
  const stroke = 4.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const fraction = total === 0 ? 0 : done / total;

  return (
    <span
      className="relative grid shrink-0 place-items-center rounded-full bg-black/35 backdrop-blur-md"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${done} of ${total} steps done`}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="white"
          strokeOpacity={0.25}
          strokeWidth={stroke}
        />
        {fraction > 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="white"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - fraction)}
          />
        ) : null}
      </svg>
      <span className="relative font-display text-[13px] font-bold tabular-nums text-white">
        {done}/{total}
      </span>
    </span>
  );
}

/** The goal's own number, on its cover: "37 / 150 workouts" over a thin bar. */
export function MeasureBadge({ measure }: { measure: Measure }) {
  return (
    <span
      className="block shrink-0 rounded-2xl bg-black/35 px-3 py-2 text-right text-white backdrop-blur-md"
      role="img"
      aria-label={`${measure.value} of ${measure.target} ${measure.label}`}
    >
      <span className="block font-display text-xl font-bold leading-none tabular-nums">
        {measure.value}
        <span className="text-[13px] font-semibold text-white/70">/{measure.target}</span>
      </span>
      <span className="mt-0.5 block max-w-28 truncate text-[11px] font-semibold text-white/85">
        {measure.label}
      </span>
      <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-white/25">
        <span
          className="block h-full rounded-full bg-white"
          style={{ width: `${measure.fraction * 100}%` }}
        />
      </span>
    </span>
  );
}

/**
 * The mark of the one goal that would define the year. It sits on covers —
 * photos and gradients — in both themes, so it keeps one bright gold rather
 * than following the light theme's darker text gold.
 */
export function BigOneChip() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#ffc53d] px-2.5 py-1 text-[11px] font-bold text-[#1c1300]">
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor" aria-hidden>
        <path d="M12 2l2.9 6.300 6.900.800-5.100 4.700 1.400 6.800L12 17.200 5.900 20.600l1.400-6.800L2.200 9.100l6.900-.8z" />
      </svg>
      The big one
    </span>
  );
}
