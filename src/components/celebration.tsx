"use client";

import { useEffect, useRef, useState } from "react";

import { haptic } from "@/lib/haptics";

/**
 * Three sizes of moment, and most taps are none of them.
 *
 * - `note`   a line of text: the first tick of the day, the run moving on.
 * - `burst`  confetti and a line: the floor held, every ring closed.
 * - `finish` the full screen: a goal finished.
 *
 * Celebrating every tap turns it into wallpaper. These fire only when
 * something was actually earned.
 */
export type Moment = {
  size: "note" | "burst" | "finish";
  title: string;
  detail?: string;
};

const EVENT = "vb:celebrate";

export function celebrate(moment: Moment) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<Moment>(EVENT, { detail: moment }));
}

const COLORS = ["#ff6b35", "#ffc53d", "#34d67b", "#6ea2ff", "#b47cff", "#ff5e7e"];

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  angle: number;
  color: string;
  life: number;
};

/** One-shot confetti on a canvas. Stops and clears itself when it has fallen. */
function fire(canvas: HTMLCanvasElement, amount: number) {
  const context = canvas.getContext("2d");
  if (!context) return;

  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const width = (canvas.width = window.innerWidth * ratio);
  const height = (canvas.height = window.innerHeight * ratio);

  // Launched from the lower third, where the thumb just was.
  const originX = width / 2;
  const originY = height * 0.62;

  const pieces: Piece[] = Array.from({ length: amount }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
    const speed = (9 + Math.random() * 13) * ratio;
    return {
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: (5 + Math.random() * 6) * ratio,
      spin: (Math.random() - 0.5) * 0.4,
      angle: Math.random() * Math.PI,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      life: 1,
    };
  });

  let frame = 0;
  function tick() {
    context!.clearRect(0, 0, width, height);
    let alive = false;
    for (const piece of pieces) {
      piece.vy += 0.42 * ratio;
      piece.vx *= 0.985;
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.angle += piece.spin;
      if (frame > 50) piece.life -= 0.02;
      if (piece.life <= 0 || piece.y > height + 40) continue;
      alive = true;
      context!.save();
      context!.globalAlpha = Math.max(0, piece.life);
      context!.translate(piece.x, piece.y);
      context!.rotate(piece.angle);
      context!.fillStyle = piece.color;
      context!.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
      context!.restore();
    }
    frame += 1;
    if (alive && frame < 240) requestAnimationFrame(tick);
    else context!.clearRect(0, 0, width, height);
  }
  requestAnimationFrame(tick);
}

/** Mounted once, in the layout. Everything else just calls `celebrate`. */
export function CelebrationLayer() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [moment, setMoment] = useState<(Moment & { id: number }) | null>(null);

  useEffect(() => {
    let timer: number | undefined;

    function onCelebrate(event: Event) {
      const next = (event as CustomEvent<Moment>).detail;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      setMoment({ ...next, id: Date.now() });
      if (next.size !== "note") {
        haptic();
        if (!calm && canvas.current) fire(canvas.current, next.size === "finish" ? 160 : 80);
      }

      window.clearTimeout(timer);
      // A finished goal stays until it is dismissed; the smaller ones pass.
      if (next.size !== "finish") {
        timer = window.setTimeout(() => setMoment(null), next.size === "burst" ? 3200 : 2400);
      }
    }

    window.addEventListener(EVENT, onCelebrate);
    return () => {
      window.removeEventListener(EVENT, onCelebrate);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvas}
        aria-hidden
        className="pointer-events-none fixed inset-0 z-50 h-full w-full"
      />

      {moment && moment.size !== "finish" ? (
        <div
          key={moment.id}
          role="status"
          className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pad-safe-top"
        >
          <div className="animate-toast mt-3 flex max-w-sm items-center gap-3 rounded-full bg-foreground py-2.5 pl-3 pr-5 text-(--background) shadow-float">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-accent-fg">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M5 12.5l4.500 4.500L19 7.500" />
              </svg>
            </span>
            <span className="min-w-0">
              <span className="block font-display text-[15px] font-bold leading-tight">
                {moment.title}
              </span>
              {moment.detail ? (
                <span className="block text-[13px] leading-tight opacity-70">{moment.detail}</span>
              ) : null}
            </span>
          </div>
        </div>
      ) : null}

      {moment && moment.size === "finish" ? (
        <div
          key={moment.id}
          role="alertdialog"
          aria-label={moment.title}
          className="animate-rise fixed inset-0 z-40 grid place-items-center bg-background/90 px-8 text-center backdrop-blur-md"
        >
          <div>
            <span
              className="animate-pop mx-auto grid h-24 w-24 place-items-center rounded-full text-white"
              style={{ background: "linear-gradient(135deg, var(--flame-a), var(--gold))" }}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-11 w-11"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M6 21V4M6 4h11l-2.500 4L17 12H6" />
              </svg>
            </span>
            <p className="eyebrow mt-6 !text-gold">Goal finished</p>
            <h2 className="mt-1 font-display text-[2rem] font-bold leading-tight tracking-tight text-balance">
              {moment.title}
            </h2>
            {moment.detail ? (
              <p className="mx-auto mt-2 max-w-xs text-[15px] text-muted text-pretty">
                {moment.detail}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => setMoment(null)}
              className="pressable mt-8 min-h-13 rounded-full bg-accent px-10 text-base font-semibold text-accent-fg"
            >
              Keep going
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
