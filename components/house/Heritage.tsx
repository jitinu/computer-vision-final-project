"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { HouseParams } from "@/lib/house-params";
import { faceLength, WINDOW_SIZE, type Face, type Opening } from "./layout";
import { TBox, useMats, type MaterialName } from "./materials";
import { CrossGable } from "./roofs";

type Vec3 = [number, number, number];
const FACES: Face[] = ["front", "back", "right", "left"];

export function faceTransform(p: HouseParams, face: Face): { position: Vec3; rotY: number } {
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

/** How far the raised platform sticks out in front of the walls. */
export function platformMargin(p: HouseParams) {
  if (p.style === "chinese") return 1.9;
  if (p.style === "hanok") return 1.3;
  if (p.style === "japanese") return 1.25;
  if (p.style === "vietnamese") return 1.5;
  if (p.style === "balinese") return 1.2;
  return 0;
}

/** Post positions along a facade: the corners plus the gaps between openings. */
function postSpots(p: HouseParams, face: Face, openings: Opening[]) {
  const L = faceLength(p, face);
  const half = WINDOW_SIZE[p.style][0] / 2 + 0.25;
  const ts = openings
    .filter((o) => o.face === face)
    .map((o) => o.t)
    .sort((a, b) => a - b);
  const spots = [-L / 2 + 0.12, L / 2 - 0.12];
  const edges = [-L / 2, ...ts, L / 2];
  for (let i = 0; i < edges.length - 1; i++) {
    const a = i === 0 ? edges[i] : edges[i] + half;
    const b = i === edges.length - 2 ? edges[i + 1] : edges[i + 1] - half;
    if (b - a > 0.5 && i > 0 && i < edges.length - 2) spots.push((a + b) / 2);
    else if (b - a > 2.6) spots.push((edges[i] + edges[i + 1]) / 2);
  }
  return spots;
}

function Column({ r, h, mat, position }: { r: number; h: number; mat: MaterialName; position: Vec3 }) {
  const { m } = useMats();
  return (
    <mesh position={[position[0], position[1] + h / 2, position[2]]} material={m[mat]} castShadow receiveShadow>
      <cylinderGeometry args={[r * 0.92, r, h, 16]} />
    </mesh>
  );
}

function HangingLantern({ position }: { position: Vec3 }) {
  const { m } = useMats();
  return (
    <group position={position}>
      <mesh position={[0, 0.45, 0]} material={m.iron}>
        <cylinderGeometry args={[0.01, 0.01, 0.5, 4]} />
      </mesh>
      <mesh scale={[1, 1.25, 1]} material={m.lantern}>
        <sphereGeometry args={[0.26, 20, 14]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, s * 0.31, 0]} material={m.gold}>
          <cylinderGeometry args={[0.1, 0.1, 0.06, 12]} />
        </mesh>
      ))}
      <mesh position={[0, -0.48, 0]} material={m.lantern}>
        <cylinderGeometry args={[0.015, 0.04, 0.3, 6]} />
      </mesh>
    </group>
  );
}

/** Exposed timber frame, wall bands, verandas and columns for hanok, Japanese and Chinese houses. */
export function AsianShell({ p, openings }: { p: HouseParams; openings: Opening[] }) {
  const { m } = useMats();
  const { width: W, depth: D, floorHeight: fh, floors } = p;
  const H = floors * fh;
  const round = p.style !== "japanese";
  const postMat: MaterialName = p.style === "chinese" ? "lacquer" : "timber";
  const band = p.style === "hanok" ? { h: 0.5, mat: "cutStone" as MaterialName } : p.style === "japanese" ? { h: 0.9, mat: "charred" as MaterialName } : { h: 0.85, mat: "cutStone" as MaterialName };
  const colZ = D / 2 + 1.15;
  const nCols = Math.max(3, Math.round(W / 2.4) + 1);
  return (
    <group>
      {FACES.map((face) => {
        const { position, rotY } = faceTransform(p, face);
        const L = faceLength(p, face);
        return (
          <group key={face} position={position} rotation={[0, rotY, 0]}>
            <TBox size={[L, band.h, 0.05]} mat={band.mat} position={[0, band.h / 2, 0.025]} />
            {postSpots(p, face, openings).map((t, i) =>
              round ? (
                <Column key={i} r={0.15} h={H} mat={postMat} position={[t, 0, 0.06]} />
              ) : (
                <TBox key={i} size={[0.2, H, 0.14]} mat={postMat} position={[t, H / 2, 0.06]} />
              ),
            )}
            {Array.from({ length: floors }).map((_, f) => (
              <TBox key={f} size={[L + 0.3, 0.3, 0.16]} mat={postMat} position={[0, (f + 1) * fh - 0.15, 0.08]} />
            ))}
            {p.style === "chinese" && <TBox size={[L + 0.3, 0.07, 0.18]} mat="gold" position={[0, H - 0.33, 0.09]} />}
          </group>
        );
      })}

      {p.style === "hanok" && <TBox size={[W, 0.12, 1.15]} mat="deck" position={[0, 0.06, D / 2 + 0.6]} />}
      {p.style === "japanese" && (
        <group>
          <TBox size={[W + 1.15, 0.1, 1.15]} mat="cedar" position={[0.575, 0.05, D / 2 + 0.575]} />
          <TBox size={[1.15, 0.1, D]} mat="cedar" position={[W / 2 + 0.575, 0.05, 0]} />
        </group>
      )}
      {p.style === "chinese" && (
        <group>
          {Array.from({ length: nCols }).map((_, i) => {
            const x = -W / 2 + 0.2 + ((W - 0.4) * i) / (nCols - 1);
            return (
              <group key={i}>
                <Column r={0.17} h={H - 0.3} mat="lacquer" position={[x, 0, colZ]} />
                <mesh position={[x, 0.1, colZ]} material={m.cutStone} castShadow>
                  <cylinderGeometry args={[0.28, 0.3, 0.2, 16]} />
                </mesh>
                {i < nCols - 1 && <HangingLantern position={[x + (W - 0.4) / (nCols - 1) / 2, H - 1.05, colZ]} />}
              </group>
            );
          })}
          <TBox size={[W + 0.4, 0.32, 0.3]} mat="lacquer" position={[0, H - 0.16, colZ]} />
          <TBox size={[W + 0.4, 0.07, 0.32]} mat="gold" position={[0, H - 0.36, colZ]} />
        </group>
      )}
    </group>
  );
}

/** Stone platform, wooden skirting and steps under raised East Asian houses (world coordinates). */
export function Platform({ p, doorT }: { p: HouseParams; doorT: number }) {
  const { width: W, depth: D, base } = p;
  if (base <= 0 || platformMargin(p) <= 0) return null;
  const mg = platformMargin(p);
  const steps = Math.max(2, Math.round(base / 0.2));
  const sh = base / (steps + 0.4);
  if (p.style === "japanese") {
    return (
      <group>
        <TBox size={[W, base, D]} mat="charred" position={[0, base / 2, 0]} />
        {Array.from({ length: Math.round((W + 1.2) / 1.8) + 1 }).map((_, i, a) => (
          <TBox key={i} size={[0.14, base, 0.14]} mat="timber" position={[-W / 2 + 0.1 + ((W + 1.0) * i) / (a.length - 1), base / 2, D / 2 + 1.1]} />
        ))}
        {Array.from({ length: Math.round(D / 1.8) + 1 }).map((_, i, a) => (
          <TBox key={`r${i}`} size={[0.14, base, 0.14]} mat="timber" position={[W / 2 + 1.1, base / 2, -D / 2 + 0.1 + ((D - 0.2) * i) / (a.length - 1)]} />
        ))}
        <TBox size={[1.1, base * 0.55, 0.7]} mat="cutStone" position={[doorT, base * 0.275, D / 2 + mg + 0.4]} />
      </group>
    );
  }
  return (
    <group>
      <TBox size={[W + 2 * mg, base, D + 2 * mg]} mat="cutStone" position={[0, base / 2, 0]} />
      {Array.from({ length: steps }).map((_, i) => {
        const h = base - (i + 1) * sh;
        return h > 0.02 ? <TBox key={i} size={[2.2, h, 0.36]} mat="cutStone" position={[doorT, h / 2, D / 2 + mg + 0.18 + i * 0.36]} /> : null;
      })}
    </group>
  );
}

function scaledCylinderUv(g: THREE.BufferGeometry, circ: number, h: number, tile: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * circ) / tile, (uv.getY(i) * h) / tile);
  return g;
}

/** Round corner turret, front gable and wraparound porch for the Victorian style. */
export function VictorianShell({ p, doorT, Glass }: { p: HouseParams; doorT: number; Glass: (props: { w: number; h: number }) => React.ReactNode }) {
  const { m, tile } = useMats();
  const { width: W, depth: D, floorHeight: fh, floors } = p;
  const H = floors * fh;
  const r = 1.7;
  const th = H + 1.0;
  const cx = W / 2 - 0.5, cz = D / 2 - 0.3;
  const tower = useMemo(() => scaledCylinderUv(new THREE.CylinderGeometry(r, r, th, 8, 1, false, Math.PI / 8), 2 * Math.PI * r, th, tile.wall), [th, tile.wall]);
  const cone = useMemo(() => scaledCylinderUv(new THREE.ConeGeometry(r + 0.35, 3.8, 8, 1, false, Math.PI / 8), 2 * Math.PI * (r + 0.35), 3.8, tile.roof), [tile.roof]);
  useEffect(() => () => [tower, cone].forEach((g) => g.dispose()), [tower, cone]);
  const apothem = r * Math.cos(Math.PI / 8);
  const porchEnd = cx - r - 0.2;
  const porchW = porchEnd + W / 2;
  const porchMid = (porchEnd - W / 2) / 2;
  const nPosts = Math.max(2, Math.round(porchW / 2.2) + 1);
  return (
    <group>
      <group position={[cx, 0, cz]}>
        <mesh geometry={tower} material={m.wall} position={[0, th / 2, 0]} castShadow receiveShadow />
        {Array.from({ length: floors + 1 }).map((_, f) => (
          <mesh key={f} position={[0, Math.min(th - 0.1, f * fh + (f === 0 ? 0.15 : 0)), 0]} material={m.trim} castShadow>
            <cylinderGeometry args={[r + 0.08, r + 0.08, 0.18, 8, 1, false, Math.PI / 8]} />
          </mesh>
        ))}
        <mesh geometry={cone} material={m.roof} position={[0, th + 1.9, 0]} castShadow />
        <mesh position={[0, th + 4.1, 0]} material={m.iron}>
          <cylinderGeometry args={[0.02, 0.06, 0.9, 6]} />
        </mesh>
        {Array.from({ length: floors }).flatMap((_, f) =>
          [0, Math.PI / 4, Math.PI / 2].map((a) => (
            <group key={`${f}${a}`} position={[Math.sin(a) * (apothem + 0.01), f * fh + fh * 0.52, Math.cos(a) * (apothem + 0.01)]} rotation={[0, a, 0]}>
              <Glass w={0.7} h={1.5} />
            </group>
          )),
        )}
      </group>
      <CrossGable p={p} x={-W / 2 + W * 0.25} w={W * 0.42} rh={p.roofHeight * 0.85} wallMat="wall" />
      {/* Porch */}
      <group>
        <TBox size={[porchW, 0.18, 2.5]} mat="deck" position={[porchMid, 0.09, D / 2 + 1.25]} />
        {Array.from({ length: nPosts }).map((_, i) => {
          const x = -W / 2 + 0.15 + ((porchW - 0.3) * i) / (nPosts - 1);
          return <Column key={i} r={0.1} h={fh - 0.2} mat="trim" position={[x, 0.18, D / 2 + 2.35]} />;
        })}
        <TBox size={[porchW + 0.2, 0.22, 2.7]} mat="trim" position={[porchMid, fh - 0.05, D / 2 + 1.3]} />
        {floors === 1 && <TBox size={[porchW + 0.4, 0.14, 3]} mat="roof" position={[porchMid, fh + 0.2, D / 2 + 1.35]} rotation={[0.2, 0, 0]} />}
        <TBox size={[porchW, 0.07, 0.08]} mat="trim" position={[porchMid, 1.05, D / 2 + 2.35]} />
        {Array.from({ length: Math.round(porchW / 0.22) }).map((_, i) => {
          const x = -W / 2 + 0.2 + i * 0.22;
          if (Math.abs(x - doorT) < 0.9) return null;
          return <TBox key={i} size={[0.05, 0.85, 0.05]} mat="trim" position={[x, 0.6, D / 2 + 2.35]} cast={false} />;
        })}
      </group>
    </group>
  );
}

/** Brick ground floor, half-timbering and a timbered front gable for the Tudor style. */
export function TudorShell({ p }: { p: HouseParams }) {
  const { width: W, depth: D, floorHeight: fh, floors } = p;
  const H = floors * fh;
  const y0 = floors > 1 ? fh : 1.0;
  const gx = W / 4;
  const gw = W * 0.4;
  const grh = p.roofHeight * 0.9;
  return (
    <group>
      <TBox size={[W + 0.04, y0, D + 0.04]} mat="brick" position={[0, y0 / 2, 0]} />
      {FACES.map((face) => {
        const { position, rotY } = faceTransform(p, face);
        const L = faceLength(p, face);
        const n = Math.max(2, Math.round(L / 0.95));
        const h = H - y0;
        const bay = L / n;
        const brace = Math.hypot(bay, h - 0.3);
        const ang = Math.atan2(h - 0.3, bay);
        return (
          <group key={face} position={position} rotation={[0, rotY, 0]}>
            <TBox size={[L + 0.04, 0.2, 0.07]} mat="timber" position={[0, y0 + 0.1, 0.035]} />
            <TBox size={[L + 0.04, 0.2, 0.07]} mat="timber" position={[0, H - 0.1, 0.035]} />
            {Array.from({ length: n + 1 }).map((_, i) => (
              <TBox key={i} size={[0.16, h, 0.06]} mat="timber" position={[-L / 2 + i * bay, y0 + h / 2, 0.03]} cast={false} />
            ))}
            {[0, n - 1].map((i, k) => (
              <TBox
                key={`b${i}`}
                size={[brace, 0.14, 0.05]}
                mat="timber"
                position={[-L / 2 + (i + 0.5) * bay, y0 + h / 2, 0.03]}
                rotation={[0, 0, k === 0 ? ang : -ang]}
                cast={false}
              />
            ))}
          </group>
        );
      })}
      <group position={[0, H, 0]}>
        <CrossGable p={p} x={gx} w={gw} rh={grh} wallMat="plaster" />
        <group position={[gx, 0, D / 2 + 0.03]}>
          <TBox size={[gw, 0.18, 0.06]} mat="timber" position={[0, 0.09, 0]} cast={false} />
          {Array.from({ length: Math.round(gw / 0.6) - 1 }).map((_, i, a) => {
            const x = -gw / 2 + (gw * (i + 1)) / (a.length + 1);
            const hh = grh * (1 - Math.abs(x) / (gw / 2)) - 0.1;
            return hh > 0.2 ? <TBox key={i} size={[0.14, hh, 0.06]} mat="timber" position={[x, hh / 2, 0]} cast={false} /> : null;
          })}
        </group>
      </group>
    </group>
  );
}

/** Arched opening wall, extruded along z, with its base at y = 0. */
function Arcade({ length, height, arches, depth, mat }: { length: number; height: number; arches: number; depth: number; mat: MaterialName }) {
  const { m, tile } = useMats();
  const geo = useMemo(() => {
    const pier = 0.45;
    const aw = (length - pier * (arches + 1)) / arches;
    const spring = height - aw / 2 - 0.35;
    const s = new THREE.Shape();
    s.moveTo(-length / 2, 0);
    s.lineTo(-length / 2 + pier, 0);
    for (let i = 0; i < arches; i++) {
      const x0 = -length / 2 + pier + i * (aw + pier);
      const x1 = x0 + aw;
      s.lineTo(x0, 0);
      s.lineTo(x0, spring);
      s.absarc((x0 + x1) / 2, spring, aw / 2, Math.PI, 0, true);
      s.lineTo(x1, 0);
      s.lineTo(x1 + pier, 0);
    }
    s.lineTo(length / 2, 0);
    s.lineTo(length / 2, height);
    s.lineTo(-length / 2, height);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 16 });
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile[mat], uv.getY(i) / tile[mat]);
    g.translate(0, 0, -depth / 2);
    return g;
  }, [length, height, arches, depth, mat, tile]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={m[mat]} castShadow receiveShadow />;
}

function IronRail({ length, position, rotY = 0, h = 0.9 }: { length: number; position: Vec3; rotY?: number; h?: number }) {
  const n = Math.max(2, Math.round(length / 0.14));
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <TBox size={[length, 0.05, 0.05]} mat="iron" position={[0, h, 0]} />
      <TBox size={[length, 0.04, 0.04]} mat="iron" position={[0, 0.08, 0]} />
      {Array.from({ length: n + 1 }).map((_, i) => (
        <TBox key={i} size={[0.025, h, 0.025]} mat="iron" position={[-length / 2 + (length * i) / n, h / 2, 0]} cast={false} />
      ))}
    </group>
  );
}

/** Arched front loggia and wrought iron balconettes for the Mediterranean style. */
export function MediterraneanShell({ p, doorT, openings }: { p: HouseParams; doorT: number; openings: Opening[] }) {
  const { width: W, depth: D, floorHeight: fh, floors } = p;
  const arches = Math.max(2, Math.min(4, Math.floor((W - 1) / 2.3)));
  const len = Math.min(W - 0.4, arches * 2.3 + 0.45);
  const x = THREE.MathUtils.clamp(doorT, -W / 2 + len / 2, W / 2 - len / 2);
  const dep = 2.5;
  const lh = fh;
  const [ww, wh] = WINDOW_SIZE[p.style];
  return (
    <group>
      <group position={[x, 0, D / 2]}>
        <TBox size={[len, 0.12, dep]} mat="paving" position={[0, 0.06, dep / 2]} />
        <group position={[0, 0, dep - 0.2]}>
          <Arcade length={len} height={lh} arches={arches} depth={0.4} mat="wall" />
        </group>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * (len / 2 - 0.2), 0, dep / 2]} rotation={[0, Math.PI / 2, 0]}>
            <Arcade length={dep} height={lh} arches={1} depth={0.4} mat="wall" />
          </group>
        ))}
        {floors > 1 ? (
          <group>
            <TBox size={[len + 0.2, 0.25, dep + 0.1]} mat="wall" position={[0, lh + 0.12, dep / 2]} />
            <IronRail length={len} position={[0, lh + 0.25, dep - 0.05]} />
            {[-1, 1].map((s) => (
              <IronRail key={s} length={dep - 0.1} position={[s * (len / 2 - 0.05), lh + 0.25, dep / 2]} rotY={Math.PI / 2} />
            ))}
          </group>
        ) : (
          <TBox size={[len + 0.5, 0.16, dep + 0.5]} mat="roof" position={[0, lh + 0.35, dep / 2 + 0.1]} rotation={[0.2, 0, 0]} />
        )}
      </group>
      {FACES.map((face) => {
        const { position, rotY } = faceTransform(p, face);
        return (
          <group key={face} position={position} rotation={[0, rotY, 0]}>
            {openings
              .filter((o) => o.face === face && o.kind === "window" && o.floor >= 1 && !(face === "front" && o.floor === 1 && Math.abs(o.t - x) < len / 2))
              .map((o, i) => (
                <group key={i} position={[o.t, o.floor * fh + fh * 0.52 - wh / 2 - 0.05, 0]}>
                  <TBox size={[ww + 0.5, 0.1, 0.45]} mat="wall" position={[0, 0, 0.22]} />
                  <IronRail length={ww + 0.4} position={[0, 0.05, 0.42]} h={0.7} />
                </group>
              ))}
          </group>
        );
      })}
    </group>
  );
}

/** Japanese stone lantern (toro). */
export function StoneLantern({ position, s = 1 }: { position: Vec3; s?: number }) {
  const { m } = useMats();
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 0.12, 0]} material={m.cutStone} castShadow>
        <cylinderGeometry args={[0.32, 0.38, 0.24, 6]} />
      </mesh>
      <mesh position={[0, 0.6, 0]} material={m.cutStone} castShadow>
        <cylinderGeometry args={[0.1, 0.12, 0.75, 8]} />
      </mesh>
      <mesh position={[0, 1.0, 0]} material={m.cutStone} castShadow>
        <cylinderGeometry args={[0.32, 0.22, 0.12, 6]} />
      </mesh>
      <mesh position={[0, 1.2, 0]} material={m.warmLight}>
        <boxGeometry args={[0.3, 0.28, 0.3]} />
      </mesh>
      <mesh position={[0, 1.45, 0]} material={m.cutStone} castShadow>
        <coneGeometry args={[0.5, 0.3, 6]} />
      </mesh>
      <mesh position={[0, 1.66, 0]} material={m.cutStone}>
        <sphereGeometry args={[0.08, 10, 8]} />
      </mesh>
    </group>
  );
}

/** Korean onggi jars on a stone stand (jangdokdae). */
export function OnggiJars({ position }: { position: Vec3 }) {
  const geo = useMemo(() => {
    const pts = [
      [0.01, 0],
      [0.22, 0.02],
      [0.34, 0.25],
      [0.36, 0.42],
      [0.26, 0.62],
      [0.2, 0.66],
      [0.2, 0.7],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 24);
  }, []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#4a2e1e", roughness: 0.35, clearcoat: 0.5 }), []);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  const jars: [number, number, number][] = [
    [-0.9, 0, 1.2],
    [0, 0, 1.35],
    [0.9, 0, 1.15],
    [-0.45, 0.6, 0.85],
    [0.45, -0.5, 0.9],
    [-0.5, -0.55, 0.7],
    [0.55, 0.55, 0.75],
  ];
  return (
    <group position={position}>
      <TBox size={[2.8, 0.3, 2.2]} mat="cutStone" position={[0, 0.15, 0]} />
      {jars.map(([x, z, s], i) => (
        <group key={i} position={[x, 0.3, z]} scale={s}>
          <mesh geometry={geo} material={mat} castShadow receiveShadow />
          <mesh position={[0, 0.72, 0]} material={mat}>
            <cylinderGeometry args={[0.22, 0.22, 0.05, 20]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Raked gravel bed with rocks (karesansui). */
export function GravelGarden({ position, w, d }: { position: Vec3; w: number; d: number }) {
  const { m } = useMats();
  const mat = useMemo(() => {
    const c = (m.paving as THREE.MeshStandardMaterial).clone();
    c.color = new THREE.Color("#e9e6df");
    return c;
  }, [m]);
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <group position={position}>
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat} receiveShadow>
        <planeGeometry args={[w, d]} />
      </mesh>
      {[
        [-w * 0.25, -d * 0.1, 0.55],
        [w * 0.2, d * 0.2, 0.4],
        [w * 0.3, -d * 0.25, 0.3],
      ].map(([x, z, s], i) => (
        <mesh key={i} position={[x, s * 0.35, z]} scale={[s, s * 0.7, s * 0.85]} material={m.cutStone} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 0]} />
        </mesh>
      ))}
    </group>
  );
}

/** White picket fence along the front of the lot, with a gap for the path. */
export function PicketFence({ z, from, to, gapX }: { z: number; from: number; to: number; gapX: number }) {
  const items: number[] = [];
  for (let x = from; x <= to; x += 0.32) if (Math.abs(x - gapX) > 1.1) items.push(x);
  return (
    <group>
      {items.map((x) => (
        <TBox key={x} size={[0.09, 1.0, 0.03]} mat="trim" position={[x, 0.5, z]} cast={false} />
      ))}
      {[0.3, 0.8].map((y) =>
        [
          [from, gapX - 1.1],
          [gapX + 1.1, to],
        ].map(([a, b]) => <TBox key={`${y}${a}`} size={[b - a, 0.07, 0.04]} mat="trim" position={[(a + b) / 2, y, z - 0.03]} cast={false} />),
      )}
    </group>
  );
}

/** Terracotta pot with a small plant spot (plant is added by the caller). */
export function Pot({ position }: { position: Vec3 }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b35a32", roughness: 0.85 }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh position={[position[0], position[1] + 0.3, position[2]]} material={mat} castShadow receiveShadow>
      <cylinderGeometry args={[0.38, 0.26, 0.6, 18]} />
    </mesh>
  );
}
