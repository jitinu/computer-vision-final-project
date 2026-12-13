"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { HouseParams } from "@/lib/house-params";
import type { DreamExtra } from "@/lib/dream";
import { TBox, useMats } from "./materials";
import { Tube } from "./roofs";

type Vec3 = [number, number, number];

function useStd(params: THREE.MeshStandardMaterialParameters) {
  const key = JSON.stringify(params);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mat = useMemo(() => new THREE.MeshStandardMaterial(params), [key]);
  useEffect(() => () => mat.dispose(), [mat]);
  return mat;
}

function SwingSet({ position }: { position: Vec3 }) {
  const a = 0.32;
  return (
    <group position={position}>
      {[-1.4, 1.4].map((x) =>
        [-1, 1].map((s) => (
          <TBox key={`${x}${s}`} size={[0.1, 2.5, 0.1]} mat="wood" position={[x, 1.2, s * 0.4]} rotation={[s * a, 0, 0]} />
        )),
      )}
      <TBox size={[3, 0.12, 0.12]} mat="wood" position={[0, 2.38, 0]} />
      {[-0.6, 0.6].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {[-0.2, 0.2].map((dx) => (
            <TBox key={dx} size={[0.02, 1.8, 0.02]} mat="metal" position={[dx, 1.45, 0]} cast={false} />
          ))}
          <TBox size={[0.5, 0.05, 0.22]} mat="cushion" position={[0, 0.55, 0]} />
        </group>
      ))}
    </group>
  );
}

function DogHouse({ position }: { position: Vec3 }) {
  const bowl = useStd({ color: "#c0392b", roughness: 0.4 });
  return (
    <group position={position} rotation={[0, -0.5, 0]}>
      <TBox size={[1.1, 0.85, 1.3]} mat="wood" position={[0, 0.425, 0]} />
      {[-1, 1].map((s) => (
        <TBox key={s} size={[0.08, 0.85, 1.45]} mat="roof" position={[s * 0.32, 1.05, 0]} rotation={[0, 0, -s * 0.75]} />
      ))}
      <TBox size={[0.45, 0.55, 0.02]} mat="metal" position={[0, 0.3, 0.66]} cast={false} />
      <mesh position={[0.7, 0.06, 0.7]} material={bowl}>
        <cylinderGeometry args={[0.16, 0.12, 0.12, 16]} />
      </mesh>
    </group>
  );
}

/** Wooden board fence around the back yard. */
export function YardFence({ p }: { p: HouseParams }) {
  const x0 = -p.width / 2 - 1.5;
  const x1 = p.width / 2 + (p.pool ? 10 : 1.5);
  const z0 = -p.depth / 2;
  const z1 = -p.depth / 2 - 8.8;
  const h = 1.5;
  const runs: { from: [number, number]; to: [number, number] }[] = [
    { from: [x0, z1], to: [x1, z1] },
    { from: [x0, z0], to: [x0, z1] },
    { from: [x1, z0], to: [x1, z1] },
    { from: [x0, z0], to: [-p.width / 2, z0] },
    { from: [p.width / 2, z0], to: [x1, z0] },
  ];
  return (
    <group>
      {runs.map(({ from, to }, i) => {
        const dx = to[0] - from[0], dz = to[1] - from[1];
        const L = Math.hypot(dx, dz);
        if (L < 0.2) return null;
        const rot = -Math.atan2(dz, dx);
        return (
          <group key={i} position={[(from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2]} rotation={[0, rot, 0]}>
            <TBox size={[L, h - 0.1, 0.05]} mat="cedar" position={[0, h / 2 + 0.05, 0]} />
            {Array.from({ length: Math.max(2, Math.round(L / 2.2) + 1) }).map((_, k, arr) => (
              <TBox key={k} size={[0.12, h + 0.1, 0.12]} mat="wood" position={[-L / 2 + (L * k) / (arr.length - 1), (h + 0.1) / 2, 0]} />
            ))}
          </group>
        );
      })}
    </group>
  );
}

function SolarArray({ position }: { position: Vec3 }) {
  const panel = useStd({ color: "#1c2a48", metalness: 0.6, roughness: 0.2 });
  return (
    <group position={position}>
      <group position={[0, 1.0, 0]} rotation={[-0.45, 0, 0]}>
        {Array.from({ length: 4 }).flatMap((_, i) =>
          [0, 1].map((j) => (
            <mesh key={`${i}${j}`} position={[-1.65 + i * 1.1, 0, -0.55 + j * 1.1]} material={panel} castShadow>
              <boxGeometry args={[1.05, 0.05, 1.05]} />
            </mesh>
          )),
        )}
        <TBox size={[4.5, 0.04, 2.3]} mat="metal" position={[0, -0.05, 0]} />
      </group>
      {[-1.8, 1.8].map((x) => (
        <group key={x}>
          <TBox size={[0.08, 0.7, 0.08]} mat="metal" position={[x, 0.35, 0.6]} />
          <TBox size={[0.08, 1.5, 0.08]} mat="metal" position={[x, 0.75, -0.6]} />
        </group>
      ))}
    </group>
  );
}

function RainBarrel({ position }: { position: Vec3 }) {
  const { m } = useMats();
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} material={m.wood} castShadow>
        <cylinderGeometry args={[0.38, 0.34, 1, 16]} />
      </mesh>
      {[0.2, 0.8].map((y) => (
        <mesh key={y} position={[0, y, 0]} material={m.metal}>
          <torusGeometry args={[0.37, 0.02, 6, 20]} />
        </mesh>
      ))}
    </group>
  );
}

function KoiPond({ position }: { position: Vec3 }) {
  const { m } = useMats();
  const koi = useStd({ color: "#ff7a1a", roughness: 0.4 });
  const pad = useStd({ color: "#3f7a32", roughness: 0.8 });
  const stones = useMemo(() => Array.from({ length: 18 }, (_, i) => (i / 18) * Math.PI * 2), []);
  return (
    <group position={position}>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.4, 1, 1]} material={m.water}>
        <circleGeometry args={[1.25, 32]} />
      </mesh>
      {stones.map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 1.75 * 1.0, 0.1, Math.sin(a) * 1.3]} scale={[1, 0.6, 1]} material={m.stone} castShadow>
          <sphereGeometry args={[0.24 + (i % 3) * 0.05, 10, 8]} />
        </mesh>
      ))}
      {[[-0.5, 0.3], [0.6, -0.3], [0.1, 0.6]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.05, z]} rotation={[-Math.PI / 2, 0, i]} material={pad}>
          <circleGeometry args={[0.18, 12, 0.3, Math.PI * 1.8]} />
        </mesh>
      ))}
      {[[0.3, 0.1, 0.4], [-0.4, -0.35, 2]].map(([x, z, r], i) => (
        <mesh key={i} position={[x, 0.02, z]} rotation={[0, r, 0]} scale={[1, 0.4, 0.4]} material={koi}>
          <sphereGeometry args={[0.16, 10, 8]} />
        </mesh>
      ))}
    </group>
  );
}

function Fountain({ position }: { position: Vec3 }) {
  const { m } = useMats();
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]} material={m.cutStone} castShadow receiveShadow>
        <cylinderGeometry args={[1.1, 1.2, 0.5, 28]} />
      </mesh>
      <mesh position={[0, 0.48, 0]} material={m.water}>
        <cylinderGeometry args={[0.98, 0.98, 0.04, 28]} />
      </mesh>
      <mesh position={[0, 0.9, 0]} material={m.cutStone} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 0.9, 12]} />
      </mesh>
      <mesh position={[0, 1.35, 0]} material={m.cutStone} castShadow>
        <cylinderGeometry args={[0.5, 0.25, 0.18, 20]} />
      </mesh>
      <mesh position={[0, 1.45, 0]} material={m.water}>
        <cylinderGeometry args={[0.42, 0.42, 0.03, 20]} />
      </mesh>
    </group>
  );
}

function Hammock({ position }: { position: Vec3 }) {
  const pts = useMemo(
    () => Array.from({ length: 9 }, (_, i) => new THREE.Vector3(-1.4 + (2.8 * i) / 8, 1.25 - 0.55 * Math.sin((Math.PI * i) / 8), 0)),
    [],
  );
  return (
    <group position={position}>
      {[-1.7, 1.7].map((x) => (
        <TBox key={x} size={[0.14, 1.9, 0.14]} mat="wood" position={[x, 0.95, 0]} />
      ))}
      <Tube points={[new THREE.Vector3(-1.7, 1.6, 0), ...pts, new THREE.Vector3(1.7, 1.6, 0)]} radius={0.03} mat="metal" />
      <group scale={[1, 0.35, 1]} position={[0, 0.45, 0]}>
        <Tube points={pts} radius={0.38} mat="cushion" />
      </group>
    </group>
  );
}

function VegetableBeds({ position }: { position: Vec3 }) {
  const leaf = useStd({ color: "#4d8a35", roughness: 0.9 });
  const tomato = useStd({ color: "#d1352b", roughness: 0.5 });
  return (
    <group position={position}>
      {[-0.9, 0.9].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <TBox size={[1.2, 0.4, 2.6]} mat="wood" position={[0, 0.2, 0]} />
          <TBox size={[1.05, 0.05, 2.45]} mat="soil" position={[0, 0.4, 0]} cast={false} />
          {Array.from({ length: 6 }).flatMap((_, i) =>
            [-0.25, 0.25].map((dx) => (
              <group key={`${i}${dx}`} position={[dx, 0.5, -1 + i * 0.4]}>
                <mesh material={leaf} castShadow>
                  <sphereGeometry args={[0.15, 8, 6]} />
                </mesh>
                {x > 0 && i % 2 === 0 && (
                  <mesh position={[0.08, 0.05, 0.08]} material={tomato}>
                    <sphereGeometry args={[0.05, 8, 6]} />
                  </mesh>
                )}
              </group>
            )),
          )}
        </group>
      ))}
    </group>
  );
}

function Bench({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <TBox size={[1.8, 0.07, 0.5]} mat="wood" position={[0, 0.45, 0]} />
      <TBox size={[1.8, 0.4, 0.06]} mat="wood" position={[0, 0.72, -0.24]} rotation={[-0.15, 0, 0]} />
      {[-0.8, 0.8].map((x) => (
        <TBox key={x} size={[0.08, 0.45, 0.45]} mat="metal" position={[x, 0.22, 0]} />
      ))}
    </group>
  );
}

/** Bulbs strung between four poles over the back patio. */
function StringLights({ p }: { p: HouseParams }) {
  const { m } = useMats();
  const z = -p.depth / 2 - 2.4;
  const corners: [number, number][] = [
    [-3.2, z - 2.1],
    [3.2, z - 2.1],
    [3.2, z + 1.6],
    [-3.2, z + 1.6],
  ];
  const bulbs = useMemo(() => {
    const out: Vec3[] = [];
    for (let k = 0; k < 4; k++) {
      const [ax, az] = corners[k];
      const [bx, bz] = corners[(k + 1) % 4];
      for (let i = 1; i < 10; i++) {
        const t = i / 10;
        out.push([ax + (bx - ax) * t, 2.7 - 0.45 * Math.sin(Math.PI * t), az + (bz - az) * t]);
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [z]);
  return (
    <group>
      {corners.map(([x, cz], i) => (
        <TBox key={i} size={[0.08, 2.8, 0.08]} mat="metal" position={[x, 1.4, cz]} />
      ))}
      {bulbs.map((b, i) => (
        <mesh key={i} position={b} material={m.led}>
          <sphereGeometry args={[0.05, 8, 6]} />
        </mesh>
      ))}
    </group>
  );
}

/** Step-free ramp with handrails beside the entrance, for houses on a raised base (world coordinates). */
function Ramp({ p, doorT, edge }: { p: HouseParams; doorT: number; edge: number }) {
  const hgt = p.base;
  const z = p.depth / 2 + edge + 0.7;
  if (hgt < 0.1) {
    return (
      <group position={[doorT, 0, p.depth / 2 + edge]}>
        {[-1, 1].map((s) => (
          <group key={s}>
            <TBox size={[0.05, 0.05, 2.6]} mat="metal" position={[s * 0.85, 0.9, 1.5]} />
            {[0.3, 2.7].map((dz) => (
              <TBox key={dz} size={[0.05, 0.9, 0.05]} mat="metal" position={[s * 0.85, 0.45, dz]} />
            ))}
          </group>
        ))}
      </group>
    );
  }
  const L = Math.min(10, Math.max(2.5, hgt * 6));
  const a = Math.atan2(hgt, L);
  const len = Math.hypot(hgt, L);
  const x0 = doorT + 1.4;
  return (
    <group>
      <TBox size={[1.3, hgt, 1.4]} mat="concrete" position={[x0 + 0.65, hgt / 2, z]} />
      <group position={[x0 + 1.3 + L / 2, hgt / 2, z]} rotation={[0, 0, -a]}>
        <TBox size={[len, 0.14, 1.3]} mat="concrete" />
        {[-1, 1].map((s) => (
          <TBox key={s} size={[len, 0.05, 0.05]} mat="metal" position={[0, 0.95, s * 0.62]} />
        ))}
        {Array.from({ length: Math.max(2, Math.round(len / 1.5) + 1) }).flatMap((_, i, arr) =>
          [-1, 1].map((s) => (
            <TBox key={`${i}${s}`} size={[0.05, 0.95, 0.05]} mat="metal" position={[-len / 2 + (len * i) / (arr.length - 1), 0.48, s * 0.62]} />
          )),
        )}
      </group>
    </group>
  );
}

const SLOTTED: DreamExtra[] = ["swing", "pets", "pond", "vegetables", "hammock", "fountain", "bench", "solar"];

/** Places the yard extras the questions asked for into free spots around the house. */
export function Extras({ p, doorT, frontOffset, entryEdge }: { p: HouseParams; doorT: number; frontOffset: number; entryEdge: number }) {
  const W = p.width, D = p.depth;
  const has = (e: DreamExtra) => p.extras.includes(e);
  const slots: Vec3[] = [
    [-W / 2 - 4.5, 0, -D / 2 - 3.5],
    [p.garage ? -W / 2 - 8 : -W / 2 - 3.4, 0, D / 2 + frontOffset + 3],
    [W / 2 + 3.5, 0, -D / 2 - 6.5],
    [p.firepit ? W / 2 + 10.5 : W / 2 + 3.4, 0, D / 2 + frontOffset + 2.6],
    [W / 2 - 2, 0, -D / 2 - 7],
    [-W / 2 - 9, 0, -D / 2 - 1],
    [W / 2 + 11, 0, -D / 2 - 4],
  ];
  const placed = SLOTTED.filter(has).slice(0, slots.length);
  return (
    <group>
      {placed.map((e, i) => {
        const pos = slots[i];
        switch (e) {
          case "swing":
            return <SwingSet key={e} position={pos} />;
          case "pets":
            return <DogHouse key={e} position={pos} />;
          case "pond":
            return <KoiPond key={e} position={pos} />;
          case "vegetables":
            return <VegetableBeds key={e} position={pos} />;
          case "hammock":
            return <Hammock key={e} position={pos} />;
          case "fountain":
            return <Fountain key={e} position={pos} />;
          case "bench":
            return <Bench key={e} position={pos} />;
          case "solar":
            return <SolarArray key={e} position={pos} />;
          default:
            return null;
        }
      })}
      {has("solar") && <RainBarrel position={[W / 2 + 0.6, 0, -D / 2 - 0.6]} />}
      {has("fence") && <YardFence p={p} />}
      {has("string-lights") && p.patio && <StringLights p={p} />}
      {has("ramp") && <Ramp p={p} doorT={doorT} edge={entryEdge} />}
    </group>
  );
}
