import type { HouseParams } from "@/lib/house-params";
import { isEastAsian, isSoutheastAsian, isTimberFramed } from "@/lib/styles";
import { layoutOpenings, WINDOW_SIZE, type Face, type Opening } from "../layout";

/** Axis-aligned box on the floor plan: [minX, minZ, maxX, maxZ] in house coordinates (meters). */
export type Rect = [number, number, number, number];

export type ItemKind =
  | "sofa"
  | "lowTable"
  | "floorCushions"
  | "coffeeTable"
  | "rug"
  | "tvUnit"
  | "fireplace"
  | "armchair"
  | "floorLamp"
  | "plant"
  | "diningTable"
  | "counter"
  | "upperCabinets"
  | "fridge"
  | "island"
  | "bed"
  | "nightstand"
  | "wardrobe"
  | "desk"
  | "bookshelf"
  | "console";

export interface Item {
  kind: ItemKind;
  floor: number;
  /** Center on the floor plan. */
  x: number;
  z: number;
  /** Size along local x (width) and local z (depth) before rotation. */
  w: number;
  d: number;
  /** Rotation about y in radians. Furniture "faces" local +z. */
  rot: number;
  /** Whether the player can walk through it (rugs). */
  walkable?: boolean;
  seats?: number;
}

export interface Partition {
  floor: number;
  /** Wall from a to b along one axis, with an optional door gap [g0, g1] along the same axis. */
  a: [number, number];
  b: [number, number];
  gap?: [number, number];
}

export interface Stairs {
  /** Runs along x on the back wall from xb (bottom) to xt (top). */
  xb: number;
  xt: number;
  z0: number;
  z1: number;
  /** Flat landing at the top, beyond xt. */
  landing: Rect;
  steps: number;
  /** Ground-floor side rail starts here, leaving the bottom steps open from the front. */
  railFrom: number;
  /** Upstairs guard rail ends here, leaving the top steps open from the upper floor. */
  guardTo: number;
}

export interface Hole {
  face: Face;
  floor: number;
  t: number;
  w: number;
  h: number;
  /** Bottom of the hole above the floor of its level. */
  sill: number;
  kind: Opening["kind"];
}

export interface InteriorPlan {
  T: number;
  inner: Rect;
  levels: number;
  ceiling: number;
  doorX: number;
  holes: Hole[];
  items: Item[];
  partitions: Partition[];
  stairs: Stairs | null;
  lights: { floor: number; x: number; z: number; kind: "pendant" | "down" }[];
  /** Colliders per walkable level, rails and stairs included. */
  colliders: Rect[][];
}

const T = 0.2;

/** Raises a ground-level interior floor above the paved pad laid around the house. */
export function floorLift(p: HouseParams) {
  return Math.max(0, 0.09 - p.base);
}

export function doorSize(p: HouseParams): [number, number] {
  const flat = p.roof === "flat" || p.roof === "shed";
  if (flat) return [1.8, 2.45];
  if (isEastAsian(p.style)) return [1.7, 2.15];
  if (isSoutheastAsian(p.style)) return [p.style === "filipino" ? 1.0 : 1.4, 2.1];
  if (p.style === "mediterranean") return [1.3, 2.4];
  if (p.style === "indian") return [1.5, 2.4];
  return [1.05, 2.2];
}

function holesOf(p: HouseParams, openings: Opening[]): Hole[] {
  const fh = p.floorHeight;
  const [dw, dh] = doorSize(p);
  const [ww, wh] = WINDOW_SIZE[p.style];
  return openings.map((o) => {
    if (o.kind === "door") return { face: o.face, floor: o.floor, t: o.t, w: dw, h: dh, sill: 0, kind: o.kind };
    if (o.kind === "balcony-door") return { face: o.face, floor: o.floor, t: o.t, w: 1.7, h: 2.45, sill: 0, kind: o.kind };
    const w = o.w ?? ww;
    const h = Math.min(o.h ?? wh, fh - 0.75);
    const sill = Math.max(0.35, Math.min(fh * 0.52 - h / 2, fh - 0.3 - h));
    return { face: o.face, floor: o.floor, t: o.t, w, h, sill, kind: o.kind };
  });
}

/** World (house) x/z of position t along a facade. */
export function alongFace(p: HouseParams, face: Face, t: number, inset = 0): [number, number] {
  switch (face) {
    case "front":
      return [t, p.depth / 2 - inset];
    case "back":
      return [-t, -p.depth / 2 + inset];
    case "right":
      return [p.width / 2 - inset, -t];
    case "left":
      return [-p.width / 2 + inset, t];
  }
}

function footprint(it: Item): Rect {
  const c = Math.abs(Math.cos(it.rot)), s = Math.abs(Math.sin(it.rot));
  const hw = (it.w * c + it.d * s) / 2, hd = (it.w * s + it.d * c) / 2;
  return [it.x - hw, it.z - hd, it.x + hw, it.z + hd];
}

const overlaps = (a: Rect, b: Rect) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

export function planInterior(p: HouseParams): InteriorPlan {
  const { openings } = layoutOpenings(p);
  const holes = holesOf(p, openings);
  const fh = p.floorHeight;
  const levels = Math.min(p.floors, 2);
  const x0 = -p.width / 2 + T, x1 = p.width / 2 - T, z0 = -p.depth / 2 + T, z1 = p.depth / 2 - T;
  const frontDoor = holes.find((h) => h.face === "front" && h.kind === "door");
  const doorX = frontDoor?.t ?? 0;
  const items: Item[] = [];
  const partitions: Partition[] = [];
  const lights: InteriorPlan["lights"] = [];
  const asian = isTimberFramed(p.style);
  const hearth = ["cabin", "tudor", "victorian", "colonial", "modern"].includes(p.style);

  // Living area goes on the wider side of the front door, kitchen and dining on the other.
  const s = doorX > 0.2 ? -1 : doorX < -0.2 ? 1 : -1;
  const livSpan: [number, number] = s < 0 ? [x0, doorX - 0.85] : [doorX + 0.85, x1];
  const kitSpan: [number, number] = s < 0 ? [doorX + 0.85, x1] : [x0, doorX - 0.85];
  const sideWall = s < 0 ? x0 : x1;
  const otherWall = s < 0 ? x1 : x0;

  // Windows on a wall between two positions block tall furniture there.
  const blocked = (face: Face, floor: number, a: number, b: number, from = 0.9) =>
    holes.some((h) => {
      if (h.face !== face || h.floor !== floor || h.sill + h.h < from) return false;
      const [hx, hz] = alongFace(p, face, h.t);
      const c = face === "front" || face === "back" ? hx : hz;
      return c + h.w / 2 > Math.min(a, b) - 0.05 && c - h.w / 2 < Math.max(a, b) + 0.05;
    });
  const sideFace = (sign: number): Face => (sign < 0 ? "left" : "right");

  let stairs: Stairs | null = null;
  let backUsedLiv = 0;
  if (levels > 1) {
    const steps = Math.ceil(fh / 0.19);
    const tread = 0.27;
    const run = (steps - 1) * tread;
    const landing = 1.0;
    // Bottom faces the middle of the house, top meets a landing in the corner.
    const xt = sideWall - s * landing;
    const xb = xt - s * run;
    const zs0 = z0, zs1 = z0 + 1.05;
    const land: Rect = s < 0 ? [x0, zs0, xt, zs1] : [xt, zs0, x1, zs1];
    stairs = { xb, xt, z0: zs0, z1: zs1, landing: land, steps, railFrom: xb + s * 3 * tread, guardTo: xt - s * 0.6 };
    backUsedLiv = 1.05;
  }

  // Kitchen along the back wall on the kitchen side.
  const backZ = z0 + 0.31;
  const kA = otherWall;
  const kDir = s;
  const kitLimit = stairs ? stairs.xb - s * 0.5 : doorX + s * 0.6;
  const kLen = Math.min(4.8, Math.abs(kitLimit - kA));
  if (kLen >= 1.8) {
    const fridgeW = 0.85;
    const fx = kA + kDir * (fridgeW / 2 + 0.02);
    if (!blocked("back", 0, fx - 0.45, fx + 0.45)) items.push({ kind: "fridge", floor: 0, x: fx, z: z0 + 0.34, w: fridgeW, d: 0.68, rot: 0 });
    const cA = kA + kDir * (items.at(-1)?.kind === "fridge" ? fridgeW + 0.04 : 0.02);
    const cLen = kLen - Math.abs(cA - kA);
    const cx = cA + (kDir * cLen) / 2;
    items.push({ kind: "counter", floor: 0, x: cx, z: backZ, w: cLen, d: 0.62, rot: 0 });
    if (!blocked("back", 0, cA, cA + kDir * cLen, 1.4)) items.push({ kind: "upperCabinets", floor: 0, x: cx, z: z0 + 0.18, w: cLen, d: 0.36, rot: 0, walkable: true });
    const islandW = Math.min(2.4, cLen - 0.4);
    const iz = z0 + 0.62 + 1.05 + 0.45;
    if (islandW >= 1.2 && p.depth >= 6.5) {
      items.push({ kind: "island", floor: 0, x: cx, z: iz, w: islandW, d: 0.95, rot: 0, seats: Math.max(2, Math.floor(islandW / 0.6)) });
      lights.push({ floor: 0, x: cx, z: iz, kind: "pendant" });
    }
    lights.push({ floor: 0, x: cx, z: z0 + 1.2, kind: "down" });
  }

  // Dining in front of the kitchen.
  const kitW = Math.abs(kitSpan[1] - kitSpan[0]);
  const dz = (z1 + (z0 + 3.1)) / 2;
  if (kitW >= 2.0 && z1 - (z0 + 3.1) >= 2.3) {
    const tw = Math.min(2.0, kitW - 1.3);
    const dx = (kitSpan[0] + kitSpan[1]) / 2;
    if (tw >= 1.0) {
      items.push({ kind: "diningTable", floor: 0, x: dx, z: dz, w: tw, d: 0.95, rot: 0, seats: tw >= 1.7 ? 6 : 4 });
      lights.push({ floor: 0, x: dx, z: dz, kind: "pendant" });
    }
  }

  // One-floor homes get a bedroom corner behind a partition in the back of the living side.
  const bedroomCorner = Math.abs(livSpan[1] - livSpan[0]) >= 1.6 && p.floors === 1 && p.depth >= 7;
  if (bedroomCorner) backUsedLiv = 2.7;

  // Living room on the other side, facing a media or fireplace wall.
  const livW = Math.abs(livSpan[1] - livSpan[0]);
  const lz0 = z0 + backUsedLiv + 0.7;
  const lDepth = z1 - lz0;
  if (livW >= 2.2 && lDepth >= 2.2) {
    const lzc = lz0 + lDepth / 2;
    const featureX = sideWall;
    const sofaLen = Math.min(2.6, lDepth - 0.5);
    const gap = Math.min(livW - 1.0, 3.0);
    const faceRot = s < 0 ? -Math.PI / 2 : Math.PI / 2; // sofa looks toward the side wall
    const feat: ItemKind = hearth ? "fireplace" : "tvUnit";
    if (!blocked(sideFace(s), 0, lzc - 1, lzc + 1) || feat === "tvUnit")
      items.push({ kind: feat, floor: 0, x: featureX - s * (feat === "fireplace" ? 0.3 : 0.25), z: lzc, w: feat === "fireplace" ? 1.9 : 2.0, d: feat === "fireplace" ? 0.6 : 0.45, rot: faceRot + Math.PI });
    if (asian) {
      const cx = sideWall - s * (gap / 2 + 0.6);
      items.push({ kind: "rug", floor: 0, x: cx, z: lzc, w: Math.min(3, livW - 0.6), d: Math.min(3.4, lDepth - 0.4), rot: 0, walkable: true });
      items.push({ kind: "lowTable", floor: 0, x: cx, z: lzc, w: 1.3, d: 0.85, rot: 0 });
      items.push({ kind: "floorCushions", floor: 0, x: cx, z: lzc, w: 2.1, d: 1.7, rot: 0, walkable: true });
    } else {
      const sx = sideWall - s * (gap + 0.55);
      items.push({ kind: "rug", floor: 0, x: sideWall - s * (gap / 2 + 0.6), z: lzc, w: Math.min(3.2, gap + 0.6), d: Math.min(3.2, lDepth - 0.4), rot: 0, walkable: true });
      items.push({ kind: "sofa", floor: 0, x: sx, z: lzc, w: sofaLen, d: 0.95, rot: faceRot });
      items.push({ kind: "coffeeTable", floor: 0, x: sx + s * (0.95 / 2 + 0.55 + 0.3), z: lzc, w: 1.1, d: 0.6, rot: faceRot });
      if (lDepth > 3.6) items.push({ kind: "armchair", floor: 0, x: sideWall - s * (gap / 2 + 0.6), z: Math.min(z1 - 0.6, lzc + sofaLen / 2 + 0.6), w: 0.85, d: 0.85, rot: Math.PI - s * 0.4 });
      items.push({ kind: "floorLamp", floor: 0, x: sx - s * 0.2, z: lzc - sofaLen / 2 - 0.35, w: 0.4, d: 0.4, rot: 0 });
    }
    items.push({ kind: "plant", floor: 0, x: sideWall - s * 0.45, z: z1 - 0.45, w: 0.6, d: 0.6, rot: 0 });
    lights.push({ floor: 0, x: sideWall - s * (gap / 2 + 0.6), z: lzc, kind: "down" });
  }
  lights.push({ floor: 0, x: doorX, z: z1 - 1.2, kind: "down" });
  if (bedroomCorner) {
    const bz1 = z0 + 2.7;
    const px = s < 0 ? doorX - 0.85 : doorX + 0.85;
    partitions.push({ floor: 0, a: [sideWall, bz1], b: [px, bz1], gap: s < 0 ? [px - 1.0, px - 0.1] : [px + 0.1, px + 1.0] });
    partitions.push({ floor: 0, a: [px, z0], b: [px, bz1] });
    const bx = (sideWall + px) / 2;
    if (Math.abs(px - sideWall) >= 2.4) {
      items.push({ kind: "bed", floor: 0, x: bx, z: z0 + 1.1, w: 1.6, d: 2.05, rot: 0 });
      lights.push({ floor: 0, x: bx, z: z0 + 1.4, kind: "down" });
    }
  }
  // A console by the door.
  if (Math.abs(doorX - sideWall) > 2.6) items.push({ kind: "console", floor: 0, x: doorX + s * 1.5, z: z1 - 0.22, w: 1.1, d: 0.36, rot: Math.PI });

  // Upstairs: bedroom loft.
  if (levels > 1 && stairs) {
    const f = 1;
    const kx = (kitSpan[0] + kitSpan[1]) / 2;
    const bedX = otherWall + s * 1.15;
    const bedZ = Math.min(z1 - 1.6, (z0 + z1) / 2 + 0.3);
    items.push({ kind: "rug", floor: f, x: bedX + s * 0.4, z: bedZ, w: 2.6, d: 2.8, rot: 0, walkable: true });
    items.push({ kind: "bed", floor: f, x: bedX, z: bedZ, w: 1.8, d: 2.1, rot: s < 0 ? -Math.PI / 2 : Math.PI / 2 });
    for (const k of [-1, 1]) items.push({ kind: "nightstand", floor: f, x: otherWall + s * 0.27, z: bedZ + k * 1.25, w: 0.5, d: 0.42, rot: s < 0 ? -Math.PI / 2 : Math.PI / 2 });
    const wardLen = Math.min(2.4, kitW - 0.4);
    if (wardLen > 1 && !blocked("back", f, kx - wardLen / 2, kx + wardLen / 2)) items.push({ kind: "wardrobe", floor: f, x: kx, z: z0 + 0.32, w: wardLen, d: 0.6, rot: 0 });
    const deskX = (livSpan[0] + livSpan[1]) / 2;
    if (livW >= 1.8) {
      items.push({ kind: "desk", floor: f, x: deskX, z: z1 - 0.38, w: Math.min(1.6, livW - 0.4), d: 0.65, rot: Math.PI });
      items.push({ kind: "bookshelf", floor: f, x: sideWall - s * 0.2, z: (stairs.z1 + z1) / 2 - 0.4, w: 1.4, d: 0.36, rot: s < 0 ? Math.PI / 2 : -Math.PI / 2 });
    }
    items.push({ kind: "plant", floor: f, x: otherWall + s * 0.45, z: z1 - 0.45, w: 0.6, d: 0.6, rot: 0 });
    items.push({ kind: "armchair", floor: f, x: deskX + s * 0.2, z: (stairs.z1 + z1) / 2 + 0.2, w: 0.85, d: 0.85, rot: -s * 0.6 });
    lights.push({ floor: f, x: bedX + s * 0.6, z: bedZ, kind: "pendant" }, { floor: f, x: doorX, z: (z0 + z1) / 2, kind: "down" }, { floor: f, x: deskX, z: z1 - 1.2, kind: "down" });
  }

  // Keep the walk from the front door clear and everything inside the walls.
  const corridor: Rect = [doorX - 0.75, z1 - 2.2, doorX + 0.75, z1 + 1];
  const stairRect: Rect | null = stairs ? [Math.min(stairs.xb, stairs.xt) - 0.9 * (s > 0 ? 1 : 0), stairs.z0, Math.max(stairs.xb, stairs.xt) + 0.9 * (s < 0 ? 1 : 0), stairs.z1 + 0.6] : null;
  const fullStair: Rect | null = stairs ? [Math.min(stairs.xb, stairs.xt, stairs.landing[0]), stairs.z0, Math.max(stairs.xb, stairs.xt, stairs.landing[2]), stairs.z1 + 0.15] : null;
  const doorways: (Rect & { floor?: number })[] = partitions
    .filter((pt) => pt.gap && pt.a[1] === pt.b[1])
    .map((pt) => {
      const g = pt.gap!;
      return Object.assign([Math.min(g[0], g[1]), pt.a[1] - 0.8, Math.max(g[0], g[1]), pt.a[1] + 0.8] as Rect, { floor: pt.floor });
    });
  const kept: Item[] = [];
  for (const it of items) {
    const r = footprint(it);
    if (r[0] < x0 - 0.01 || r[2] > x1 + 0.01 || r[1] < z0 - 0.01 || r[3] > z1 + 0.01) continue;
    if (!it.walkable && it.floor === 0 && overlaps(r, corridor)) continue;
    if (!it.walkable && doorways.some((d) => d.floor === it.floor && overlaps(r, d))) continue;
    if (!it.walkable && stairRect && it.floor === 0 && overlaps(r, stairRect)) continue;
    if (fullStair && it.floor === 1 && overlaps(r, fullStair) && !it.walkable) continue;
    if (!it.walkable && kept.some((k) => k.floor === it.floor && !k.walkable && overlaps(footprint(k), r))) continue;
    kept.push(it);
  }

  const ceiling = (levels > 1 ? 2 : 1) * fh;
  const colliders: Rect[][] = Array.from({ length: levels }, () => []);
  for (const it of kept) {
    if (it.walkable || it.kind === "upperCabinets") continue;
    const r = footprint(it);
    const pad = it.kind === "rug" ? 0 : 0.02;
    colliders[it.floor].push([r[0] - pad, r[1] - pad, r[2] + pad, r[3] + pad]);
    // Chairs sit around the dining table; island stools only line its front.
    if (it.kind === "diningTable") {
      const ends = (it.seats ?? 4) >= 6 ? 0.45 : 0;
      colliders[it.floor].push([r[0] - ends, r[1] - 0.45, r[2] + ends, r[3] + 0.45]);
    }
    if (it.kind === "island") colliders[it.floor].push([r[0], r[1], r[2], r[3] + 0.5]);
  }
  for (const pt of partitions) {
    const horiz = pt.a[1] === pt.b[1];
    const lo = Math.min(horiz ? pt.a[0] : pt.a[1], horiz ? pt.b[0] : pt.b[1]);
    const hi = Math.max(horiz ? pt.a[0] : pt.a[1], horiz ? pt.b[0] : pt.b[1]);
    const segs: [number, number][] = pt.gap ? [[lo, Math.min(pt.gap[0], pt.gap[1])], [Math.max(pt.gap[0], pt.gap[1]), hi]] : [[lo, hi]];
    for (const [a, b] of segs) {
      if (b - a < 0.01) continue;
      const c = horiz ? pt.a[1] : pt.a[0];
      colliders[pt.floor].push(horiz ? [a, c - 0.07, b, c + 0.07] : [c - 0.07, a, c + 0.07, b]);
    }
  }
  if (stairs) {
    const span = (a: number, b: number): Rect => [Math.min(a, b), stairs.z1 - 0.04, Math.max(a, b), stairs.z1 + 0.06];
    colliders[0].push(span(stairs.railFrom, stairs.xt), stairs.landing, [stairs.xt - 0.05, stairs.z0, stairs.xt + 0.05, stairs.z1]);
    colliders[1].push(span(stairs.xb, stairs.guardTo), [stairs.xb - 0.06, stairs.z0, stairs.xb + 0.06, stairs.z1 + 0.06]);
  }

  return {
    T,
    inner: [x0, z0, x1, z1],
    levels,
    ceiling,
    doorX,
    holes,
    items: kept,
    partitions,
    stairs,
    lights,
    colliders,
  };
}
