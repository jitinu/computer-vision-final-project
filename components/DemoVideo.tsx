"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export const DEMO_VIDEO_SRC = "/demo/housevision-demo.mp4";
export const DEMO_POSTER_SRC = "/demo/housevision-demo-poster.jpg";

export function DemoVideoButton() {
  const [open, setOpen] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-full bg-sky-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm transition hover:bg-sky-500"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 4.5v15l12.5-7.5z" fill="currentColor" />
        </svg>
        Demo video
      </button>
      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="HouseVision demo video"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          >
            <div className="relative w-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="absolute -top-11 right-0 rounded-full bg-white/10 px-3 py-1.5 text-sm text-white transition hover:bg-white/20"
              >
                Close
              </button>
              <video
                ref={video}
                src={DEMO_VIDEO_SRC}
                poster={DEMO_POSTER_SRC}
                controls
                autoPlay
                playsInline
                className="mx-auto aspect-video max-h-[80vh] w-full rounded-xl bg-black shadow-2xl"
              />
              <p className="mt-3 text-center text-xs text-white/60">
                Music: &ldquo;Inspired&rdquo; by Kevin MacLeod (incompetech.com), licensed under{" "}
                <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
                  CC BY 4.0
                </a>
                . The drone flight and interior are an artistic preview.
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
