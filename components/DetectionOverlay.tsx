"use client";

import { useState } from "react";
import type { DetectionBox } from "@/lib/types";

const COLORS: Record<string, string> = {
  house: "#10b981",
  window: "#0ea5e9",
  door: "#f59e0b",
  roof: "#ef4444",
};

/** Draws detection boxes over the uploaded image. Accepts pixel or normalized (0-1) coordinates. */
export function DetectionOverlay({ src, boxes }: { src: string; boxes: DetectionBox[] }) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const normalized = boxes.length > 0 && boxes.every((b) => b.box.every((v) => v <= 1.0001));

  return (
    <div className="relative w-full overflow-hidden rounded-xl bg-neutral-100">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt="Uploaded house with detections"
        className="block h-auto w-full"
        onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
      />
      {size &&
        boxes.map((b, i) => {
          const [x1, y1, x2, y2] = normalized ? b.box : [b.box[0] / size.w, b.box[1] / size.h, b.box[2] / size.w, b.box[3] / size.h];
          const color = COLORS[b.label] ?? "#a855f7";
          return (
            <div
              key={i}
              className="pointer-events-none absolute rounded-sm border-2"
              style={{
                left: `${x1 * 100}%`,
                top: `${y1 * 100}%`,
                width: `${(x2 - x1) * 100}%`,
                height: `${(y2 - y1) * 100}%`,
                borderColor: color,
              }}
            >
              <span
                className="absolute -top-5 left-[-2px] whitespace-nowrap rounded-sm px-1 text-[10px] font-medium leading-4 text-white"
                style={{ background: color }}
              >
                {b.label}
                {b.confidence !== undefined ? ` ${Math.round(b.confidence * 100)}%` : ""}
              </span>
            </div>
          );
        })}
    </div>
  );
}
