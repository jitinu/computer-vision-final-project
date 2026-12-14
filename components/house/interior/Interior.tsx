"use client";

import { useTexture } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { HouseParams } from "@/lib/house-params";
import { seeded } from "@/lib/textures";
import { isEastAsian, isSoutheastAsian } from "@/lib/styles";
import { faceTransform } from "../Heritage";
import { faceLength, type Face } from "../layout";
import { scaleUv, tiledBox, useMats } from "../materials";
import { B, Furniture, type IMats } from "./Furniture";
import { floorLift, type InteriorPlan, type Hole } from "./plan";

type FloorKey = "laminate_floor_02" | "wood_floor_worn" | "herringbone_parquet" | "marble_01" | "large_floor_tiles_02";

export function floorFor(p: HouseParams): { key: FloorKey; tile: number; rough: number } {
  if (p.style === "victorian" || p.style === "tudor" || p.style === "colonial") return { key: "herringbone_parquet", tile: 1.6, rough: 0.55 };
  if (p.style === "cabin" || isSoutheastAsian(p.style)) return { key: "wood_floor_worn", tile: 2.6, rough: 0.7 };
  if (p.style === "mediterranean" || p.style === "indian") return { key: "marble_01", tile: 2.4, rough: 0.35 };
  return { key: "laminate_floor_02", tile: 2.6, rough: 0.6 };
}

function canvas(draw: (g: CanvasRenderingContext2D, S: number) => void, S = 512) {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  draw(c.getContext("2d")!, S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function rugTexture(base: string, accent: string, seed: number) {
  const rand = seeded(seed);
  return canvas((g, S) => {
    g.fillStyle = base;
    g.fillRect(0, 0, S, S);
    g.strokeStyle = accent;
    g.globalAlpha = 0.55;
    g.lineWidth = S * 0.025;
    g.strokeRect(S * 0.06, S * 0.06, S * 0.88, S * 0.88);
    g.lineWidth = S * 0.006;
    g.strokeRect(S * 0.1, S * 0.1, S * 0.8, S * 0.8);
    for (let i = 0; i < 9000; i++) {
      g.globalAlpha = 0.05;
      g.fillStyle = rand() < 0.5 ? "#000" : "#fff";
      g.fillRect(rand() * S, rand() * S, 2, 2);
    }
  });
}

function artTexture(colors: string[], seed: number) {
  const rand = seeded(seed);
  return canvas((g, S) => {
    g.fillStyle = "#f2eee6";
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 7; i++) {
      g.globalAlpha = 0.55 + rand() * 0.4;
      g.fillStyle = colors[i % colors.length];
      g.beginPath();
      const x = rand() * S, y = rand() * S, r = S * (0.08 + rand() * 0.28);
      if (rand() < 0.5) g.arc(x, y, r, 0, Math.PI * 2);
      else g.rect(x - r, y - r * 0.4, r * 2, r * 0.8);
      g.fill();
    }
    g.globalAlpha = 1;
    g.strokeStyle = "#1d1d1d";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(S * 0.1, S * (0.3 + rand() * 0.4));
    g.bezierCurveTo(S * 0.4, S * rand(), S * 0.6, S * rand(), S * 0.9, S * (0.3 + rand() * 0.4));
    g.stroke();
  });
}

function useInteriorMats(p: HouseParams): IMats {
  const { m, textures } = useMats();
  const fl = floorFor(p);
  const set = useTexture({
    map: `/textures/interior/${fl.key}/color.jpg`,
    normalMap: `/textures/interior/${fl.key}/normal.jpg`,
    roughnessMap: `/textures/interior/${fl.key}/rough.jpg`,
    fabricN: `/textures/interior/fabric_pattern_05/normal.jpg`,
  }) as Record<string, THREE.Texture>;

  const mats = useMemo<IMats>(() => {
    for (const [k, t] of Object.entries(set)) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      t.colorSpace = k === "map" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      if (k === "fabricN") t.repeat.set(5, 5);
      t.needsUpdate = true;
    }
    const asian = isEastAsian(p.style) || isSoutheastAsian(p.style);
    const classic = ["victorian", "tudor", "colonial", "cabin"].includes(p.style);
    const warm = new THREE.Color(p.colors.wall).lerp(new THREE.Color("#f4f1ea"), 0.75);
    const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
    const fabric = (color: THREE.ColorRepresentation) =>
      std({ color, roughness: 0.95, normalMap: set.fabricN, normalScale: new THREE.Vector2(0.6, 0.6) });
    const accent = new THREE.Color(p.colors.accent);
    const sofa = classic ? new THREE.Color("#4f5b4c").lerp(accent, 0.25) : new THREE.Color("#d8d1c4").lerp(accent, 0.12);
    const bookColors = ["#7a2e2a", "#2d4a6a", "#c9b48a", "#3e5a3f", "#1f1f22"];
    return {
      floor: std({ map: set.map, normalMap: set.normalMap, roughnessMap: set.roughnessMap, roughness: fl.rough, envMapIntensity: 0.8 }),
      wall: std({ color: warm, roughness: 0.92, normalMap: textures.plaster.normalMap, normalScale: new THREE.Vector2(0.18, 0.18) }),
      ceiling: std({ color: "#f4f1ea", roughness: 0.95, envMapIntensity: 0.08, emissive: "#f4efe6", emissiveIntensity: 0.12 }),
      trim: asian ? m.timber : std({ color: classic ? "#f1ece2" : "#f3f2ef", roughness: 0.5 }),
      wood: std({ map: textures.teak.map, normalMap: textures.teak.normalMap, color: classic ? "#9a7454" : "#c9a27c", roughness: 0.55 }),
      darkWood: std({ map: textures.dark_wood.map, color: "#8a7766", roughness: 0.5 }),
      fabric: fabric(sofa),
      accent: fabric(accent),
      linen: fabric("#efebe4"),
      metal: std({ color: "#1e1e20", metalness: 0.6, roughness: 0.4 }),
      brass: std({ color: "#c09a5b", metalness: 0.9, roughness: 0.28 }),
      steel: std({ color: "#c8cbce", metalness: 0.85, roughness: 0.28 }),
      marble: new THREE.MeshPhysicalMaterial({ color: "#efece6", roughness: 0.18, clearcoat: 0.4, normalMap: textures.plaster.normalMap, normalScale: new THREE.Vector2(0.05, 0.05) }),
      cabinet: classic
        ? std({ color: "#e7e1d3", roughness: 0.5 })
        : asian
          ? std({ map: textures.teak.map, color: "#b58d68", roughness: 0.55 })
          : std({ color: "#3a3c3f", roughness: 0.45 }),
      glass: new THREE.MeshPhysicalMaterial({ color: "#e4eef2", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2 }),
      bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe2b8").multiplyScalar(3), toneMapped: false }),
      shade: std({ color: "#f3e7d3", roughness: 0.9, emissive: "#ffcf91", emissiveIntensity: 0.6, side: THREE.DoubleSide }),
      screen: new THREE.MeshPhysicalMaterial({ color: "#0b0c0e", roughness: 0.12, clearcoat: 1, metalness: 0.2 }),
      leaf: std({ color: "#3c6a34", roughness: 0.6, side: THREE.DoubleSide }),
      pot: std({ color: "#e3ddd2", roughness: 0.55 }),
      soil: std({ color: "#3b2e24", roughness: 1 }),
      rug: std({ map: rugTexture(classic ? "#8c3b32" : asian ? "#c9b48a" : "#d9d2c6", classic ? "#e3c88f" : "#3d3a36", 4), roughness: 1, normalMap: set.fabricN, normalScale: new THREE.Vector2(0.8, 0.8) }),
      mirror: std({ color: "#ffffff", metalness: 1, roughness: 0.02 }),
      stone: m.stone,
      flame: m.flame,
      black: std({ color: "#141414", roughness: 0.6 }),
      books: bookColors.map((c) => std({ color: c, roughness: 0.8 })),
    };
  }, [set, textures, m, p.style, p.colors, fl.rough]);

  useEffect(
    () => () => {
      for (const k of ["floor", "wall", "ceiling", "wood", "darkWood", "fabric", "accent", "linen", "metal", "brass", "steel", "marble", "cabinet", "glass", "bulb", "shade", "screen", "leaf", "pot", "soil", "rug", "mirror", "black"] as const)
        mats[k].dispose();
      mats.books.forEach((b) => b.dispose());
    },
    [mats],
  );
  return mats;
}

function holeY(h: Hole, fh: number) {
  return h.floor * fh + (h.sill > 0 ? h.sill : 0.03);
}

function Wall({ p, plan, face, M }: { p: HouseParams; plan: InteriorPlan; face: Face; M: IMats }) {
  const fh = p.floorHeight;
  const L = faceLength(p, face);
  const H = plan.ceiling + 0.2;
  const holes = useMemo(() => plan.holes.filter((h) => h.face === face && h.floor < plan.levels), [plan, face]);
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-L / 2, 0);
    s.lineTo(L / 2, 0);
    s.lineTo(L / 2, H);
    s.lineTo(-L / 2, H);
    s.closePath();
    for (const h of holes) {
      const y0 = holeY(h, fh);
      const y1 = h.floor * fh + h.sill + h.h;
      const x0 = Math.max(-L / 2 + 0.05, h.t - h.w / 2), x1 = Math.min(L / 2 - 0.05, h.t + h.w / 2);
      const path = new THREE.Path();
      path.moveTo(x0, y0);
      path.lineTo(x0, y1);
      path.lineTo(x1, y1);
      path.lineTo(x1, y0);
      path.closePath();
      s.holes.push(path);
    }
    return scaleUv(new THREE.ExtrudeGeometry(s, { depth: plan.T, bevelEnabled: false }), 3);
  }, [holes, L, H, fh, plan.T]);
  useEffect(() => () => geo.dispose(), [geo]);
  const { position, rotY } = faceTransform(p, face);
  const asian = isEastAsian(p.style);
  const T = plan.T;

  // Baseboards on each level, broken at door holes.
  const boards: [number, number, number][] = [];
  for (let f = 0; f < plan.levels; f++) {
    const doors = holes.filter((h) => h.floor === f && h.sill === 0).map((h) => [h.t - h.w / 2, h.t + h.w / 2]).sort((a, b) => a[0] - b[0]);
    let a = -L / 2 + T;
    for (const [d0, d1] of doors) {
      if (d0 > a) boards.push([a, d0, f]);
      a = d1;
    }
    if (L / 2 - T > a) boards.push([a, L / 2 - T, f]);
  }

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh geometry={geo} material={M.wall} position={[0, 0, -T]} castShadow receiveShadow />
      {boards.map(([a, b, f], i) => (
        <B key={i} s={[b - a, 0.11, 0.018]} p={[(a + b) / 2, f * fh + 0.075, -T - 0.009]} m={M.trim} cast={false} />
      ))}
      {holes.map((h, i) => (
        <Pane key={i} h={h} fh={fh} T={T} M={M} asian={asian} p={p} front={face === "front"} />
      ))}
    </group>
  );
}

function Pane({ h, fh, T, M, asian, p, front }: { h: Hole; fh: number; T: number; M: IMats; asian: boolean; p: HouseParams; front: boolean }) {
  const { m } = useMats();
  const y0 = holeY(h, fh);
  const y1 = h.floor * fh + h.sill + h.h;
  const cy = (y0 + y1) / 2, hh = y1 - y0;
  const casing = 0.07;
  const flat = p.roof === "flat" || p.roof === "shed";
  const frame = (
    <>
      {[-1, 1].map((s) => (
        <B key={s} s={[casing, hh + casing, 0.03]} p={[h.t + s * (h.w / 2 + casing / 2), cy + casing / 2 - 0.01, -T - 0.015]} m={M.trim} cast={false} />
      ))}
      <B s={[h.w + casing * 2, casing, 0.03]} p={[h.t, y1 + casing / 2, -T - 0.015]} m={M.trim} cast={false} />
    </>
  );
  if (h.kind === "door" && front && h.floor === 0) {
    const leaves = h.w > 1.5 ? 2 : 1;
    const lw = h.w / leaves - 0.02;
    return (
      <group>
        {frame}
        {Array.from({ length: leaves }).map((_, i) => {
          const s = i === 0 ? -1 : 1;
          return (
            <group key={i} position={[h.t + s * (h.w / 2 - 0.01), 0.03, -T]} rotation={[0, s * -1.75, 0]}>
              <B s={[lw, hh - 0.02, 0.05]} p={[(-s * lw) / 2, hh / 2, -0.025]} m={flat ? M.glass : m.door} />
              {flat && <B s={[lw, 0.05, 0.055]} p={[(-s * lw) / 2, 0.03, -0.025]} m={M.metal} />}
              <B s={[0.03, 0.3, 0.04]} p={[-s * (lw - 0.1), 1.05, -0.07]} m={M.brass} />
            </group>
          );
        })}
      </group>
    );
  }
  if (h.kind === "door") {
    return (
      <group>
        {frame}
        <B s={[h.w - 0.02, hh - 0.02, 0.05]} p={[h.t, cy, -T / 2]} m={flat ? M.glass : m.door} />
      </group>
    );
  }
  const paper = asian && h.kind === "window";
  return (
    <group>
      {frame}
      {h.kind === "window" && <B s={[h.w + casing * 2 + 0.06, 0.04, 0.16]} p={[h.t, y0 - 0.02, -T - 0.05]} m={M.trim} />}
      <mesh position={[h.t, cy, -T / 2]} material={paper ? m.paper : M.glass}>
        <planeGeometry args={[h.w, hh]} />
      </mesh>
      {h.w > 1.3 && <B s={[0.05, hh, 0.06]} p={[h.t, cy, -T / 2]} m={flat ? M.metal : M.trim} />}
      {h.kind === "window" && !paper && hh > 1.1 && <B s={[h.w, 0.05, 0.06]} p={[h.t, y0 + hh * 0.62, -T / 2]} m={flat ? M.metal : M.trim} />}
      {!paper && !flat && (
        <group>
          <B s={[h.w + 0.9, 0.025, 0.025]} p={[h.t, y1 + 0.18, -T - 0.12]} m={M.brass} cast={false} />
          {[-1, 1].map((s) => (
            <mesh key={s} position={[h.t + s * (h.w / 2 + 0.22), (y1 + 0.18 + h.floor * fh + 0.05) / 2, -T - 0.12]} material={M.linen} castShadow>
              <cylinderGeometry args={[0.16, 0.2, y1 + 0.13 - h.floor * fh - 0.05, 12, 1, true]} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

function Slab({ p, plan, M, y }: { p: HouseParams; plan: InteriorPlan; M: IMats; y: number }) {
  const st = plan.stairs!;
  const fl = floorFor(p);
  const geos = useMemo(() => {
    const W = p.width, D = p.depth;
    const s = new THREE.Shape();
    s.moveTo(-W / 2, -D / 2);
    s.lineTo(W / 2, -D / 2);
    s.lineTo(W / 2, D / 2);
    s.lineTo(-W / 2, D / 2);
    s.closePath();
    const lo = Math.min(st.xb, st.xt), hi = Math.max(st.xb, st.xt);
    const hole = new THREE.Path();
    hole.moveTo(lo, -st.z1);
    hole.lineTo(hi, -st.z1);
    hole.lineTo(hi, -st.z0 + 0.001);
    hole.lineTo(lo, -st.z0 + 0.001);
    hole.closePath();
    s.holes.push(hole);
    return {
      body: new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }),
      top: scaleUv(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), fl.tile),
    };
  }, [p.width, p.depth, st, fl.tile]);
  useEffect(() => () => Object.values(geos).forEach((g) => g.dispose()), [geos]);
  return (
    <group>
      <mesh geometry={geos.body} material={M.ceiling} position={[0, y - 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow />
      <mesh geometry={geos.top} material={M.floor} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
    </group>
  );
}

function GlassRail({ a, b, y0, y1, z, M }: { a: number; b: number; y0: number; y1: number; z: number; M: IMats }) {
  // Sloped (or flat) glass balustrade from x=a at height y0 to x=b at height y1, along z.
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(a, y0);
    s.lineTo(b, y1);
    s.lineTo(b, y1 + 0.95);
    s.lineTo(a, y0 + 0.95);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, [a, b, y0, y1]);
  useEffect(() => () => geo.dispose(), [geo]);
  const len = Math.hypot(b - a, y1 - y0);
  return (
    <group position={[0, 0, z]}>
      <mesh geometry={geo} material={M.glass} />
      <mesh position={[(a + b) / 2, (y0 + y1) / 2 + 0.97, 0]} rotation={[0, 0, Math.atan2(y1 - y0, b - a)]} material={M.metal} castShadow>
        <boxGeometry args={[len, 0.04, 0.05]} />
      </mesh>
    </group>
  );
}

function StairFlight({ p, plan, M }: { p: HouseParams; plan: InteriorPlan; M: IMats }) {
  const st = plan.stairs!;
  const fh = p.floorHeight;
  const top = fh + 0.02;
  const rise = top / st.steps;
  const dir = Math.sign(st.xt - st.xb);
  const tread = Math.abs(st.xt - st.xb) / (st.steps - 1);
  const zc = (st.z0 + st.z1) / 2, sw = st.z1 - st.z0;
  const { tile } = useMats();
  const landGeo = useMemo(() => tiledBox(Math.abs(st.landing[2] - st.landing[0]), top, sw, 3), [st, top, sw]);
  useEffect(() => () => landGeo.dispose(), [landGeo]);
  void tile;
  return (
    <group>
      {Array.from({ length: st.steps - 1 }).map((_, i) => {
        const h = (i + 1) * rise;
        const x = st.xb + dir * (i + 0.5) * tread;
        return (
          <group key={i}>
            <B s={[tread, h - 0.04, sw]} p={[x, (h - 0.04) / 2, zc]} m={M.wall} />
            <B s={[tread + 0.03, 0.045, sw + 0.02]} p={[x - dir * 0.015, h - 0.0225, zc + 0.01]} m={M.wood} />
          </group>
        );
      })}
      <mesh geometry={landGeo} material={M.wall} position={[(st.landing[0] + st.landing[2]) / 2, top / 2 - 0.02, zc]} castShadow receiveShadow />
      <GlassRail a={st.railFrom} b={st.xt} y0={rise + (top - rise) * ((st.railFrom - st.xb) / (st.xt - st.xb))} y1={top} z={st.z1 + 0.03} M={M} />
      <GlassRail a={Math.min(st.xb, st.guardTo)} b={Math.max(st.xb, st.guardTo)} y0={top} y1={top} z={st.z1 + 0.03} M={M} />
      <group position={[st.xb, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <GlassRail a={-st.z1 - 0.03} b={-st.z0} y0={top} y1={top} z={0} M={M} />
      </group>
    </group>
  );
}

function Partitions({ p, plan, M }: { p: HouseParams; plan: InteriorPlan; M: IMats }) {
  const fh = p.floorHeight;
  return (
    <>
      {plan.partitions.flatMap((pt, i) => {
        const horiz = pt.a[1] === pt.b[1];
        const lo = Math.min(horiz ? pt.a[0] : pt.a[1], horiz ? pt.b[0] : pt.b[1]);
        const hi = Math.max(horiz ? pt.a[0] : pt.a[1], horiz ? pt.b[0] : pt.b[1]);
        const c = horiz ? pt.a[1] : pt.a[0];
        const g0 = pt.gap ? Math.min(...pt.gap) : hi, g1 = pt.gap ? Math.max(...pt.gap) : hi;
        const top = (pt.floor + 1) * fh - (pt.floor + 1 < plan.levels ? 0.2 : 0);
        const y0 = pt.floor * fh;
        const segs: [number, number, number, number][] = [
          [lo, g0, y0, top],
          [g1, hi, y0, top],
          [g0, g1, y0 + 2.15, top],
        ];
        return segs
          .filter(([a, b]) => b - a > 0.01)
          .map(([a, b, ya, yb], k) => (
            <B
              key={`${i}-${k}`}
              s={horiz ? [b - a, yb - ya, 0.12] : [0.12, yb - ya, b - a]}
              p={horiz ? [(a + b) / 2, (ya + yb) / 2, c] : [c, (ya + yb) / 2, (a + b) / 2]}
              m={M.wall}
            />
          ));
      })}
    </>
  );
}

function Lights({ p, plan, M }: { p: HouseParams; plan: InteriorPlan; M: IMats }) {
  const fh = p.floorHeight;
  const ceilY = (f: number) => (f === plan.levels - 1 ? plan.ceiling : (f + 1) * fh - 0.2);
  return (
    <>
      {plan.lights.map((l, i) => {
        const cy = ceilY(l.floor);
        if (l.kind === "down")
          return (
            <group key={i}>
              {[-0.6, 0.6].map((dx) => (
                <mesh key={dx} position={[l.x + dx, cy - 0.005, l.z]} rotation={[Math.PI / 2, 0, 0]} material={M.bulb}>
                  <circleGeometry args={[0.06, 20]} />
                </mesh>
              ))}
              <pointLight position={[l.x, cy - 0.35, l.z]} color="#ffdcb0" intensity={3.2} distance={7} decay={1.6} />
            </group>
          );
        const drop = Math.min(1.1, cy - l.floor * fh - 1.75);
        return (
          <group key={i} position={[l.x, cy, l.z]}>
            <mesh position={[0, -drop / 2, 0]} material={M.metal}>
              <cylinderGeometry args={[0.005, 0.005, drop, 6]} />
            </mesh>
            <mesh position={[0, -drop - 0.1, 0]} material={M.brass} castShadow>
              <sphereGeometry args={[0.22, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
            <mesh position={[0, -drop - 0.05, 0]} material={M.bulb}>
              <sphereGeometry args={[0.06, 16, 10]} />
            </mesh>
            <pointLight position={[0, -drop - 0.25, 0]} color="#ffd29a" intensity={3.6} distance={6} decay={1.6} />
          </group>
        );
      })}
    </>
  );
}

function Art({ p, plan, M }: { p: HouseParams; plan: InteriorPlan; M: IMats }) {
  const tex = useMemo(() => [artTexture([p.colors.accent, p.colors.roof, "#c9a46a", "#2c3e50"], 7), artTexture(["#d77a61", p.colors.accent, "#e8d5b7", "#3b4c3a"], 19)], [p.colors]);
  useEffect(() => () => tex.forEach((t) => t.dispose()), [tex]);
  const st = plan.stairs;
  const [x0, z0, x1] = plan.inner;
  const spots: { pos: [number, number, number]; rot: number; w: number; h: number; t: number }[] = [];
  if (st) spots.push({ pos: [(st.xb + st.xt) / 2, 1.0 + p.floorHeight * 0.45, z0 + 0.02], rot: 0, w: 1.3, h: 0.9, t: 0 });
  else spots.push({ pos: [(x0 + x1) / 2, 1.6, z0 + 0.02], rot: 0, w: 1.1, h: 0.75, t: 0 });
  const bed = plan.items.find((i) => i.kind === "bed");
  if (bed) {
    const right = bed.rot < 0;
    spots.push({ pos: [right ? x1 - 0.02 : x0 + 0.02, bed.floor * p.floorHeight + 1.55, bed.z], rot: right ? -Math.PI / 2 : Math.PI / 2, w: 1.2, h: 0.7, t: 1 });
  }
  return (
    <>
      {spots.map((s, i) => (
        <group key={i} position={s.pos} rotation={[0, s.rot, 0]}>
          <B s={[s.w + 0.08, s.h + 0.08, 0.04]} p={[0, 0, 0.02]} m={M.black} />
          <mesh position={[0, 0, 0.045]}>
            <planeGeometry args={[s.w, s.h]} />
            <meshStandardMaterial map={tex[s.t]} roughness={0.85} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** A furnished interior sized to the generated house, drawn when the player is inside. */
export function HouseInterior({ p, plan }: { p: HouseParams; plan: InteriorPlan }) {
  const M = useInteriorMats(p);
  const fh = p.floorHeight;
  const fl = floorFor(p);
  const floorGeo = useMemo(() => tiledBox(p.width, 0.1, p.depth, fl.tile), [p.width, p.depth, fl.tile]);
  const ceilGeo = useMemo(() => new THREE.BoxGeometry(p.width, 0.16, p.depth), [p.width, p.depth]);
  useEffect(() => () => [floorGeo, ceilGeo].forEach((g) => g.dispose()), [floorGeo, ceilGeo]);
  const ceilFor = (f: number) => (f === plan.levels - 1 ? plan.ceiling : (f + 1) * fh - 0.2) - f * fh;
  return (
    <group position={[0, p.base + floorLift(p), 0]}>
      <hemisphereLight args={["#fff6ea", "#cfc4b6", 0.55]} />
      <mesh geometry={floorGeo} material={M.floor} position={[0, -0.03, 0]} receiveShadow />
      <mesh geometry={ceilGeo} material={M.ceiling} position={[0, plan.ceiling + 0.08, 0]} castShadow receiveShadow />
      {plan.stairs && <Slab p={p} plan={plan} M={M} y={fh + 0.02} />}
      {plan.stairs && <StairFlight p={p} plan={plan} M={M} />}
      {(["front", "back", "right", "left"] as Face[]).map((f) => (
        <Wall key={f} p={p} plan={plan} face={f} M={M} />
      ))}
      <Partitions p={p} plan={plan} M={M} />
      {plan.items.map((it, i) => (
        <group key={i} position={[0, it.floor * fh + (it.floor ? 0.02 : 0.02), 0]}>
          <Furniture it={it} M={M} h={ceilFor(it.floor) - 0.02} />
        </group>
      ))}
      <Lights p={p} plan={plan} M={M} />
      <Art p={p} plan={plan} M={M} />
    </group>
  );
}
