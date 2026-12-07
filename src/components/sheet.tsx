"use client";

import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";

const CLOSE_MS = 260;
const DISMISS_DISTANCE = 110;

/**
 * The one bottom sheet. Anything that used to unfold in place — a picker, an
 * edit form, an add form — opens here instead: it comes up from the thumb,
 * covers the screen it belongs to, and goes away by being pulled down.
 *
 * Built on a native <dialog> so focus is trapped, the page behind is inert,
 * and Escape closes it, without any of that being re-implemented.
 *
 * A submit button carrying `data-sheet-close` closes the sheet as it submits.
 */
export function Sheet({
  title,
  trigger,
  triggerClassName,
  triggerLabel,
  children,
}: {
  title: string;
  /** What is tapped to open it. */
  trigger: React.ReactNode;
  triggerClassName?: string;
  /** Accessible name, when the trigger is not self-describing. */
  triggerLabel?: string;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ startY: number; offset: number } | null>(null);

  function open() {
    const node = dialog.current;
    if (!node) return;
    if (node.open) {
      // Still the modal on screen: nothing to do. Marked open but no longer
      // modal means it was detached and re-attached while open (a list that
      // re-ordered around it) — reset it so it can be opened again.
      if (node.matches(":modal")) return;
      node.close();
    }
    node.classList.remove("closing");
    node.style.transform = "";
    node.showModal();
  }

  function close() {
    const node = dialog.current;
    if (!node || !node.open) return;
    // Safari cannot yet animate a dialog out of the top layer, so the slide
    // down is played first and the dialog closed once it has finished.
    node.classList.add("closing");
    window.setTimeout(() => {
      node.close();
      node.classList.remove("closing");
      node.style.transform = "";
    }, CLOSE_MS);
  }

  // The on-screen keyboard does not resize the layout viewport on iOS, so a
  // sheet pinned to the bottom would sit underneath it. Lift it by however
  // much of the window the keyboard is covering.
  useEffect(() => {
    const viewport = window.visualViewport;
    const node = dialog.current;
    if (!viewport || !node) return;
    const lift = () => {
      const covered = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      node.style.setProperty("--keyboard", `${covered}px`);
    };
    viewport.addEventListener("resize", lift);
    viewport.addEventListener("scroll", lift);
    return () => {
      viewport.removeEventListener("resize", lift);
      viewport.removeEventListener("scroll", lift);
    };
  }, []);

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    // Capturing the pointer would swallow the close button's click.
    if ((event.target as HTMLElement).closest("button")) return;
    drag.current = { startY: event.clientY, offset: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const node = dialog.current;
    if (!drag.current || !node) return;
    const offset = Math.max(0, event.clientY - drag.current.startY);
    drag.current.offset = offset;
    node.style.transition = "none";
    node.style.transform = `translateY(${offset}px)`;
  }

  function onPointerUp() {
    const node = dialog.current;
    if (!drag.current || !node) return;
    const { offset } = drag.current;
    drag.current = null;
    node.style.transition = "";
    if (offset > DISMISS_DISTANCE) close();
    else node.style.transform = "";
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        aria-label={triggerLabel}
        className={triggerClassName}
      >
        {trigger}
      </button>

      <dialog
        ref={dialog}
        aria-label={title}
        className="sheet"
        // A tap on the dimmed area lands on the dialog element itself.
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onSubmit={(event) => {
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          if (submitter?.hasAttribute("data-sheet-close")) close();
        }}
      >
        {/* The keyboard lifts the sheet; it must also shorten it, or a tall
            sheet is pushed off the top of the screen with its own header. */}
        <div className="flex max-h-[calc(88dvh-var(--keyboard,0px))] flex-col">
          <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className="shrink-0 cursor-grab touch-none px-5 pb-3 pt-2.5"
          >
            <span aria-hidden className="mx-auto block h-1.5 w-10 rounded-full bg-muted/40" />
            <div className="mt-3 flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold tracking-tight">{title}</h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="pressable grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-sunk text-muted"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  aria-hidden
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
          </div>
          <div
            className="min-h-0 flex-1 overflow-y-auto scroll-touch px-5"
            style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1.25rem)" }}
          >
            {children}
          </div>
        </div>
      </dialog>
    </>
  );
}
