"use client";

import Image from "next/image";
import { useRef } from "react";

/**
 * A photo you can open. Tapping any picture on the page — a 44px row marker
 * included — fills the screen with it, which is what makes the small ones
 * worth having rather than decorative.
 *
 * A native <dialog> rather than a hand-rolled overlay: it brings its own
 * backdrop, its own top layer, Escape to close, and focus handling, none of
 * which a div would get right.
 */
export function PhotoView({
  src,
  title,
  className,
  width,
  height,
  sizes,
  children,
}: {
  src: string;
  title: string;
  /** Applied to the thumbnail, so each caller keeps its own shape. */
  className: string;
  width: number;
  height: number;
  sizes: string;
  /** Rendered over the thumbnail — the strip puts its caption here. */
  children?: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label={`Open the photo of ${title}`}
        className={`relative block overflow-hidden ${className}`}
      >
        <Image
          src={src}
          alt=""
          width={width}
          height={height}
          sizes={sizes}
          className="h-full w-full object-cover"
        />
        {children}
      </button>

      <dialog
        ref={dialog}
        onClick={() => dialog.current?.close()}
        className="max-h-none max-w-none bg-transparent backdrop:bg-black/90 open:fixed open:inset-0 open:m-0 open:grid open:h-full open:w-full open:place-items-center"
      >
        {/* Fills the screen rather than sitting at whatever size the file
            happens to be — object-contain keeps it undistorted whichever way
            up the photo was taken. */}
        <figure className="m-0 w-full px-4">
          <Image
            src={src}
            alt={title}
            width={1600}
            height={1600}
            sizes="100vw"
            className="max-h-[78dvh] w-full rounded-xl object-contain"
          />
          <figcaption className="mt-3 text-center text-sm text-white/80">{title}</figcaption>
        </figure>
      </dialog>
    </>
  );
}
