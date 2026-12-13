"use client";

import { useTexture } from "@react-three/drei";
import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import type { HouseParams } from "@/lib/house-params";
import { isEastAsian, isThatched, isTimberFramed } from "@/lib/styles";
import { seeded } from "@/lib/textures";

/** Paper lattice (hanji / shoji) panel texture. One repeat covers 0.9 m. */
function paperTexture(style: HouseParams["style"], wood: string) {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f4ecd9";
  g.fillRect(0, 0, S, S);
  const rand = seeded(7);
  for (let i = 0; i < 2500; i++) {
    g.fillStyle = `rgba(150,120,80,${rand() * 0.06})`;
    g.fillRect(rand() * S, rand() * S, 1 + rand() * 3, 1 + rand() * 3);
  }
  g.strokeStyle = wood;
  g.lineCap = "square";
  const line = (x1: number, y1: number, x2: number, y2: number, w: number) => {
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  };
  if (style === "japanese") {
    for (let i = 0; i <= 3; i++) line((S * i) / 3, 0, (S * i) / 3, S, 10);
    for (let j = 0; j <= 5; j++) line(0, (S * j) / 5, S, (S * j) / 5, 10);
  } else if (style === "chinese") {
    const n = 4;
    for (let i = 0; i <= n; i++) {
      line((S * i) / n, 0, (S * i) / n, S, 12);
      line(0, (S * i) / n, S, (S * i) / n, 12);
    }
    const q = S / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = i * q, y = j * q;
        line(x + q * 0.3, y + q * 0.3, x + q * 0.7, y + q * 0.3, 8);
        line(x + q * 0.3, y + q * 0.3, x + q * 0.3, y + q * 0.7, 8);
        line(x + q * 0.7, y + q * 0.7, x + q * 0.3, y + q * 0.7, 8);
        line(x + q * 0.7, y + q * 0.7, x + q * 0.7, y + q * 0.3, 8);
      }
  } else {
    // Korean changhoji: tight square grid with a framed center.
    const n = 6;
    for (let i = 0; i <= n; i++) {
      line((S * i) / n, 0, (S * i) / n, S, 8);
      line(0, (S * i) / n, S, (S * i) / n, 8);
    }
    g.fillStyle = "#f4ecd9";
    g.fillRect(S * 0.34, S * 0.34, S * 0.32, S * 0.32);
    g.lineWidth = 8;
    g.strokeRect(S * 0.34, S * 0.34, S * 0.32, S * 0.32);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** PBR texture sets in /public/textures (CC0, Poly Haven and ambientCG). Tile = meters covered by one repeat. */
export const TEXTURE_SETS = {
  stone: { tile: 2.2 },
  brick: { tile: 2 },
  plaster: { tile: 3 },
  siding: { tile: 2.4, rotate: true },
  logs: { tile: 2.6, rotate: true },
  roof_tiles: { tile: 2.2 },
  slate: { tile: 2.4 },
  paving: { tile: 2.4 },
  concrete: { tile: 4 },
  deck: { tile: 2.4 },
  bark: { tile: 1.2 },
  grass: { tile: 2.5 },
  sand: { tile: 4 },
  forest: { tile: 4 },
  asphalt: { tile: 5 },
  asian_tiles: { tile: 1.8 },
  barrel_tiles: { tile: 1.8 },
  cedar: { tile: 2 },
  dark_wood: { tile: 2.2, rotate: true },
  charred: { tile: 2 },
  cut_stone: { tile: 1.8 },
  thatch: { tile: 2.2 },
  bamboo: { tile: 1.6, rotate: true },
  teak: { tile: 2.2, rotate: true },
  sandstone: { tile: 2.4 },
} as const;

export type TextureKey = keyof typeof TEXTURE_SETS;
const KEYS = Object.keys(TEXTURE_SETS) as TextureKey[];

type MaterialName =
  | "wall"
  | "stone"
  | "brick"
  | "plaster"
  | "panel"
  | "slab"
  | "trim"
  | "roof"
  | "paving"
  | "concrete"
  | "deck"
  | "bark"
  | "wood"
  | "metal"
  | "door"
  | "glass"
  | "railGlass"
  | "water"
  | "poolTile"
  | "led"
  | "warmLight"
  | "soil"
  | "flame"
  | "cushion"
  | "asphalt"
  | "fabric"
  | "timber"
  | "cedar"
  | "charred"
  | "cutStone"
  | "paper"
  | "lacquer"
  | "gold"
  | "iron"
  | "ridge"
  | "lantern"
  | "thatch"
  | "bamboo"
  | "teak"
  | "sandstone"
  | "terracotta";

export interface Mats {
  m: Record<MaterialName, THREE.Material>;
  tile: Record<MaterialName, number>;
  textures: Record<TextureKey, { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture }>;
}

const Ctx = createContext<Mats | null>(null);

export function useMats() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useMats must be used inside <MaterialsProvider>");
  return v;
}

function luminance(hex: string) {
  const c = new THREE.Color(hex);
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

export function slabColor(trim: string) {
  return luminance(trim) > 0.5 ? trim : "#e9e4da";
}

const urls = Object.fromEntries(
  KEYS.flatMap((k) => [
    [`${k}:map`, `/textures/${k}/color.jpg`],
    [`${k}:normalMap`, `/textures/${k}/normal.jpg`],
    [`${k}:roughnessMap`, `/textures/${k}/rough.jpg`],
  ]),
);

export function MaterialsProvider({ p, children }: { p: HouseParams; children: ReactNode }) {
  const loaded = useTexture(urls) as Record<string, THREE.Texture>;

  const textures = useMemo(() => {
    const out = {} as Mats["textures"];
    for (const k of KEYS) {
      const set = TEXTURE_SETS[k] as { tile: number; rotate?: boolean };
      const t = { map: loaded[`${k}:map`], normalMap: loaded[`${k}:normalMap`], roughnessMap: loaded[`${k}:roughnessMap`] };
      for (const [slot, tex] of Object.entries(t)) {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = 8;
        tex.colorSpace = slot === "map" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        if (set.rotate) {
          tex.center.set(0.5, 0.5);
          tex.rotation = Math.PI / 2;
        }
        tex.needsUpdate = true;
      }
      out[k] = t;
    }
    return out;
  }, [loaded]);

  const value = useMemo<Mats>(() => {
    const pbr = (k: TextureKey, opts: THREE.MeshStandardMaterialParameters = {}) =>
      new THREE.MeshStandardMaterial({ ...textures[k], ...opts });
    const tile = {} as Record<MaterialName, number>;

    const wallKey: TextureKey =
      p.wallTexture === "stucco" ? "plaster" : p.wallTexture === "siding" ? "siding" : p.wallTexture === "logs" ? "logs" : p.wallTexture;
    const tintWall = wallKey === "plaster" || wallKey === "siding";
    const asian = isTimberFramed(p.style);
    const roofKey: TextureKey = isEastAsian(p.style)
      ? "asian_tiles"
      : isThatched(p.style)
        ? "thatch"
        : p.style === "mediterranean" || p.style === "vietnamese"
        ? "barrel_tiles"
        : p.style === "tudor" || p.style === "thai" || p.style === "indian" || (p.roof === "gable" && p.colors.roof === "#7a3b2e")
          ? "roof_tiles"
          : "slate";
    const age = p.era === "historic" ? 1 : p.era === "classic" ? 0.45 : 0;
    const aged = (hex: string, toward: string, amt: number) => new THREE.Color(hex).lerp(new THREE.Color(toward), amt * age);
    const wallColor = aged(p.colors.wall, "#9b9282", 0.22);
    const roofTint =
      roofKey === "slate"
        ? new THREE.Color("#b5b2ad").lerp(new THREE.Color(p.colors.roof), 0.3)
        : roofKey === "asian_tiles"
          ? new THREE.Color("#d4d8dc").lerp(new THREE.Color(p.colors.roof), 0.35)
          : roofKey === "thatch"
            ? new THREE.Color(1.75, 1.5, 1.05)
            : p.style === "thai"
              ? new THREE.Color("#ffffff").lerp(new THREE.Color(p.colors.roof), 0.35)
              : new THREE.Color("#ffffff");
    roofTint.lerp(new THREE.Color("#7c8457"), 0.25 * age).multiplyScalar(1 - 0.18 * age);
    const timberColor = asian ? aged(p.colors.trim, "#3a3128", 0.25) : aged("#5a4130", "#2f2720", 0.3);
    const paperTex = paperTexture(p.style, p.style === "chinese" ? "#7d1a14" : "#5b3f27");

    const render = (color: THREE.ColorRepresentation, roughness = 0.85) =>
      new THREE.MeshStandardMaterial({ color, roughness, normalMap: textures.plaster.normalMap, normalScale: new THREE.Vector2(0.35, 0.35) });

    const m: Record<MaterialName, THREE.Material> = {
      wall:
        wallKey === "plaster"
          ? render(wallColor)
          : pbr(wallKey, { color: tintWall ? wallColor : photoTint(wallKey, p.style).lerp(new THREE.Color("#9b9282"), 0.3 * age), roughness: 1 }),
      stone: pbr("stone", { color: "#a69c90", roughness: 1, normalScale: new THREE.Vector2(1.4, 1.4) }),
      brick: pbr("brick", { roughness: 1 }),
      plaster: render(wallColor),
      panel: pbr("plaster", {
        color: new THREE.Color(p.colors.roof).lerp(new THREE.Color("#8a8a86"), 0.3),
        roughness: 0.6,
        normalScale: new THREE.Vector2(0.3, 0.3),
      }),
      slab: render(slabColor(p.colors.trim), 0.7),
      trim: asian
        ? pbr("dark_wood", { color: new THREE.Color("#ffffff").lerp(timberColor, 0.55), roughness: 0.7 })
        : new THREE.MeshStandardMaterial({ color: aged(p.colors.trim, "#b8ad9a", 0.3), roughness: 0.55 + 0.3 * age }),
      roof: pbr(roofKey, { color: roofTint, roughness: 1 }),
      paving: pbr("paving", { color: "#d9d6cf", roughness: 0.9 }),
      concrete: pbr("concrete", { color: "#cfcac2", roughness: 1 }),
      deck: pbr("deck", { color: "#b3a08c", roughness: 0.85 }),
      bark: pbr("bark", { roughness: 1 }),
      wood: pbr("deck", { color: "#8f7a66", roughness: 0.8 }),
      metal: new THREE.MeshStandardMaterial({ color: "#2b2d30", metalness: 0.7, roughness: 0.35 }),
      door: new THREE.MeshStandardMaterial({ color: p.colors.door, roughness: 0.45 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: "#c4d3da",
        metalness: 0.92,
        roughness: 0.03,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.8,
      }),
      railGlass: new THREE.MeshPhysicalMaterial({
        color: "#d4e6ec",
        metalness: 0.1,
        roughness: 0.05,
        transparent: true,
        opacity: 0.28,
        envMapIntensity: 1.5,
        depthWrite: false,
      }),
      water: new THREE.MeshPhysicalMaterial({
        color: "#2b8fb3",
        metalness: 0.25,
        roughness: 0.04,
        clearcoat: 1,
        envMapIntensity: 1.3,
        normalMap: textures.plaster.normalMap,
        normalScale: new THREE.Vector2(0.15, 0.15),
      }),
      poolTile: new THREE.MeshStandardMaterial({ color: "#6fc3dc", roughness: 0.3 }),
      led: new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff1d6").multiplyScalar(3), toneMapped: false }),
      warmLight: new THREE.MeshStandardMaterial({ color: "#ffe6bd", emissive: "#ffcf8a", emissiveIntensity: 0.9, roughness: 0.3 }),
      soil: pbr("forest", { color: "#7a6a58", roughness: 1 }),
      flame: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff8a3d").multiplyScalar(4), toneMapped: false }),
      cushion: new THREE.MeshStandardMaterial({ color: p.colors.accent, roughness: 0.9 }),
      asphalt: pbr("asphalt", { color: "#9a9a9a", roughness: 1 }),
      fabric: new THREE.MeshStandardMaterial({ color: "#f3efe6", roughness: 0.95, side: THREE.DoubleSide }),
      timber: pbr("dark_wood", { color: new THREE.Color("#ffffff").lerp(timberColor, 0.6), roughness: 0.8 }),
      cedar: pbr("cedar", { color: aged("#a8957f", "#6d5f50", 0.4), roughness: 0.75 }),
      charred: pbr("charred", { color: "#9a9a9a", roughness: 0.9 }),
      cutStone: pbr("cut_stone", { color: aged("#d8d2c8", "#8f8a7e", 0.3), roughness: 1 }),
      paper: new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.9, emissive: "#ffd9a0", emissiveIntensity: 0.18, emissiveMap: paperTex }),
      lacquer: new THREE.MeshPhysicalMaterial({ color: aged(p.colors.trim, "#5e2a22", 0.3), roughness: 0.35, clearcoat: 0.6 }),
      gold: new THREE.MeshStandardMaterial({ color: "#c9a14a", metalness: 0.9, roughness: 0.3 }),
      iron: new THREE.MeshStandardMaterial({ color: "#1f1f1f", metalness: 0.6, roughness: 0.5 }),
      ridge: pbr("asian_tiles", { color: roofTint.clone().multiplyScalar(0.7), roughness: 1 }),
      lantern: new THREE.MeshStandardMaterial({ color: "#c0261d", emissive: "#ff4a1c", emissiveIntensity: 0.8, roughness: 0.6 }),
      thatch: pbr("thatch", { color: new THREE.Color(1.75, 1.5, 1.05).lerp(new THREE.Color("#8a8a6a"), 0.4 * age), roughness: 1 }),
      bamboo: pbr("bamboo", { color: aged("#ffffff", "#9b9282", 0.3), roughness: 0.8 }),
      teak: pbr("teak", { color: aged("#c89a6a", "#6d5f50", 0.4), roughness: 0.7 }),
      sandstone: pbr("sandstone", { color: photoTint("sandstone", p.style), roughness: 1 }),
      terracotta: pbr("barrel_tiles", { color: "#ffffff", roughness: 1 }),
    };

    const tileOf: Partial<Record<MaterialName, TextureKey>> = {
      wall: wallKey,
      stone: "stone",
      brick: "brick",
      plaster: "plaster",
      panel: "plaster",
      slab: "plaster",
      roof: roofKey,
      paving: "paving",
      concrete: "concrete",
      deck: "deck",
      bark: "bark",
      wood: "deck",
      water: "plaster",
      soil: "forest",
      asphalt: "asphalt",
      timber: "dark_wood",
      cedar: "cedar",
      charred: "charred",
      cutStone: "cut_stone",
      ridge: "asian_tiles",
      thatch: "thatch",
      bamboo: "bamboo",
      teak: "teak",
      sandstone: "sandstone",
      terracotta: "barrel_tiles",
      ...(asian ? { trim: "dark_wood" as TextureKey } : {}),
    };
    for (const name of Object.keys(m) as MaterialName[]) {
      const k = tileOf[name];
      tile[name] = k ? TEXTURE_SETS[k].tile : 1;
    }
    tile.paper = 0.9;
    return { m, tile, textures };
  }, [textures, p.wallTexture, p.roof, p.colors, p.style, p.era]);

  useEffect(
    () => () =>
      Object.values(value.m).forEach((mat) => {
        if (mat === value.m.paper) (mat as THREE.MeshStandardMaterial).map?.dispose();
        mat.dispose();
      }),
    [value],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Box geometry whose UVs are measured in meters / tile, so textures keep a real-world scale on any size. */
export function tiledBox(w: number, h: number, d: number, tile: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // Face order: +x, -x, +y, -y, +z, -z; 4 vertices each.
  const dims: [number, number][] = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = dims[f];
    for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i;
      uv.setXY(idx, (uv.getX(idx) * su) / tile, (uv.getY(idx) * sv) / tile);
    }
  }
  uv.needsUpdate = true;
  return g;
}

/** Scales an existing geometry's UVs (already in meters, e.g. ExtrudeGeometry caps) by 1 / tile. */
export function scaleUv<T extends THREE.BufferGeometry>(g: T, tile: number): T {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  uv.needsUpdate = true;
  return g;
}

type Vec3 = [number, number, number];

/** A box with a shared material and real-world texture scale. */
/** The photo textures are neutral; this warms the ones that need a regional color (values above 1 brighten). */
function photoTint(key: TextureKey, style: HouseParams["style"]) {
  if (key === "sandstone") return new THREE.Color(1.65, 1.25, 0.88);
  if (key === "brick" && style === "balinese") return new THREE.Color(1.25, 0.7, 0.52);
  return new THREE.Color("#ffffff");
}

export function TBox({
  size,
  mat,
  position,
  rotation,
  cast = true,
  receive = true,
}: {
  size: Vec3;
  mat: MaterialName;
  position?: Vec3;
  rotation?: Vec3;
  cast?: boolean;
  receive?: boolean;
}) {
  const { m, tile } = useMats();
  const [w, h, d] = size;
  const t = tile[mat];
  const geo = useMemo(() => tiledBox(w, h, d, t), [w, h, d, t]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={m[mat]} position={position} rotation={rotation} castShadow={cast} receiveShadow={receive} />;
}

export type { MaterialName };
