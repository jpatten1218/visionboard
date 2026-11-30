"use client";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center pad-safe-x">
      <h1 className="font-display text-2xl font-bold tracking-tight">That didn&apos;t load.</h1>
      <p className="max-w-xs text-sm text-muted text-pretty">{error.message}</p>
      <button
        onClick={reset}
        className="pressable min-h-12 rounded-full bg-accent px-7 text-[15px] font-semibold text-accent-fg"
      >
        Try again
      </button>
    </main>
  );
}
