import type { HouseParams } from "@/lib/house-params";
import { STYLE_INFO } from "@/lib/styles";

export type Face = "front" | "back" | "right" | "left";

export interface Opening {
  face: Face;
  floor: number;
  t: number;
  kind: "window" | "door" | "balcony-door";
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
