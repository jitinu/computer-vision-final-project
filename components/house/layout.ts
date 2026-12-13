import type { HouseParams } from "@/lib/house-params";
import { STYLE_INFO } from "@/lib/styles";

export type Face = "front" | "back" | "right" | "left";

export interface Opening {
  face: Face;
  floor: number;
  t: number;
  kind: "window" | "door" | "balcony-door";
  /** Window size in meters when it differs from the style default (drawn or enlarged windows). */
  w?: number;
  h?: number;
}

export const WINDOW_SIZE = Object.fromEntries(
  Object.entries(STYLE_INFO).map(([k, v]) => [k, v.window]),
) as Record<HouseParams["style"], [number, number]>;

export function faceLength(p: HouseParams, face: Face) {
  return face === "front" || face === "back" ? p.width : p.depth;
}

/**
 * Distributes the detected windows and doors over the four facades and floors.
 * Front gets the most windows, then back, then the sides. Doors take reserved slots.
 */
export function layoutOpenings(p: HouseParams): { openings: Opening[]; placedWindows: number; placedDoors: number } {
  return p.drawn ? layoutFromDrawing(p, p.drawn) : layoutSpread(p);
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Front facade copies the drawing: each drawn window and door keeps its horizontal spot, its size
 * and its row (floor). The sides and back, which the drawing does not show, get evenly spaced windows.
 */
function layoutFromDrawing(p: HouseParams, d: NonNullable<HouseParams["drawn"]>) {
  const [sw, sh] = WINDOW_SIZE[p.style];
  const fh = p.floorHeight;
  const half = p.width / 2 - 0.5;
  const openings: Opening[] = [];

  const doors = d.doors.length ? d.doors.slice(0, 3) : [{ x: 0.5, y: 0, w: 0.15, h: 0.4, row: 0 }];
  const doorTs: number[] = [];
  for (const dr of doors) {
    let t = clamp((dr.x - 0.5) * p.width, -half + 0.6, half - 0.6);
    if (doorTs.some((o) => Math.abs(o - t) < 2)) t = doorTs[0] + (t >= doorTs[0] ? 2 : -2);
    doorTs.push(clamp(t, -half + 0.6, half - 0.6));
    openings.push({ face: "front", floor: 0, t: doorTs[doorTs.length - 1], kind: "door" });
  }

  const rowsUsed = Math.max(1, d.rows);
  const front: Opening[] = [];
  for (const dw of d.windows) {
    const floor = Math.min(p.floors - 1, dw.row);
    // Sizes are relative to the drawn wall; scaled to the real wall, kept within sensible limits.
    const w = clamp(dw.w * p.width, 0.6, 2.6);
    const h = clamp(dw.h * rowsUsed * fh, 0.6, fh * 0.62);
    let t = clamp((dw.x - 0.5) * p.width, -half + w / 2, half - w / 2);
    if (floor === 0) {
      for (const dt of doorTs) {
        const gap = w / 2 + 1.0;
        if (Math.abs(t - dt) < gap) t = dt + (t >= dt ? gap : -gap);
      }
      t = clamp(t, -half + w / 2, half - w / 2);
    }
    front.push({ face: "front", floor, t, kind: "window", w, h });
  }
  // Extra floors chosen in the questions repeat the top drawn row of windows.
  const topRow = Math.min(p.floors, rowsUsed) - 1;
  const top = front.filter((o) => o.floor === topRow);
  for (let f = topRow + 1; f < p.floors; f++) {
    const src = top.length ? top : [{ face: "front" as Face, floor: f, t: 0, kind: "window" as const, w: sw, h: sh }];
    src.forEach((o) => front.push({ ...o, floor: f }));
  }
  if (p.balcony && p.floors > 1) {
    const upper = front.filter((o) => o.floor === 1).sort((a, b) => Math.abs(a.t - doorTs[0]) - Math.abs(b.t - doorTs[0]))[0];
    if (upper) {
      upper.kind = "balcony-door";
      delete upper.w;
      delete upper.h;
    } else front.push({ face: "front", floor: 1, t: doorTs[0], kind: "balcony-door" });
  }
  openings.push(...front);

  const scale = p.bigSideWindows ? 1.35 : 1;
  const w = Math.min(sw * scale, 2.6);
  const h = Math.min(sh * scale, fh * 0.65);
  for (const face of ["back", "right", "left"] as Face[]) {
    const L = faceLength(p, face);
    const fit = Math.max(0, Math.floor((L - 1.2) / (w + 0.8)));
    const n = Math.min(fit, face === "back" ? p.sideWindows : Math.max(1, p.sideWindows - 1));
    for (let floor = 0; floor < p.floors; floor++) {
      if (p.garage && face === "left" && floor === 0) continue;
      const usable = L - 1.2;
      for (let i = 0; i < n; i++) openings.push({ face, floor, t: -usable / 2 + (usable * (i + 0.5)) / n, kind: "window", w, h });
    }
  }
  return { openings, placedWindows: front.filter((o) => o.kind === "window").length, placedDoors: doors.length };
}

function layoutSpread(p: HouseParams): { openings: Opening[]; placedWindows: number; placedDoors: number } {
  const [ww] = WINDOW_SIZE[p.style];
  const doorFaces: Face[] = (["front", "back", "right", "left"] as Face[]).filter((f) => !(p.garage && f === "left"));
  const doorCount = Math.min(p.doors, doorFaces.length);
  const doorOn = new Set(doorFaces.slice(0, doorCount));
  const weights: Record<Face, number> = { front: 1, back: 0.8, right: 0.5, left: 0.5 };

  interface Group {
    face: Face;
    floor: number;
    cap: number;
    reserved: Opening["kind"] | null;
    count: number;
  }
  const groups: Group[] = [];
  for (const face of ["front", "back", "right", "left"] as Face[]) {
    const usable = faceLength(p, face) - 1.2;
    const slots = Math.max(0, Math.floor(usable / (ww + 0.8)));
    for (let floor = 0; floor < p.floors; floor++) {
      if (p.garage && face === "left" && floor === 0) continue;
      let reserved: Group["reserved"] = null;
      if (floor === 0 && doorOn.has(face)) reserved = "door";
      if (floor === 1 && face === "front" && p.balcony) reserved = "balcony-door";
      groups.push({ face, floor, cap: Math.max(0, slots - (reserved ? 1 : 0)), reserved, count: 0 });
    }
  }

  let placedWindows = 0;
  for (let i = 0; i < p.windows; i++) {
    let best: Group | null = null;
    let bestScore = Infinity;
    for (const g of groups) {
      if (g.count >= g.cap) continue;
      const score = (g.count + 1) / weights[g.face] + g.floor * 0.01;
      if (score < bestScore) {
        bestScore = score;
        best = g;
      }
    }
    if (!best) break;
    best.count++;
    placedWindows++;
  }

  const openings: Opening[] = [];
  for (const g of groups) {
    const n = g.count + (g.reserved ? 1 : 0);
    if (n === 0) continue;
    const usable = faceLength(p, g.face) - 1.2;
    const ts = Array.from({ length: n }, (_, i) => -usable / 2 + (usable * (i + 0.5)) / n);
    let reservedIdx = -1;
    if (g.reserved) {
      reservedIdx = ts.reduce((bi, t, i) => (Math.abs(t) < Math.abs(ts[bi]) ? i : bi), 0);
      openings.push({ face: g.face, floor: g.floor, t: ts[reservedIdx], kind: g.reserved });
    }
    ts.forEach((t, i) => {
      if (i !== reservedIdx) openings.push({ face: g.face, floor: g.floor, t, kind: "window" });
    });
  }
  return { openings, placedWindows, placedDoors: doorCount };
}
