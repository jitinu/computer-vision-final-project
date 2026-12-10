"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { HouseParams } from "@/lib/house-params";
import { makeGarageDoorTexture } from "@/lib/textures";
import { layoutOpenings, WINDOW_SIZE, type Face, type Opening } from "./layout";
import { scaleUv, TBox, useMats, type MaterialName } from "./materials";
import { Vegetation, type PlantSpec } from "./Vegetation";

const FRAME = 0.08;

function isFlat(p: HouseParams) {
  return p.style === "modern" || p.style === "minimalist";
}

function faceTransform(p: HouseParams, face: Face): { position: [number, number, number]; rotY: number } {
  switch (face) {
    case "front":
      return { position: [0, 0, p.depth / 2], rotY: 0 };
    case "back":
      return { position: [0, 0, -p.depth / 2], rotY: Math.PI };
    case "right":
      return { position: [p.width / 2, 0, 0], rotY: Math.PI / 2 };
    case "left":
      return { position: [-p.width / 2, 0, 0], rotY: -Math.PI / 2 };
  }
}

/** Rectangular frame + glass + mullions, centered at (x, y) on a wall facing +z. */
function Glazing({ w, h, frame, mullionsV = 0, mullionsH = 0 }: { w: number; h: number; frame: MaterialName; mullionsV?: number; mullionsH?: number }) {
  const z = 0.06;
  return (
    <group>
      <TBox size={[w, h, 0.03]} mat="glass" position={[0, 0, 0.09]} cast={false} />
      <TBox size={[w + FRAME * 2, FRAME, 0.16]} mat={frame} position={[0, h / 2 + FRAME / 2, z]} />
      <TBox size={[w + FRAME * 2, FRAME, 0.16]} mat={frame} position={[0, -h / 2 - FRAME / 2, z]} />
      <TBox size={[FRAME, h, 0.16]} mat={frame} position={[-w / 2 - FRAME / 2, 0, z]} />
      <TBox size={[FRAME, h, 0.16]} mat={frame} position={[w / 2 + FRAME / 2, 0, z]} />
      {Array.from({ length: mullionsV }).map((_, i) => (
        <TBox key={`v${i}`} size={[0.05, h, 0.06]} mat={frame} position={[-w / 2 + (w * (i + 1)) / (mullionsV + 1), 0, 0.12]} cast={false} />
      ))}
      {Array.from({ length: mullionsH }).map((_, i) => (
        <TBox key={`h${i}`} size={[w, 0.05, 0.06]} mat={frame} position={[0, -h / 2 + (h * (i + 1)) / (mullionsH + 1), 0.12]} cast={false} />
      ))}
    </group>
  );
}

function Window({ p, x, y }: { p: HouseParams; x: number; y: number }) {
  const [w, h] = WINDOW_SIZE[p.style];
  const flat = isFlat(p);
  const frame: MaterialName = flat ? "metal" : "trim";
  const mv = flat ? Math.max(0, Math.round(w / 0.9) - 1) : 1;
  const mh = p.style === "colonial" ? 2 : p.style === "cabin" ? 1 : 0;
  return (
    <group position={[x, y, 0]}>
      <Glazing w={w} h={h} frame={frame} mullionsV={mv} mullionsH={mh} />
      <TBox size={[w + 0.3, 0.07, 0.26]} mat={flat ? "slab" : "trim"} position={[0, -h / 2 - FRAME - 0.035, 0.1]} />
      {p.shutters &&
        [-1, 1].map((s) => <TBox key={s} size={[0.48, h + 0.1, 0.05]} mat="cushion" position={[s * (w / 2 + 0.36), 0, 0.04]} />)}
    </group>
  );
}

function Door({ p, x, glass }: { p: HouseParams; x: number; glass?: boolean }) {
  const flat = isFlat(p);
  if (glass || flat) {
    const w = glass ? 1.7 : 1.8;
    const h = 2.45;
    return (
      <group position={[x, h / 2 + 0.02, 0]}>
        <Glazing w={w} h={h} frame="metal" mullionsV={1} />
        <TBox size={[0.04, 0.5, 0.08]} mat="metal" position={[0.12, 0, 0.16]} />
      </group>
    );
  }
  const w = 1.05, h = 2.2;
  return (
    <group position={[x, 0, 0]}>
      <TBox size={[w, h, 0.08]} mat="door" position={[0, h / 2, 0.04]} />
      {[0.55, 1.45].map((py) => (
        <TBox key={py} size={[w * 0.66, 0.62, 0.03]} mat="door" position={[0, py, 0.095]} />
      ))}
      <TBox size={[w + 0.24, 0.12, 0.16]} mat="trim" position={[0, h + 0.06, 0.06]} />
      <TBox size={[0.12, h, 0.16]} mat="trim" position={[-w / 2 - 0.06, h / 2, 0.06]} />
      <TBox size={[0.12, h, 0.16]} mat="trim" position={[w / 2 + 0.06, h / 2, 0.06]} />
      {p.style === "colonial" && (
        <group position={[0, h + 0.36, 0]}>
          <Glazing w={w} h={0.4} frame="trim" mullionsV={2} />
        </group>
      )}
      <mesh position={[w * 0.36, 1.0, 0.13]}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshStandardMaterial color="#c9a14a" metalness={0.9} roughness={0.25} />
      </mesh>
    </group>
  );
}

function Openings({ p, openings }: { p: HouseParams; openings: Opening[] }) {
  return (
    <>
      {(["front", "back", "right", "left"] as Face[]).map((face) => {
        const { position, rotY } = faceTransform(p, face);
        return (
          <group key={face} position={position} rotation={[0, rotY, 0]}>
            {openings
              .filter((o) => o.face === face)
              .map((o, i) => {
                const base = o.floor * p.floorHeight;
                if (o.kind === "window") return <Window key={i} p={p} x={o.t} y={base + p.floorHeight * 0.52} />;
                return (
                  <group key={i} position={[0, base, 0]}>
                    <Door p={p} x={o.t} glass={o.kind === "balcony-door"} />
                  </group>
                );
              })}
          </group>
        );
      })}
    </>
  );
}

function prism(points: [number, number][], length: number, tile: number) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false });
  scaleUv(geo, tile);
  geo.translate(0, 0, -length / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function PitchedRoof({ p, wallMat }: { p: HouseParams; wallMat: MaterialName }) {
  const { m, tile } = useMats();
  const H = p.floors * p.floorHeight;
  const { width: w, depth: d, roofHeight: rh } = p;
  const oh = p.roof === "aframe" ? 0.7 : 0.5;
  const run = d / 2 + oh;
  const a = Math.atan2(rh, run);
  const slope = Math.hypot(run, rh);
  const t = tile[wallMat];
  const gable = useMemo(() => prism([[-d / 2, 0], [d / 2, 0], [0, (rh * (d / 2)) / run]], w, t), [d, w, rh, run, t]);
  useEffect(() => () => gable.dispose(), [gable]);
  return (
    <group position={[0, H, 0]}>
      <mesh geometry={gable} material={m[wallMat]} castShadow receiveShadow />
      {[1, -1].map((s) => (
        <group key={s} position={[0, rh / 2 + 0.12, (s * run) / 2]} rotation={[s * a, 0, 0]}>
          <TBox size={[w + 2 * oh, 0.16, slope + 0.12]} mat="roof" />
          <TBox size={[w + 2 * oh + 0.04, 0.24, 0.06]} mat="trim" position={[0, -0.04, s * (slope / 2 + 0.06)]} />
        </group>
      ))}
      {[1, -1].map((s) => (
        <group key={`f${s}`} position={[s * (w / 2 + oh - 0.03), rh / 2 + 0.05, 0]}>
          {[1, -1].map((k) => (
            <TBox key={k} size={[0.06, 0.22, slope + 0.1]} mat="trim" position={[0, 0, (k * run) / 2]} rotation={[k * a, 0, 0]} />
          ))}
        </group>
      ))}
      <TBox size={[w + 2 * oh + 0.05, 0.14, 0.28]} mat="roof" position={[0, rh + 0.2, 0]} />
    </group>
  );
}

function ShedRoof({ p, wallMat }: { p: HouseParams; wallMat: MaterialName }) {
  const { m, tile } = useMats();
  const H = p.floors * p.floorHeight;
  const { width: w, depth: d, roofHeight: rh } = p;
  const t = tile[wallMat];
  const geo = useMemo(() => prism([[-d / 2, 0], [d / 2, 0], [d / 2, rh], [-d / 2, 0.01]], w, t), [d, w, rh, t]);
  useEffect(() => () => geo.dispose(), [geo]);
  const oh = 1.1;
  const a = Math.atan2(rh, d);
  const len = (d + 2 * oh) / Math.cos(a);
  return (
    <group position={[0, H, 0]}>
      <mesh geometry={geo} material={m[wallMat]} castShadow receiveShadow />
      <group position={[0, rh / 2 + 0.2, 0]} rotation={[a, 0, 0]}>
        <TBox size={[w + 1.6, 0.32, len]} mat="slab" />
        <TBox size={[w + 1.5, 0.03, 0.05]} mat="led" position={[0, -0.18, len / 2 - 0.15]} cast={false} />
      </group>
    </group>
  );
}

function ModernShell({ p, frontDoorT }: { p: HouseParams; frontDoorT: number }) {
  const { width: W, depth: D, floorHeight: fh, floors } = p;
  const H = floors * fh;
  const ext = p.balcony && floors > 1 ? 2 : 0.4;
  const oh = 1.3;
  const stoneW = W * 0.4;
  const stoneX = W / 2 - stoneW / 2;
  const doorOnStone = Math.abs(frontDoorT - stoneX) < stoneW / 2 + 1;
  return (
    <group>
      {/* Stone cladding on part of the ground floor front, away from the front door */}
      <TBox size={[stoneW, fh, 0.08]} mat="stone" position={[doorOnStone ? -stoneX : stoneX, fh / 2, D / 2 + 0.04]} />
      {/* Cantilevered floor slabs */}
      {Array.from({ length: floors - 1 }).map((_, i) => (
        <group key={i}>
          <TBox size={[W + 0.7, 0.38, D + 0.7 + ext]} mat="slab" position={[0, (i + 1) * fh, ext / 2]} />
          {ext > 1 &&
            i === 0 &&
            [-1, 1].map((s) => <TBox key={s} size={[0.38, fh - 0.19, 0.38]} mat="slab" position={[s * (W / 2 + 0.16), (fh - 0.19) / 2, D / 2 + ext + 0.16]} />)}
        </group>
      ))}
      {/* Roof slab with overhang and LED strip */}
      <TBox size={[W + oh * 2, 0.45, D + oh * 2]} mat="slab" position={[0, H + 0.225, 0]} />
      <TBox size={[W + oh * 2 - 0.3, 0.03, 0.05]} mat="led" position={[0, H - 0.01, D / 2 + oh - 0.2]} cast={false} />
      <TBox size={[0.05, 0.03, D + oh * 2 - 0.3]} mat="led" position={[W / 2 + oh - 0.2, H - 0.01, 0]} cast={false} />
      {/* Stone column through the slabs */}
      <TBox size={[1.1, H + 1.3, 0.9]} mat="stone" position={[W / 2 + 0.55, (H + 1.3) / 2, D / 2 - 0.45]} />
      <TBox size={[1.3, 0.12, 1.1]} mat="slab" position={[W / 2 + 0.55, H + 1.36, D / 2 - 0.45]} />
    </group>
  );
}

function GlassRail({ length, position, rotY = 0, post }: { length: number; position: [number, number, number]; rotY?: number; post: MaterialName }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <TBox size={[length, 0.95, 0.03]} mat="railGlass" position={[0, 0.55, 0]} cast={false} receive={false} />
      <TBox size={[length, 0.05, 0.07]} mat={post} position={[0, 1.05, 0]} />
      {Array.from({ length: Math.max(2, Math.round(length / 1.4) + 1) }).map((_, i, arr) => (
        <TBox key={i} size={[0.05, 1.05, 0.05]} mat={post} position={[-length / 2 + (length * i) / (arr.length - 1), 0.52, 0]} />
      ))}
    </group>
  );
}

function Balcony({ p, x }: { p: HouseParams; x: number }) {
  const { width: W, depth: D, floorHeight: fh, floors } = p;
  if (p.style === "modern" && floors > 1) {
    const ext = 2;
    const zEdge = D / 2 + ext + 0.3;
    const y = fh + 0.19;
    return (
      <group>
        <GlassRail length={W + 0.6} position={[0, y, zEdge]} post="metal" />
        {[-1, 1].map((s) => (
          <GlassRail key={s} length={ext + 0.25} position={[s * (W / 2 + 0.3), y, D / 2 + 0.35 + ext / 2]} rotY={Math.PI / 2} post="metal" />
        ))}
      </group>
    );
  }
  const single = floors === 1;
  const y = single ? 0.4 : fh;
  const bw = single ? W - 0.6 : 3.6;
  const bd = single ? 2.2 : 1.5;
  const cx = single ? 0 : x;
  const z = D / 2 + bd / 2;
  const post: MaterialName = isFlat(p) ? "metal" : "trim";
  return (
    <group>
      <TBox size={[bw, single ? y : 0.2, bd]} mat={single ? "deck" : "slab"} position={[cx, single ? y / 2 : y - 0.1, z]} />
      {isFlat(p) ? (
        <GlassRail length={bw} position={[cx, y, z + bd / 2 - 0.05]} post={post} />
      ) : (
        <group>
          <TBox size={[bw, 0.07, 0.1]} mat={post} position={[cx, y + 0.98, z + bd / 2 - 0.05]} />
          {Array.from({ length: Math.round(bw / 0.16) + 1 }).map((_, i) => {
            const px = cx - bw / 2 + (bw * i) / Math.round(bw / 0.16);
            if (single && Math.abs(px - x) < 0.8) return null;
            return <TBox key={i} size={[0.04, 0.95, 0.04]} mat={post} position={[px, y + 0.48, z + bd / 2 - 0.05]} cast={false} />;
          })}
        </group>
      )}
    </group>
  );
}

function Portico({ p, x }: { p: HouseParams; x: number }) {
  const { m } = useMats();
  const z = p.depth / 2;
  const h = 2.9;
  return (
    <group position={[x, 0, z]}>
      <TBox size={[2.6, 0.2, 1.8]} mat="paving" position={[0, 0.1, 0.9]} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.05, h / 2 + 0.2, 1.55]} material={m.trim} castShadow receiveShadow>
          <cylinderGeometry args={[0.13, 0.15, h, 20]} />
        </mesh>
      ))}
      <TBox size={[2.7, 0.22, 2]} mat="trim" position={[0, h + 0.3, 0.95]} />
      <group position={[0, h + 0.41, 0.95]}>
        <mesh rotation={[0, 0, 0]} castShadow material={m.roof} position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.001, 1.55, 0.6, 4, 1, false, Math.PI / 4]} />
        </mesh>
      </group>
    </group>
  );
}

function Garage({ p }: { p: HouseParams }) {
  const flat = isFlat(p);
  const gw = 4.2, gd = Math.min(6.5, p.depth), gh = 3;
  const x = -p.width / 2 - gw / 2;
  const z = p.depth / 2 - gd / 2;
  const doorTex = useMemo(() => makeGarageDoorTexture(flat ? "#3a3d40" : p.colors.trim), [flat, p.colors.trim]);
  useEffect(() => () => doorTex.dispose(), [doorTex]);
  return (
    <group>
      <TBox size={[gw, gh, gd]} mat={p.modernPanels ? "panel" : "wall"} position={[x, gh / 2, z]} />
      <TBox size={[gw + 0.8, 0.32, gd + 0.8]} mat={flat ? "slab" : "trim"} position={[x - 0.2, gh + 0.16, z]} />
      {flat && <TBox size={[gw + 0.4, 0.03, 0.05]} mat="led" position={[x - 0.2, gh - 0.01, p.depth / 2 + 0.25]} cast={false} />}
      <mesh position={[x, 1.25, p.depth / 2 + 0.03]} receiveShadow>
        <boxGeometry args={[3.2, 2.5, 0.06]} />
        <meshStandardMaterial map={doorTex} roughness={0.45} metalness={flat ? 0.5 : 0.1} />
      </mesh>
      <TBox size={[3.8, 0.06, 11]} mat="concrete" position={[x, 0.03, p.depth / 2 + 5.5]} cast={false} />
    </group>
  );
}

function Pool({ p }: { p: HouseParams }) {
  const x = p.width / 2 + 5.2;
  const pw = 4.2, pl = 8;
  const c = 0.6;
  return (
    <group position={[x, 0, -0.3]}>
      <TBox size={[pw + 2 * c, 0.2, c]} mat="paving" position={[0, 0.1, pl / 2 + c / 2]} />
      <TBox size={[pw + 2 * c, 0.2, c]} mat="paving" position={[0, 0.1, -pl / 2 - c / 2]} />
      <TBox size={[c, 0.2, pl]} mat="paving" position={[pw / 2 + c / 2, 0.1, 0]} />
      <TBox size={[c, 0.2, pl]} mat="paving" position={[-pw / 2 - c / 2, 0.1, 0]} />
      <TBox size={[pw, 0.06, pl]} mat="poolTile" position={[0, 0.03, 0]} cast={false} />
      <TBox size={[pw, 0.02, pl]} mat="water" position={[0, 0.15, 0]} cast={false} />
      {[-1.2, 0.2].map((dz) => (
        <group key={dz} position={[pw / 2 + c + 1.1, 0, dz]}>
          <TBox size={[0.7, 0.08, 1.9]} mat="metal" position={[0, 0.32, 0]} />
          <TBox size={[0.62, 0.1, 1.3]} mat="cushion" position={[0, 0.41, 0.25]} />
          <TBox size={[0.62, 0.1, 0.7]} mat="cushion" position={[0, 0.62, -0.62]} rotation={[0.6, 0, 0]} />
          {[-0.8, 0.8].map((k) => (
            <TBox key={k} size={[0.6, 0.28, 0.05]} mat="metal" position={[0, 0.14, k]} />
          ))}
        </group>
      ))}
    </group>
  );
}

function Office({ p }: { p: HouseParams }) {
  return (
    <group position={[-p.width / 2 + 2, 0, -p.depth / 2 - 6.4]}>
      <TBox size={[3.8, 2.8, 3.2]} mat={p.modernPanels ? "panel" : "wall"} position={[0, 1.4, 0]} />
      <TBox size={[4.5, 0.25, 3.9]} mat="slab" position={[0, 2.92, 0]} />
      <TBox size={[2.9, 1.9, 0.04]} mat="warmLight" position={[0, 1.35, 1.6]} cast={false} />
      <group position={[0, 1.35, 1.6]}>
        <Glazing w={2.9} h={1.9} frame="metal" mullionsV={2} />
      </group>
      {[0, 1, 2].map((i) => (
        <TBox key={i} size={[0.7, 0.05, 0.5]} mat="paving" position={[0.2, 0.03, 2.4 + i * 0.9]} cast={false} />
      ))}
    </group>
  );
}

function Patio({ p }: { p: HouseParams }) {
  const { m } = useMats();
  return (
    <group position={[0, 0, -p.depth / 2 - 2.4]}>
      <TBox size={[6, 0.18, 3.8]} mat="deck" position={[0, 0.09, 0]} />
      <TBox size={[1.8, 0.06, 0.9]} mat="wood" position={[0, 0.95, 0]} />
      {[-0.75, 0.75].map((x) => (
        <TBox key={x} size={[0.06, 0.75, 0.7]} mat="metal" position={[x, 0.55, 0]} />
      ))}
      {[-0.6, 0, 0.6].map((x) =>
        [-1, 1].map((s) => (
          <group key={`${x}${s}`} position={[x, 0.18, s * 0.85]}>
            <TBox size={[0.45, 0.06, 0.45]} mat="cushion" position={[0, 0.45, 0]} />
            <TBox size={[0.45, 0.5, 0.05]} mat="metal" position={[0, 0.7, s * 0.22]} />
            <TBox size={[0.04, 0.45, 0.04]} mat="metal" position={[0, 0.22, 0]} />
          </group>
        )),
      )}
      <mesh position={[0, 1.6, 0]} material={m.metal}>
        <cylinderGeometry args={[0.03, 0.03, 2.8, 8]} />
      </mesh>
      <mesh position={[0, 2.75, 0]} material={m.fabric} castShadow>
        <coneGeometry args={[1.7, 0.55, 16, 1, true]} />
      </mesh>
    </group>
  );
}

function FirePit({ p }: { p: HouseParams }) {
  const { m } = useMats();
  return (
    <group position={[p.width / 2 + 5, 0, p.depth / 2 + 7.5]}>
      <TBox size={[5.4, 0.08, 4.4]} mat="paving" position={[0, 0.04, 0]} cast={false} />
      <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.stone} castShadow receiveShadow>
        <torusGeometry args={[0.7, 0.24, 12, 28]} />
      </mesh>
      <mesh position={[0, 0.35, 0]} material={m.flame}>
        <coneGeometry args={[0.32, 0.6, 10]} />
      </mesh>
      <pointLight position={[0, 1, 0]} color="#ff9a4d" intensity={8} distance={8} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.9, 0, 0]}>
          <TBox size={[0.5, 0.08, 2]} mat="wood" position={[0, 0.45, 0]} />
          <TBox size={[0.4, 0.41, 0.12]} mat="metal" position={[0, 0.2, 0.8]} />
          <TBox size={[0.4, 0.41, 0.12]} mat="metal" position={[0, 0.2, -0.8]} />
        </group>
      ))}
    </group>
  );
}

function plantsFor(p: HouseParams, doorT: number, frontOffset: number): PlantSpec[] {
  const out: PlantSpec[] = [];
  const W = p.width, D = p.depth;
  if (p.garden) {
    const z = D / 2 + 1.0 + frontOffset;
    for (let x = -W / 2 + 0.5; x < W / 2 - 0.3; x += 0.75) {
      if (Math.abs(x - doorT) < 1.3) continue;
      out.push({ kind: Math.round(x / 0.75) % 3 === 0 ? "flowers" : "bush", x, z, s: 0.9, y: 0.12 });
    }
    out.push({ kind: "round", x: p.garage ? -W / 2 - 7 : -W / 2 - 3, z: -D / 2 - 2, s: 1.1 });
    out.push({ kind: "round", x: W / 2 + (p.pool ? 9.5 : 3), z: -D / 2 - 3, s: 1 });
    out.push({ kind: "bush", x: W / 2 + 1.5, z: D / 2 + 1.2, s: 1.1 });
    out.push({ kind: "bush", x: p.garage ? -W / 2 - 4.8 : -W / 2 - 1.2, z: D / 2 + 1.2, s: 1.1 });
  }
  if (p.privacyHedge) {
    for (let x = -W / 2 - 8; x <= W / 2 + 8; x += 0.8) out.push({ kind: "bush", x, z: -D / 2 - 9.5, s: 1.6 });
  }
  return out;
}

export function House({ p }: { p: HouseParams }) {
  const H = p.floors * p.floorHeight;
  const { openings } = useMemo(() => layoutOpenings(p), [p]);
  const frontDoor = openings.find((o) => o.face === "front" && o.kind === "door");
  const balconyDoor = openings.find((o) => o.kind === "balcony-door");
  const doorT = frontDoor?.t ?? 0;
  const frontOffset = p.balcony && p.floors === 1 ? 2.2 : 0;
  const wallMat: MaterialName = p.modernPanels ? "panel" : "wall";
  const plants = useMemo(() => plantsFor(p, doorT, frontOffset), [p, doorT, frontOffset]);
  const flat = isFlat(p);

  return (
    <group>
      <TBox size={[p.width, H, p.depth]} mat={wallMat} position={[0, H / 2, 0]} />
      {!flat && (
        <>
          <TBox size={[p.width + 0.16, 0.35, p.depth + 0.16]} mat={p.style === "cabin" ? "stone" : "brick"} position={[0, 0.175, 0]} />
          {[-1, 1].flatMap((sx) =>
            [-1, 1].map((sz) => (
              <TBox key={`${sx}${sz}`} size={[0.2, H, 0.2]} mat="trim" position={[(sx * p.width) / 2, H / 2, (sz * p.depth) / 2]} />
            )),
          )}
          {Array.from({ length: p.floors - 1 }).map((_, i) => (
            <TBox key={i} size={[p.width + 0.1, 0.16, p.depth + 0.1]} mat="trim" position={[0, (i + 1) * p.floorHeight, 0]} />
          ))}
        </>
      )}
      {p.style === "minimalist" &&
        Array.from({ length: p.floors - 1 }).map((_, i) => (
          <TBox key={i} size={[p.width + 0.3, 0.3, p.depth + 0.3]} mat="slab" position={[0, (i + 1) * p.floorHeight, 0]} />
        ))}

      <Openings p={p} openings={openings} />

      {p.style === "modern" && <ModernShell p={p} frontDoorT={doorT} />}
      {p.roof === "shed" && <ShedRoof p={p} wallMat={wallMat} />}
      {(p.roof === "gable" || p.roof === "aframe") && <PitchedRoof p={p} wallMat={wallMat} />}
      {p.roof === "flat" && p.style !== "modern" && <TBox size={[p.width + 2, 0.4, p.depth + 2]} mat="slab" position={[0, H + 0.2, 0]} />}

      {p.chimney && p.style !== "modern" && (
        <TBox
          size={[1, p.roofHeight + 1.4, 1]}
          mat={p.style === "colonial" ? "brick" : "stone"}
          position={[p.width / 2 - 1.4, H + (p.roofHeight + 1.4) / 2, -p.depth / 4]}
        />
      )}

      {p.style === "minimalist" && frontDoor && (
        <group>
          <TBox size={[2.8, 0.18, 1.6]} mat="slab" position={[doorT, 2.9, p.depth / 2 + 0.8]} />
          <TBox size={[2.6, 0.03, 0.05]} mat="led" position={[doorT, 2.8, p.depth / 2 + 1.5]} cast={false} />
        </group>
      )}
      {p.style === "colonial" && frontDoor && !frontOffset && <Portico p={p} x={doorT} />}
      {p.style === "cabin" && !frontOffset && (
        <group>
          <TBox size={[p.width, 0.35, 2.4]} mat="deck" position={[0, 0.175, p.depth / 2 + 1.2]} />
          {[-1, 1].map((s) => (
            <TBox key={s} size={[0.22, 2.6, 0.22]} mat="wood" position={[(s * (p.width - 0.4)) / 2, 1.65, p.depth / 2 + 2.25]} />
          ))}
          <TBox size={[p.width + 0.3, 0.2, 2.7]} mat="roof" position={[0, 3.05, p.depth / 2 + 1.25]} rotation={[0.18, 0, 0]} />
        </group>
      )}

      {/* Front path */}
      <TBox size={[1.6, 0.05, 7]} mat="paving" position={[doorT, 0.025, p.depth / 2 + frontOffset + 4.3]} cast={false} />

      {p.garage && <Garage p={p} />}
      {p.pool && <Pool p={p} />}
      {p.office && <Office p={p} />}
      {p.patio && <Patio p={p} />}
      {p.firepit && <FirePit p={p} />}
      {p.balcony && <Balcony p={p} x={balconyDoor?.t ?? doorT} />}
      {p.garden && (
        <TBox size={[p.width - 0.4, 0.12, 0.9]} mat="soil" position={[0, 0.06, p.depth / 2 + 1 + frontOffset]} cast={false} />
      )}
      {plants.length > 0 && <Vegetation items={plants} seed={3} />}
    </group>
  );
}
