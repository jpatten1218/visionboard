"use client";

import { useEffect, useState } from "react";

/**
 * A submit button for things that cannot be taken back. The first tap arms
 * it and changes what it says; the second, within a few seconds, goes
 * through. No dialog to dismiss — but a single stray tap can no longer
 * delete a goal and everything under it.
 */
export function ConfirmButton({
  children,
  confirm = "Tap again to delete",
  className,
  ...rest
}: {
  children: React.ReactNode;
  /** What the button says once armed. */
  confirm?: string;
  className?: string;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "type" | "onClick">) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), 3500);
    return () => window.clearTimeout(timer);
  }, [armed]);

  return (
    <button
      {...rest}
      type="submit"
      // Deleting must not be held up by an unrelated invalid field.
      formNoValidate
      onClick={(event) => {
        if (armed) return;
        event.preventDefault();
        setArmed(true);
      }}
      className={`${className ?? ""} ${armed ? "!w-auto !px-3 !text-danger" : ""}`}
    >
      <span aria-live="polite">{armed ? confirm : children}</span>
    </button>
  );
}
