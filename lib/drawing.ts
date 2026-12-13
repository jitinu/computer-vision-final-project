import type { DetectionResult } from "./types";

/** An opening as drawn, in fractions of the drawn wall: x from the left edge, y up from the ground. */
export interface DrawnOpening {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Row of windows it belongs to, counted from the ground (0 = bottom row). */
  row: number;
}

export interface DrawnFacade {
  /** Drawn wall height divided by drawn wall width. */
  aspect: number;
  /** Drawn roof height divided by half the wall width (rise over run), or null if not reported. */
  roofPitch: number | null;
  windows: DrawnOpening[];
  doors: DrawnOpening[];
  /** Number of separate rows of windows, read as the number of floors. */
  rows: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Reads the drawn front facade from the detector's boxes so the 3D house can follow the drawing. */
export function readDrawing(det: DetectionResult | null): DrawnFacade | null {
  if (!det?.is_house) return null;
  const house = det.boxes.find((b) => b.label === "house");
  if (!house) return null;
  const roof = det.boxes.find((b) => b.label === "roof");
  const normalized = det.boxes.every((b) => b.box.every((v) => v <= 1.0001));
  const [left, top, right, bottom] = house.box;
  // The detector's house box starts 35 px (of 256) above the walls; its roof box ends at the wall top.
  const wallTop = roof ? roof.box[3] : normalized && det.source === "live" ? top + 35 / 256 : top;
  const W = right - left;
  const H = bottom - wallTop;
  if (W <= 0 || H <= 0) return null;

  const read = (b: [number, number, number, number]): DrawnOpening => ({
    x: clamp01(((b[0] + b[2]) / 2 - left) / W),
    y: clamp01((bottom - (b[1] + b[3]) / 2) / H),
    w: clamp01((b[2] - b[0]) / W),
    h: clamp01((b[3] - b[1]) / H),
    row: 0,
  });
  const windows = det.boxes.filter((b) => b.label === "window").map((b) => read(b.box));
  const doors = det.boxes.filter((b) => b.label === "door").map((b) => read(b.box));

  // Group windows whose centers sit at clearly different heights into rows (floors).
  const sorted = [...windows].sort((a, b) => a.y - b.y);
  let rows = 0;
  let rowY = -Infinity;
  for (const w of sorted) {
    if (w.y - rowY > Math.max(0.22, w.h * 0.9)) {
      rows++;
      rowY = w.y;
    }
    w.row = rows - 1;
  }

  return {
    aspect: H / W,
    roofPitch: roof ? (wallTop - roof.box[1]) / (W / 2) : null,
    windows,
    doors,
    rows: Math.min(3, Math.max(1, rows)),
  };
}
