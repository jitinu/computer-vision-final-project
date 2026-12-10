"use client";

import { useTexture } from "@react-three/drei";
import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import type { HouseParams } from "@/lib/house-params";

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
  | "fabric";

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
    const roofKey: TextureKey = p.roof === "gable" && p.colors.roof === "#7a3b2e" ? "roof_tiles" : "slate";

    const render = (color: THREE.ColorRepresentation, roughness = 0.85) =>
      new THREE.MeshStandardMaterial({ color, roughness, normalMap: textures.plaster.normalMap, normalScale: new THREE.Vector2(0.35, 0.35) });

    const m: Record<MaterialName, THREE.Material> = {
      wall: wallKey === "plaster" ? render(p.colors.wall) : pbr(wallKey, { color: tintWall ? p.colors.wall : "#ffffff", roughness: 1 }),
      stone: pbr("stone", { color: "#a69c90", roughness: 1, normalScale: new THREE.Vector2(1.4, 1.4) }),
      brick: pbr("brick", { roughness: 1 }),
      plaster: render(p.colors.wall),
      panel: pbr("plaster", {
        color: new THREE.Color(p.colors.roof).lerp(new THREE.Color("#8a8a86"), 0.3),
        roughness: 0.6,
        normalScale: new THREE.Vector2(0.3, 0.3),
      }),
      slab: render(slabColor(p.colors.trim), 0.7),
      trim: new THREE.MeshStandardMaterial({ color: p.colors.trim, roughness: 0.55 }),
      roof: pbr(roofKey, { color: roofKey === "slate" ? new THREE.Color("#b5b2ad").lerp(new THREE.Color(p.colors.roof), 0.3) : "#ffffff", roughness: 1 }),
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
    };
    for (const name of Object.keys(m) as MaterialName[]) {
      const k = tileOf[name];
      tile[name] = k ? TEXTURE_SETS[k].tile : 1;
    }
    return { m, tile, textures };
  }, [textures, p.wallTexture, p.roof, p.colors]);

  useEffect(() => () => Object.values(value.m).forEach((mat) => mat.dispose()), [value]);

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
