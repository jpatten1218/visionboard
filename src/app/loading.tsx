/**
 * Shown the instant a tab is tapped, while the server reads the board. Every
 * screen here is dynamic, so without this a tap would sit on the old screen
 * until the new one was ready — which reads as a tap that did not register.
 */
export default function Loading() {
  return (
    <main className="flex-1 overflow-hidden pad-safe-x" aria-busy="true" aria-label="Loading">
      <div className="mx-auto w-full max-w-2xl animate-pulse px-4 pad-safe-top">
        <div className="pb-5 pt-5">
          <div className="h-3 w-24 rounded-full bg-surface" />
          <div className="mt-2.5 h-9 w-44 rounded-2xl bg-surface" />
        </div>
        <div className="h-44 rounded-3xl bg-surface" />
        <div className="mt-7 h-5 w-28 rounded-full bg-surface" />
        <div className="mt-3 h-64 rounded-3xl bg-surface" />
        <div className="mt-7 h-5 w-20 rounded-full bg-surface" />
        <div className="mt-3 h-40 rounded-3xl bg-surface" />
      </div>
    </main>
  );
}
