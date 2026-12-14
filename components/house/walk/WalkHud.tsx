"use client";

import type { MutableRefObject } from "react";
import type { WalkInput } from "./Walker";

const PAD: { key: keyof WalkInput; label: string; area: string }[] = [
  { key: "forward", label: "▲", area: "col-start-2" },
  { key: "left", label: "◀", area: "col-start-1 row-start-2" },
  { key: "back", label: "▼", area: "col-start-2 row-start-2" },
  { key: "right", label: "▶", area: "col-start-3 row-start-2" },
];

export function WalkHud({
  walk,
  inside,
  firstPerson,
  floors,
  input,
  onStart,
  onStop,
  onToggleView,
  onDoor,
}: {
  walk: boolean;
  inside: boolean;
  firstPerson: boolean;
  floors: number;
  input: MutableRefObject<WalkInput>;
  onStart: (inside: boolean) => void;
  onStop: () => void;
  onToggleView: () => void;
  onDoor: () => void;
}) {
  if (!walk) {
    return (
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
        <button
          type="button"
          onClick={() => onStart(false)}
          className="rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-blue-700"
        >
          Walk around as a character
        </button>
        <button
          type="button"
          onClick={() => onStart(true)}
          className="rounded-full bg-white/90 px-5 py-2.5 text-sm font-semibold text-neutral-800 shadow-lg backdrop-blur hover:bg-white"
        >
          Go inside
        </button>
      </div>
    );
  }
  const hold = (k: keyof WalkInput, v: boolean) => () => (input.current[k] = v);
  return (
    <>
      <div className="pointer-events-none absolute left-3 top-3 max-w-[260px] rounded-xl bg-black/55 p-3 text-xs leading-relaxed text-white backdrop-blur">
        <p className="font-semibold">{inside ? "Inside your home" : "Outside your home"}</p>
        <p className="mt-1 text-white/80">
          WASD or arrow keys to walk, Shift to run, drag to look, V to switch view.
          {inside ? " Walk out the front door to leave." : " Walk up to the front door to go in."}
          {inside && floors > 1 ? " The stairs are along the back wall." : ""}
        </p>
      </div>
      <div className="absolute right-3 top-3 flex flex-col items-end gap-2">
        <button type="button" onClick={onStop} className="rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-neutral-800 shadow hover:bg-white">
          Exit walk mode
        </button>
        <button type="button" onClick={onToggleView} className="rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-neutral-800 shadow hover:bg-white">
          {firstPerson ? "Third person view" : "First person view"}
        </button>
        <button type="button" onClick={onDoor} className="rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-blue-700">
          {inside ? "Go outside" : "Go inside"}
        </button>
      </div>
      <div className="absolute bottom-4 left-4 grid select-none grid-cols-3 grid-rows-2 gap-1.5">
        {PAD.map((b) => (
          <button
            key={b.key}
            type="button"
            aria-label={b.key}
            className={`${b.area} h-11 w-11 touch-none rounded-lg bg-white/80 text-neutral-800 shadow active:bg-white`}
            onPointerDown={hold(b.key, true)}
            onPointerUp={hold(b.key, false)}
            onPointerLeave={hold(b.key, false)}
            onPointerCancel={hold(b.key, false)}
          >
            {b.label}
          </button>
        ))}
      </div>
    </>
  );
}
