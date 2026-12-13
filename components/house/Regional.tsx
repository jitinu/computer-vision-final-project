"use client";

import * as THREE from "three";
import type { HouseParams } from "@/lib/house-params";
import type { Style } from "@/lib/types";
import type { Opening } from "./layout";
import { TBox, useMats, type MaterialName } from "./materials";
import { Tube } from "./roofs";

type Vec3 = [number, number, number];

export const isStilted = (s: Style) => s === "thai" || s === "filipino";

/** Depth of the raised deck in front of the walls for houses on stilts. */
export function stiltFront(p: HouseParams) {
  return p.style === "thai" ? 2.4 : p.style === "filipino" ? 0.9 : 0;
}

/** How far stairs and decks reach in front of the walls for the stilted styles. */
export function stiltFrontDepth(p: HouseParams) {
  return stiltFront(p) + p.base * 1.05 + 0.2;
}

function Post({ r, h, mat, position, sides = 12 }: { r: number; h: number; mat: MaterialName; position: Vec3; sides?: number }) {
  const { m } = useMats();
  return (
    <mesh position={[position[0], position[1] + h / 2, position[2]]} material={m[mat]} castShadow receiveShadow>
      <cylinderGeometry args={[r * 0.9, r, h, sides]} />
    </mesh>
  );
}

function Dome({ r, position, mat = "trim" }: { r: number; position: Vec3; mat?: MaterialName }) {
  const { m } = useMats();
  return (
    <group position={position}>
      <mesh material={m[mat]} scale={[1, 1.15, 1]} castShadow>
        <sphereGeometry args={[r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position={[0, r * 1.15 + 0.1, 0]} material={m.gold}>
        <coneGeometry args={[0.05, 0.3, 8]} />
      </mesh>
    </group>
  );
}

/** Stilts, floor beams and the entrance stair (Thai) or bamboo ladder (Filipino), in world coordinates. */
export function StiltBase({ p, doorT }: { p: HouseParams; doorT: number }) {
  if (!isStilted(p.style)) return null;
  const { width: W, depth: D, base } = p;
  const front = stiltFront(p);
  const bamboo = p.style === "filipino";
  const mat: MaterialName = bamboo ? "bamboo" : "teak";
  const nx = Math.max(3, Math.round(W / 2) + 1);
  const nz = Math.max(3, Math.round((D + front) / 2) + 1);
  const run = base * 1.05;
  const steps = Math.ceil(base / 0.22);
  const rise = base / steps;
  const tread = run / steps;
  const z0 = D / 2 + front;
  const a = Math.atan2(base, run);
  const hyp = Math.hypot(base, run);
  return (
    <group>
      {Array.from({ length: nx }).flatMap((_, i) =>
        Array.from({ length: nz }).map((__, j) => (
          <Post
            key={`${i}-${j}`}
            r={bamboo ? 0.09 : 0.15}
            h={base}
            mat={mat}
            position={[-W / 2 + 0.15 + ((W - 0.3) * i) / (nx - 1), 0, -D / 2 + 0.15 + ((D + front - 0.3) * j) / (nz - 1)]}
          />
        )),
      )}
      <TBox size={[W + 0.2, 0.22, D + front]} mat={mat} position={[0, base - 0.11, front / 2]} />
      {bamboo ? (
        <group>
          {[-1, 1].map((s) => (
            <group key={s} position={[doorT + s * 0.45, base / 2, z0 + run / 2]} rotation={[a, 0, 0]}>
              <TBox size={[0.09, 0.09, hyp]} mat="bamboo" />
            </group>
          ))}
          {Array.from({ length: steps }).map((_, i) => (
            <TBox key={i} size={[0.95, 0.06, 0.14]} mat="bamboo" position={[doorT, base - (i + 1) * rise, z0 + (i + 1) * tread - 0.07]} />
          ))}
        </group>
      ) : (
        <group>
          {Array.from({ length: steps }).map((_, i) => (
            <TBox key={i} size={[1.3, 0.07, tread + 0.06]} mat="teak" position={[doorT, base - (i + 1) * rise, z0 + (i + 0.5) * tread]} />
          ))}
          {[-1, 1].map((s) => (
            <group key={s} position={[doorT + s * 0.7, base / 2, z0 + run / 2]} rotation={[a, 0, 0]}>
              <TBox size={[0.1, 0.3, hyp]} mat="teak" />
              <TBox size={[0.06, 0.06, hyp]} mat="teak" position={[0, 0.9, 0]} />
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

function Railing({ length, gapAt, gap = 1.4, mat, h = 0.8, solid = false }: { length: number; gapAt?: number; gap?: number; mat: MaterialName; h?: number; solid?: boolean }) {
  const parts: [number, number][] = gapAt === undefined ? [[-length / 2, length / 2]] : [[-length / 2, gapAt - gap / 2], [gapAt + gap / 2, length / 2]];
  return (
    <group>
      {parts
        .filter(([a, b]) => b - a > 0.1)
        .map(([a, b], k) => {
          const L = b - a;
          const c = (a + b) / 2;
          return (
            <group key={k}>
              <TBox size={[L, 0.08, 0.1]} mat={mat} position={[c, h, 0]} />
              {solid ? (
                <TBox size={[L, h * 0.7, 0.05]} mat={mat} position={[c, h * 0.4, 0]} />
              ) : (
                Array.from({ length: Math.max(2, Math.round(L / 0.25)) + 1 }).map((_, i, arr) => (
                  <TBox key={i} size={[0.05, h, 0.05]} mat={mat} position={[a + (L * i) / (arr.length - 1), h / 2, 0]} cast={false} />
                ))
              )}
            </group>
          );
        })}
    </group>
  );
}

/** Thai house: open teak terrace with a low balustrade and kalae finials crossing at each gable peak. */
export function ThaiShell({ p, doorT }: { p: HouseParams; doorT: number }) {
  const { width: W, depth: D, floorHeight: fh, floors, roofHeight: rh } = p;
  const H = floors * fh;
  const front = stiltFront(p);
  const oh = 0.5;
  const run = D / 2 + oh;
  const a = Math.atan2(rh, run);
  const apexY = H + rh + 0.2;
  const gx = W / 2 + oh;
  return (
    <group>
      <TBox size={[W, 0.12, front]} mat="teak" position={[0, -0.06, D / 2 + front / 2]} />
      <group position={[0, 0, D / 2 + front - 0.05]}>
        <Railing length={W} gapAt={doorT} mat="teak" solid h={0.75} />
      </group>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (W / 2 - 0.05), 0, D / 2 + front / 2]} rotation={[0, Math.PI / 2, 0]}>
          <Railing length={front} mat="teak" solid h={0.75} />
        </group>
      ))}
      {/* Wall plates and corner posts in dark teak */}
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <TBox key={`${sx}${sz}`} size={[0.22, H, 0.22]} mat="timber" position={[(sx * W) / 2, H / 2, (sz * D) / 2]} />))}
      <TBox size={[W + 0.2, 0.2, D + 0.2]} mat="timber" position={[0, H - 0.1, 0]} />
      {/* Kalae: the barge boards cross at the peak and flare up past it */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * gx, 0, 0]}>
          {[-1, 1].map((s) => (
            <group key={s} position={[0, apexY + 0.45 * Math.sin(a), -s * 0.45 * Math.cos(a)]} rotation={[s * a, 0, 0]}>
              <TBox size={[0.08, 0.26, 1.1]} mat="timber" />
            </group>
          ))}
          {[-1, 1].map((s) => (
            <Tube
              key={`h${s}`}
              points={[
                new THREE.Vector3(0, H + 0.12, s * (run - 0.05)),
                new THREE.Vector3(0, H + 0.16, s * (run + 0.18)),
                new THREE.Vector3(0, H + 0.42, s * (run + 0.32)),
              ]}
              radius={0.05}
              mat="gold"
            />
          ))}
        </group>
      ))}
    </group>
  );
}

/** Vietnamese house: dark wooden front facade, deep veranda with round columns on stone bases. */
export function VietnameseShell({ p }: { p: HouseParams }) {
  const { m } = useMats();
  const { width: W, depth: D, floorHeight: fh, floors } = p;
  const H = floors * fh;
  const colZ = D / 2 + 1.1;
  const n = Math.max(4, Math.round(W / 2.2) + 1);
  return (
    <group>
      <TBox size={[W, H, 0.04]} mat="teak" position={[0, H / 2, D / 2 + 0.02]} />
      {Array.from({ length: n }).map((_, i) => {
        const x = -W / 2 + 0.15 + ((W - 0.3) * i) / (n - 1);
        return (
          <group key={i}>
            <TBox size={[0.12, H, 0.08]} mat="timber" position={[x, H / 2, D / 2 + 0.05]} />
            <Post r={0.14} h={H - 0.15} mat="timber" position={[x, 0, colZ]} />
            <mesh position={[x, 0.08, colZ]} material={m.cutStone} castShadow>
              <cylinderGeometry args={[0.24, 0.26, 0.16, 14]} />
            </mesh>
          </group>
        );
      })}
      <TBox size={[W + 0.3, 0.26, 0.24]} mat="timber" position={[0, H - 0.28, colZ]} />
      {Array.from({ length: n }).map((_, i) => (
        <TBox key={`b${i}`} size={[0.1, 0.16, 1.1]} mat="timber" position={[-W / 2 + 0.15 + ((W - 0.3) * i) / (n - 1), H - 0.22, D / 2 + 0.55]} />
      ))}
      <TBox size={[W, 0.12, 1.25]} mat="terracotta" position={[0, 0.06, D / 2 + 0.62]} />
    </group>
  );
}

/** Bahay kubo: bamboo corner posts and belt, a small front landing with a bamboo railing. */
export function FilipinoShell({ p, doorT }: { p: HouseParams; doorT: number }) {
  const { width: W, depth: D, floorHeight: fh, floors } = p;
  const H = floors * fh;
  const front = stiltFront(p);
  return (
    <group>
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Post key={`${sx}${sz}`} r={0.11} h={H} mat="bamboo" position={[(sx * W) / 2, 0, (sz * D) / 2]} />))}
      <TBox size={[W + 0.12, 0.18, D + 0.12]} mat="bamboo" position={[0, 0.09, 0]} />
      <TBox size={[W + 0.12, 0.14, D + 0.12]} mat="bamboo" position={[0, H - 0.07, 0]} />
      <TBox size={[W, 0.1, front]} mat="bamboo" position={[0, -0.05, D / 2 + front / 2]} />
      <group position={[0, 0, D / 2 + front - 0.05]}>
        <Railing length={W} gapAt={doorT} gap={1.1} mat="bamboo" h={0.85} />
      </group>
    </group>
  );
}

/** Balinese house: carved stone corner pillars, a stone frieze and a veranda of gilded timber columns. */
export function BalineseShell({ p }: { p: HouseParams }) {
  const { width: W, depth: D, floorHeight: fh, floors } = p;
  const H = floors * fh;
  const colZ = D / 2 + 0.85;
  const n = Math.max(3, Math.round(W / 2.6) + 1);
  return (
    <group>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <group key={`${sx}${sz}`} position={[(sx * W) / 2, 0, (sz * D) / 2]}>
            <TBox size={[0.55, H, 0.55]} mat="cutStone" position={[0, H / 2, 0]} />
            {[0.4, H * 0.5, H - 0.35].map((y) => (
              <TBox key={y} size={[0.68, 0.18, 0.68]} mat="cutStone" position={[0, y, 0]} />
            ))}
          </group>
        )),
      )}
      <TBox size={[W + 0.1, 0.5, D + 0.1]} mat="cutStone" position={[0, H - 0.25, 0]} />
      <TBox size={[W + 0.14, 0.06, D + 0.14]} mat="gold" position={[0, H - 0.55, 0]} />
      <TBox size={[W + 0.1, 0.45, D + 0.1]} mat="cutStone" position={[0, 0.225, 0]} />
      {Array.from({ length: n }).map((_, i) => {
        const x = -W / 2 + 0.3 + ((W - 0.6) * i) / (n - 1);
        return (
          <group key={i}>
            <Post r={0.13} h={H - 0.3} mat="timber" position={[x, 0, colZ]} sides={8} />
            <TBox size={[0.36, 0.2, 0.36]} mat="gold" position={[x, H - 0.4, colZ]} />
            <TBox size={[0.36, 0.22, 0.36]} mat="cutStone" position={[x, 0.11, colZ]} />
          </group>
        );
      })}
      <TBox size={[W + 0.2, 0.24, 0.24]} mat="timber" position={[0, H - 0.2, colZ]} />
    </group>
  );
}

/** Candi bentar: the split temple gate at the end of the front path (world coordinates). */
export function SplitGate({ x, z }: { x: number; z: number }) {
  const tiers = 7;
  return (
    <group position={[x, 0, z]}>
      {[-1, 1].map((s) => (
        <group key={s}>
          {Array.from({ length: tiers }).map((_, i) => {
            const w = 1.7 - i * 0.18;
            const h = i === 0 ? 1.4 : 0.55;
            const y = i === 0 ? 0.7 : 1.4 + (i - 0.5) * 0.55;
            return <TBox key={i} size={[w, h, w * 0.9]} mat={i % 2 ? "cutStone" : "brick"} position={[s * (0.95 + w / 2), y, 0]} />;
          })}
          <TBox size={[0.35, 0.5, 0.35]} mat="cutStone" position={[s * (0.95 + 0.25), 1.4 + (tiers - 0.5) * 0.55, 0]} />
        </group>
      ))}
    </group>
  );
}

/** Indian haveli: crenellated parapet, chhajja eaves, rooftop chhatris and carved jharokha bay windows. */
export function IndianShell({ p, openings }: { p: HouseParams; openings: Opening[] }) {
  const { width: W, depth: D, floorHeight: fh, floors } = p;
  const H = floors * fh;
  const merlons = (L: number) => Math.max(3, Math.round(L / 0.8));
  const jharokhaFloor = floors > 1 ? 1 : 0;
  const bays = openings.filter((o) => o.face === "front" && o.kind === "window" && o.floor >= jharokhaFloor);
  return (
    <group>
      {/* Parapet with merlons */}
      {[
        { len: W + 0.3, pos: [0, H, D / 2] as Vec3, rot: 0 },
        { len: W + 0.3, pos: [0, H, -D / 2] as Vec3, rot: 0 },
        { len: D, pos: [W / 2, H, 0] as Vec3, rot: Math.PI / 2 },
        { len: D, pos: [-W / 2, H, 0] as Vec3, rot: Math.PI / 2 },
      ].map((e, i) => (
        <group key={i} position={e.pos} rotation={[0, e.rot, 0]}>
          <TBox size={[e.len, 0.7, 0.3]} mat="wall" position={[0, 0.35, 0]} />
          <TBox size={[e.len + 0.1, 0.1, 0.42]} mat="trim" position={[0, 0.72, 0]} />
          {Array.from({ length: merlons(e.len) }).map((_, k, arr) => (
            <TBox key={k} size={[0.3, 0.35, 0.3]} mat="wall" position={[-e.len / 2 + 0.15 + ((e.len - 0.3) * k) / (arr.length - 1), 0.95, 0]} />
          ))}
        </group>
      ))}
      <TBox size={[W, 0.12, D]} mat="slab" position={[0, H + 0.06, 0]} />
      {/* Chhajja: thin sloping stone eaves at each floor line */}
      {Array.from({ length: floors }).map((_, f) => (
        <group key={f} position={[0, (f + 1) * fh - 0.12, 0]}>
          <TBox size={[W + 0.9, 0.08, 0.6]} mat="trim" position={[0, 0, D / 2 + 0.28]} rotation={[0.25, 0, 0]} />
          <TBox size={[W + 0.9, 0.08, 0.6]} mat="trim" position={[0, 0, -D / 2 - 0.28]} rotation={[-0.25, 0, 0]} />
          <TBox size={[0.6, 0.08, D + 0.9]} mat="trim" position={[W / 2 + 0.28, 0, 0]} rotation={[0, 0, -0.25]} />
          <TBox size={[0.6, 0.08, D + 0.9]} mat="trim" position={[-W / 2 - 0.28, 0, 0]} rotation={[0, 0, 0.25]} />
        </group>
      ))}
      {/* Chhatris on the roof corners */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => {
          const x = sx * (W / 2 - 0.7), z = sz * (D / 2 - 0.7);
          return (
            <group key={`${sx}${sz}`} position={[x, H + 0.12, z]}>
              {[-1, 1].flatMap((a) => [-1, 1].map((b) => <Post key={`${a}${b}`} r={0.06} h={1.2} mat="trim" position={[a * 0.38, 0, b * 0.38]} sides={8} />))}
              <TBox size={[1.15, 0.12, 1.15]} mat="trim" position={[0, 1.26, 0]} />
              <Dome r={0.5} position={[0, 1.32, 0]} />
            </group>
          );
        }),
      )}
      {/* Jharokhas over the front windows */}
      {bays.map((o, i) => {
        const w = (o.w ?? 0.9) + 0.5;
        const y = o.floor * fh + fh * 0.52;
        const h = (o.h ?? 1.4) + 0.3;
        const dep = 0.7;
        return (
          <group key={i} position={[o.t, y, D / 2]}>
            <TBox size={[w, 0.16, dep]} mat="trim" position={[0, -h / 2 - 0.08, dep / 2]} />
            <mesh position={[0, -h / 2 - 0.35, dep / 2 - 0.1]} rotation={[Math.PI, 0, 0]} castShadow>
              <coneGeometry args={[w * 0.32, 0.45, 4, 1, false, Math.PI / 4]} />
              <meshStandardMaterial color="#e8d7b6" roughness={0.8} />
            </mesh>
            {[-1, 1].flatMap((sx) => [0.1, dep - 0.08].map((z) => <Post key={`${sx}${z}`} r={0.05} h={h} mat="trim" position={[sx * (w / 2 - 0.06), -h / 2, z]} sides={8} />))}
            <TBox size={[w - 0.1, h * 0.3, 0.05]} mat="trim" position={[0, -h / 2 + h * 0.15, dep - 0.05]} />
            <TBox size={[w + 0.3, 0.1, dep + 0.3]} mat="trim" position={[0, h / 2 + 0.05, dep / 2]} />
            <Dome r={w * 0.42} position={[0, h / 2 + 0.1, dep / 2]} />
          </group>
        );
      })}
    </group>
  );
}
