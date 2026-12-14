"use client";

import { RoundedBox } from "@react-three/drei";
import type { ReactNode } from "react";
import { useMemo } from "react";
import * as THREE from "three";
import { seeded } from "@/lib/textures";
import type { Item } from "./plan";

export interface IMats {
  floor: THREE.Material;
  wall: THREE.Material;
  ceiling: THREE.Material;
  trim: THREE.Material;
  wood: THREE.Material;
  darkWood: THREE.Material;
  fabric: THREE.Material;
  accent: THREE.Material;
  linen: THREE.Material;
  metal: THREE.Material;
  brass: THREE.Material;
  steel: THREE.Material;
  marble: THREE.Material;
  cabinet: THREE.Material;
  glass: THREE.Material;
  bulb: THREE.Material;
  shade: THREE.Material;
  screen: THREE.Material;
  leaf: THREE.Material;
  pot: THREE.Material;
  soil: THREE.Material;
  rug: THREE.Material;
  mirror: THREE.Material;
  stone: THREE.Material;
  flame: THREE.Material;
  black: THREE.Material;
  books: THREE.Material[];
}

type V3 = [number, number, number];

export function B({ s, p, m, r, cast = true }: { s: V3; p: V3; m: THREE.Material; r?: V3; cast?: boolean }) {
  return (
    <mesh position={p} rotation={r} material={m} castShadow={cast} receiveShadow>
      <boxGeometry args={s} />
    </mesh>
  );
}

function R({ s, p, m, r, radius = 0.05 }: { s: V3; p: V3; m: THREE.Material; r?: V3; radius?: number }) {
  return (
    <RoundedBox args={s} radius={Math.min(radius, Math.min(...s) / 2 - 0.001)} smoothness={3} position={p} rotation={r} material={m} castShadow receiveShadow />
  );
}

function Cyl({ a, p, m, r, cast = true }: { a: [number, number, number, number?]; p: V3; m: THREE.Material; r?: V3; cast?: boolean }) {
  return (
    <mesh position={p} rotation={r} material={m} castShadow={cast} receiveShadow>
      <cylinderGeometry args={[a[0], a[1], a[2], a[3] ?? 20]} />
    </mesh>
  );
}

function Legs({ w, d, h, inset = 0.06, m, t = 0.04 }: { w: number; d: number; h: number; inset?: number; m: THREE.Material; t?: number }) {
  return (
    <>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => <B key={`${sx}${sz}`} s={[t, h, t]} p={[sx * (w / 2 - inset), h / 2, sz * (d / 2 - inset)]} m={m} />),
      )}
    </>
  );
}

function Sofa({ w, d, M, seats }: { w: number; d: number; M: IMats; seats?: number }) {
  const n = seats ?? (w > 2.1 ? 3 : 2);
  const arm = 0.16;
  const cw = (w - 2 * arm) / n;
  return (
    <group>
      <Legs w={w - 0.1} d={d - 0.1} h={0.1} m={M.darkWood} />
      <R s={[w, 0.24, d]} p={[0, 0.22, 0]} m={M.fabric} radius={0.04} />
      {Array.from({ length: n }).map((_, i) => (
        <R key={i} s={[cw - 0.02, 0.15, d - 0.26]} p={[-w / 2 + arm + cw * (i + 0.5), 0.41, 0.1]} m={M.fabric} radius={0.06} />
      ))}
      <R s={[w, 0.5, 0.2]} p={[0, 0.55, -d / 2 + 0.1]} m={M.fabric} radius={0.06} />
      {Array.from({ length: n }).map((_, i) => (
        <R key={`b${i}`} s={[cw - 0.03, 0.42, 0.16]} p={[-w / 2 + arm + cw * (i + 0.5), 0.66, -d / 2 + 0.27]} r={[-0.14, 0, 0]} m={M.fabric} radius={0.07} />
      ))}
      {[-1, 1].map((s) => (
        <R key={s} s={[arm, 0.56, d]} p={[s * (w / 2 - arm / 2), 0.38, 0]} m={M.fabric} radius={0.06} />
      ))}
      {[-1, 1].map((s) => (
        <R key={`p${s}`} s={[0.42, 0.38, 0.13]} p={[s * (w / 2 - arm - 0.3), 0.66, -d / 2 + 0.4]} r={[-0.25, s * 0.25, s * 0.08]} m={M.accent} radius={0.06} />
      ))}
    </group>
  );
}

function Armchair({ M }: { M: IMats }) {
  return <Sofa w={0.85} d={0.85} M={M} seats={1} />;
}

function CoffeeTable({ w, d, M }: { w: number; d: number; M: IMats }) {
  return (
    <group>
      <R s={[w, 0.05, d]} p={[0, 0.4, 0]} m={M.marble} radius={0.02} />
      <B s={[w - 0.12, 0.03, d - 0.12]} p={[0, 0.12, 0]} m={M.darkWood} />
      <Legs w={w} d={d} h={0.38} m={M.metal} t={0.03} />
      <B s={[0.28, 0.04, 0.2]} p={[-0.2, 0.445, 0.02]} m={M.books[0]} r={[0, 0.2, 0]} />
      <B s={[0.26, 0.03, 0.19]} p={[-0.2, 0.48, 0.02]} m={M.books[3]} r={[0, 0.35, 0]} />
      <Cyl a={[0.06, 0.05, 0.2]} p={[0.25, 0.52, -0.05]} m={M.pot} />
    </group>
  );
}

function Rug({ w, d, M }: { w: number; d: number; M: IMats }) {
  return (
    <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M.rug} receiveShadow>
      <planeGeometry args={[w, d]} />
    </mesh>
  );
}

function TvUnit({ w, d, M }: { w: number; d: number; M: IMats }) {
  return (
    <group>
      <B s={[w, 0.42, d]} p={[0, 0.29, 0]} m={M.wood} />
      <B s={[w - 0.1, 0.08, d - 0.05]} p={[0, 0.04, 0]} m={M.black} />
      {[-1, 0, 1].map((i) => (
        <B key={i} s={[0.005, 0.38, 0.01]} p={[(i * w) / 3 + (i === 0 ? 0 : 0), 0.29, d / 2 + 0.002]} m={M.darkWood} cast={false} />
      ))}
      <B s={[1.5, 0.86, 0.05]} p={[0, 1.4, -d / 2 + 0.04]} m={M.screen} />
      <B s={[0.9, 0.07, 0.1]} p={[0, 0.55, 0]} m={M.black} />
      <Cyl a={[0.07, 0.09, 0.32]} p={[w / 2 - 0.25, 0.66, 0]} m={M.pot} />
    </group>
  );
}

function Fireplace({ w, d, h, M }: { w: number; d: number; h: number; M: IMats }) {
  return (
    <group>
      <B s={[w, h, d]} p={[0, h / 2, -0.02]} m={M.stone} />
      <B s={[1.0, 0.62, 0.06]} p={[0, 0.5, d / 2 - 0.01]} m={M.black} cast={false} />
      <mesh position={[0, 0.42, d / 2 + 0.025]} material={M.flame}>
        <planeGeometry args={[0.7, 0.32]} />
      </mesh>
      <pointLight position={[0, 0.5, d / 2 + 0.4]} color="#ff8a3d" intensity={2.2} distance={4} decay={2} />
      <B s={[w + 0.16, 0.08, 0.32]} p={[0, 1.15, d / 2 - 0.1]} m={M.darkWood} />
      <B s={[1.2, 0.08, d + 0.4]} p={[0, 0.04, 0.2]} m={M.marble} />
      <B s={[1.3, 0.75, 0.04]} p={[0, 1.75, d / 2 + 0.02]} m={M.screen} />
    </group>
  );
}

function FloorLamp({ M }: { M: IMats }) {
  return (
    <group>
      <Cyl a={[0.16, 0.16, 0.03]} p={[0, 0.015, 0]} m={M.metal} />
      <Cyl a={[0.012, 0.012, 1.5]} p={[0, 0.77, 0]} m={M.brass} />
      <Cyl a={[0.16, 0.22, 0.3, 24]} p={[0, 1.55, 0]} m={M.shade} cast={false} />
      <pointLight position={[0, 1.45, 0]} color="#ffcf91" intensity={1.6} distance={4} decay={2} />
    </group>
  );
}

function Plant({ M, s = 1, seed = 3 }: { M: IMats; s?: number; seed?: number }) {
  const leaves = useMemo(() => {
    const rand = seeded(seed);
    return Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2 * 3 + rand();
      const h = 0.55 + rand() * 0.75;
      const r = 0.1 + rand() * 0.22;
      return { a, h, r, tilt: 0.5 + rand() * 0.6, sz: 0.7 + rand() * 0.5 };
    });
  }, [seed]);
  return (
    <group scale={s}>
      <Cyl a={[0.2, 0.15, 0.42, 24]} p={[0, 0.21, 0]} m={M.pot} />
      <Cyl a={[0.185, 0.185, 0.02]} p={[0, 0.41, 0]} m={M.soil} cast={false} />
      {leaves.map((l, i) => (
        <group key={i} position={[0, 0.4, 0]} rotation={[0, l.a, 0]}>
          <Cyl a={[0.006, 0.008, l.h]} p={[l.r / 2, l.h / 2, 0]} r={[0, 0, -l.r / l.h]} m={M.leaf} />
          <mesh position={[l.r, l.h, 0]} rotation={[0, 0, -l.tilt]} scale={[0.17 * l.sz, 0.012, 0.09 * l.sz]} material={M.leaf} castShadow>
            <sphereGeometry args={[1, 12, 8]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Chair({ M, rot = 0, p }: { M: IMats; rot?: number; p: V3 }) {
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <Legs w={0.44} d={0.44} h={0.45} m={M.darkWood} inset={0.03} t={0.035} />
      <R s={[0.46, 0.06, 0.46]} p={[0, 0.47, 0]} m={M.linen} radius={0.025} />
      <R s={[0.44, 0.42, 0.04]} p={[0, 0.74, -0.21]} m={M.darkWood} r={[-0.08, 0, 0]} radius={0.015} />
    </group>
  );
}

function DiningTable({ w, d, M, seats = 4 }: { w: number; d: number; M: IMats; seats?: number }) {
  const side = Math.max(1, Math.floor((seats - (seats >= 6 ? 2 : 0)) / 2));
  return (
    <group>
      <R s={[w, 0.05, d]} p={[0, 0.74, 0]} m={M.wood} radius={0.015} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (w / 2 - 0.25), 0, 0]}>
          <B s={[0.07, 0.7, d - 0.3]} p={[0, 0.37, 0]} m={M.metal} />
        </group>
      ))}
      {Array.from({ length: side }).flatMap((_, i) => {
        const x = -w / 2 + (w * (i + 0.5)) / side;
        return [
          <Chair key={`a${i}`} M={M} p={[x, 0, d / 2 + 0.28]} rot={Math.PI} />,
          <Chair key={`b${i}`} M={M} p={[x, 0, -d / 2 - 0.28]} rot={0} />,
        ];
      })}
      {seats >= 6 && [-1, 1].map((s) => <Chair key={`e${s}`} M={M} p={[s * (w / 2 + 0.3), 0, 0]} rot={s * -Math.PI / 2 + (s > 0 ? Math.PI : 0)} />)}
      <Cyl a={[0.08, 0.06, 0.24]} p={[0, 0.88, 0]} m={M.pot} />
      {[-0.03, 0.04, 0.0].map((dx, i) => (
        <mesh key={i} position={[dx, 1.05 + i * 0.03, (i - 1) * 0.03]} scale={[0.09, 0.12, 0.09]} material={M.leaf}>
          <sphereGeometry args={[1, 10, 8]} />
        </mesh>
      ))}
    </group>
  );
}

function Doors({ w, h, y, d, n, M }: { w: number; h: number; y: number; d: number; n: number; M: IMats }) {
  return (
    <>
      {Array.from({ length: n - 1 }).map((_, i) => (
        <B key={i} s={[0.006, h - 0.04, 0.01]} p={[-w / 2 + (w * (i + 1)) / n, y, d / 2 + 0.002]} m={M.black} cast={false} />
      ))}
      {Array.from({ length: n }).map((_, i) => (
        <B key={`h${i}`} s={[0.16, 0.015, 0.025]} p={[-w / 2 + (w * (i + 0.5)) / n, y + h / 2 - 0.08, d / 2 + 0.015]} m={M.brass} cast={false} />
      ))}
    </>
  );
}

function Counter({ w, d, M }: { w: number; d: number; M: IMats }) {
  const n = Math.max(2, Math.round(w / 0.6));
  return (
    <group>
      <B s={[w, 0.1, d - 0.08]} p={[0, 0.05, -0.04]} m={M.black} />
      <B s={[w, 0.76, d]} p={[0, 0.48, 0]} m={M.cabinet} />
      <Doors w={w} h={0.76} y={0.48} d={d} n={n} M={M} />
      <B s={[w + 0.02, 0.04, d + 0.03]} p={[0, 0.88, 0.015]} m={M.marble} />
      <B s={[0.6, 0.012, 0.42]} p={[w / 2 - 0.55, 0.905, 0.04]} m={M.screen} cast={false} />
      <B s={[0.55, 0.015, 0.38]} p={[-w / 4, 0.895, 0.05]} m={M.steel} cast={false} />
      <group position={[-w / 4, 0.9, -0.17]}>
        <Cyl a={[0.015, 0.015, 0.32]} p={[0, 0.16, 0]} m={M.steel} />
        <Cyl a={[0.012, 0.012, 0.2]} p={[0, 0.32, 0.09]} r={[Math.PI / 2, 0, 0]} m={M.steel} />
      </group>
      <B s={[w, 0.62, 0.015]} p={[0, 1.21, -d / 2 + 0.01]} m={M.marble} cast={false} />
    </group>
  );
}

function UpperCabinets({ w, d, M }: { w: number; d: number; M: IMats }) {
  const n = Math.max(2, Math.round(w / 0.6));
  return (
    <group position={[0, 1.55, 0]}>
      <B s={[w, 0.72, d]} p={[0, 0.36, 0]} m={M.cabinet} />
      <Doors w={w} h={0.72} y={0.36} d={d} n={n} M={M} />
      <mesh position={[0, -0.005, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={M.bulb}>
        <planeGeometry args={[w - 0.1, 0.03]} />
      </mesh>
      <B s={[0.7, 0.35, 0.45]} p={[w / 2 - 0.55, -0.12 + 0.2, 0.06]} m={M.steel} />
    </group>
  );
}

function Fridge({ w, d, M }: { w: number; d: number; M: IMats }) {
  return (
    <group>
      <B s={[w, 2.0, d]} p={[0, 1.0, 0]} m={M.steel} />
      <B s={[w, 0.006, 0.01]} p={[0, 1.25, d / 2 + 0.002]} m={M.black} cast={false} />
      {[0.7, 1.6].map((y) => (
        <B key={y} s={[0.025, 0.4, 0.04]} p={[w / 2 - 0.1, y, d / 2 + 0.03]} m={M.metal} />
      ))}
    </group>
  );
}

function Island({ w, d, M, seats = 2 }: { w: number; d: number; M: IMats; seats?: number }) {
  return (
    <group>
      <B s={[w - 0.1, 0.86, d - 0.3]} p={[0, 0.43, -0.15]} m={M.cabinet} />
      <B s={[w, 0.05, d]} p={[0, 0.885, 0]} m={M.marble} />
      {[-1, 1].map((s) => (
        <B key={s} s={[0.05, 0.86, d]} p={[s * (w / 2 - 0.025), 0.43, 0]} m={M.marble} />
      ))}
      {Array.from({ length: seats }).map((_, i) => (
        <group key={i} position={[-w / 2 + 0.3 + ((w - 0.6) * (i + 0.5)) / seats, 0, d / 2 + 0.32]}>
          <Cyl a={[0.2, 0.2, 0.02]} p={[0, 0.01, 0]} m={M.metal} />
          <Cyl a={[0.025, 0.025, 0.62]} p={[0, 0.32, 0]} m={M.metal} />
          <Cyl a={[0.19, 0.17, 0.07]} p={[0, 0.66, 0]} m={M.linen} />
          <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.metal}>
            <torusGeometry args={[0.16, 0.01, 6, 24]} />
          </mesh>
        </group>
      ))}
      <mesh position={[-0.25, 0.97, -0.1]} material={M.pot} castShadow>
        <sphereGeometry args={[0.12, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.28 + i * 0.05, 0.96, -0.12 + (i % 2) * 0.05]} material={i % 2 ? M.accent : M.leaf}>
          <sphereGeometry args={[0.04, 12, 8]} />
        </mesh>
      ))}
    </group>
  );
}

function Bed({ w, d, M }: { w: number; d: number; M: IMats }) {
  return (
    <group>
      <B s={[w + 0.08, 0.28, d]} p={[0, 0.16, 0]} m={M.wood} />
      <R s={[w - 0.04, 0.24, d - 0.1]} p={[0, 0.42, 0.02]} m={M.linen} radius={0.06} />
      <R s={[w + 0.02, 0.07, d * 0.62]} p={[0, 0.56, d * 0.18]} m={M.linen} radius={0.03} />
      <R s={[w + 0.04, 0.05, d * 0.25]} p={[0, 0.6, d * 0.33]} m={M.accent} radius={0.02} />
      {[-1, 1].map((s) => (
        <R key={s} s={[w / 2 - 0.12, 0.15, 0.36]} p={[s * (w / 4), 0.62, -d / 2 + 0.3]} r={[-0.3, 0, 0]} m={M.linen} radius={0.07} />
      ))}
      <R s={[w + 0.3, 1.15, 0.1]} p={[0, 0.58, -d / 2 - 0.02]} m={M.fabric} radius={0.04} />
    </group>
  );
}

function Nightstand({ w, d, M }: { w: number; d: number; M: IMats }) {
  return (
    <group>
      <B s={[w, 0.5, d]} p={[0, 0.27, 0]} m={M.wood} />
      <B s={[w - 0.04, 0.006, 0.01]} p={[0, 0.3, d / 2 + 0.002]} m={M.black} cast={false} />
      <Cyl a={[0.07, 0.09, 0.22]} p={[0, 0.63, 0]} m={M.pot} />
      <Cyl a={[0.12, 0.15, 0.2, 20]} p={[0, 0.82, 0]} m={M.shade} cast={false} />
    </group>
  );
}

function Wardrobe({ w, d, M }: { w: number; d: number; M: IMats }) {
  const n = Math.max(2, Math.round(w / 0.55));
  return (
    <group>
      <B s={[w, 2.2, d]} p={[0, 1.12, 0]} m={M.cabinet} />
      <Doors w={w} h={2.1} y={1.12} d={d} n={n} M={M} />
    </group>
  );
}

function Desk({ w, d, M }: { w: number; d: number; M: IMats }) {
  return (
    <group>
      <B s={[w, 0.04, d]} p={[0, 0.74, 0]} m={M.wood} />
      {[-1, 1].map((s) => (
        <B key={s} s={[0.04, 0.72, d - 0.08]} p={[s * (w / 2 - 0.05), 0.36, 0]} m={M.metal} />
      ))}
      <B s={[0.36, 0.015, 0.25]} p={[-0.15, 0.77, 0.05]} m={M.steel} />
      <B s={[0.36, 0.24, 0.01]} p={[-0.15, 0.88, -0.07]} r={[-0.25, 0, 0]} m={M.screen} />
      <Cyl a={[0.06, 0.08, 0.04]} p={[w / 2 - 0.25, 0.78, -0.1]} m={M.metal} />
      <B s={[0.015, 0.4, 0.015]} p={[w / 2 - 0.25, 0.98, -0.1]} r={[0, 0, 0.3]} m={M.metal} />
      <Chair M={M} p={[0, 0, d / 2 + 0.25]} rot={Math.PI} />
    </group>
  );
}

function Bookshelf({ w, d, M }: { w: number; d: number; M: IMats }) {
  const shelves = 5;
  const books = useMemo(() => {
    const rand = seeded(11);
    const out: { x: number; y: number; w: number; h: number; m: number; tilt: number }[] = [];
    for (let s = 0; s < shelves; s++) {
      let x = -w / 2 + 0.06;
      while (x < w / 2 - 0.12) {
        const bw = 0.025 + rand() * 0.03;
        const bh = 0.2 + rand() * 0.12;
        if (rand() < 0.12) {
          x += 0.12;
          continue;
        }
        out.push({ x: x + bw / 2, y: 0.08 + s * 0.38, w: bw, h: bh, m: Math.floor(rand() * 5), tilt: rand() < 0.06 ? 0.25 : 0 });
        x += bw + 0.004;
      }
    }
    return out;
  }, [w]);
  return (
    <group>
      <B s={[w, 0.04, d]} p={[0, 1.92, 0]} m={M.wood} />
      {[-1, 1].map((s) => (
        <B key={s} s={[0.03, 1.94, d]} p={[s * (w / 2 - 0.015), 0.97, 0]} m={M.wood} />
      ))}
      {Array.from({ length: shelves }).map((_, i) => (
        <B key={i} s={[w, 0.03, d]} p={[0, 0.06 + i * 0.38, 0]} m={M.wood} />
      ))}
      <B s={[w, 1.94, 0.01]} p={[0, 0.97, -d / 2 + 0.005]} m={M.darkWood} />
      {books.map((b, i) => (
        <B key={i} s={[b.w, b.h, d - 0.08]} p={[b.x, b.y + b.h / 2, 0.02]} r={[0, 0, b.tilt]} m={M.books[b.m]} cast={false} />
      ))}
    </group>
  );
}

function Console({ w, d, M }: { w: number; d: number; M: IMats }) {
  return (
    <group>
      <B s={[w, 0.04, d]} p={[0, 0.82, 0]} m={M.wood} />
      <Legs w={w} d={d} h={0.8} m={M.brass} t={0.025} inset={0.04} />
      <mesh position={[0, 1.6, -d / 2 + 0.01]} material={M.mirror}>
        <circleGeometry args={[0.42, 48]} />
      </mesh>
      <mesh position={[0, 1.6, -d / 2 + 0.005]} material={M.brass}>
        <circleGeometry args={[0.45, 48]} />
      </mesh>
      <mesh position={[0.25, 0.86, 0]} material={M.pot}>
        <sphereGeometry args={[0.1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
    </group>
  );
}

function LowTable({ w, d, M }: { w: number; d: number; M: IMats }) {
  return (
    <group>
      <B s={[w, 0.05, d]} p={[0, 0.34, 0]} m={M.darkWood} />
      <Legs w={w} d={d} h={0.32} m={M.darkWood} t={0.06} />
      <Cyl a={[0.04, 0.05, 0.08]} p={[0.2, 0.41, 0]} m={M.pot} />
      <Cyl a={[0.045, 0.04, 0.07]} p={[0.05, 0.4, 0.1]} m={M.pot} />
    </group>
  );
}

function FloorCushions({ w, d, M }: { w: number; d: number; M: IMats }) {
  const spots: [number, number][] = [
    [-w / 2 + 0.3, 0],
    [w / 2 - 0.3, 0],
    [0, -d / 2 + 0.3],
    [0, d / 2 - 0.3],
  ];
  return (
    <group>
      {spots.map(([x, z], i) => (
        <R key={i} s={[0.58, 0.09, 0.58]} p={[x, 0.07, z]} m={i % 2 ? M.accent : M.fabric} radius={0.04} />
      ))}
    </group>
  );
}

export function Furniture({ it, M, h }: { it: Item; M: IMats; h: number }) {
  let el: ReactNode = null;
  const { w, d } = it;
  switch (it.kind) {
    case "sofa":
      el = <Sofa w={w} d={d} M={M} />;
      break;
    case "armchair":
      el = <Armchair M={M} />;
      break;
    case "coffeeTable":
      el = <CoffeeTable w={w} d={d} M={M} />;
      break;
    case "rug":
      el = <Rug w={w} d={d} M={M} />;
      break;
    case "tvUnit":
      el = <TvUnit w={w} d={d} M={M} />;
      break;
    case "fireplace":
      el = <Fireplace w={w} d={d} h={h} M={M} />;
      break;
    case "floorLamp":
      el = <FloorLamp M={M} />;
      break;
    case "plant":
      el = <Plant M={M} seed={Math.round(it.x * 10 + it.z)} />;
      break;
    case "diningTable":
      el = <DiningTable w={w} d={d} M={M} seats={it.seats} />;
      break;
    case "counter":
      el = <Counter w={w} d={d} M={M} />;
      break;
    case "upperCabinets":
      el = <UpperCabinets w={w} d={d} M={M} />;
      break;
    case "fridge":
      el = <Fridge w={w} d={d} M={M} />;
      break;
    case "island":
      el = <Island w={w} d={d} M={M} seats={it.seats} />;
      break;
    case "bed":
      el = <Bed w={w} d={d} M={M} />;
      break;
    case "nightstand":
      el = <Nightstand w={w} d={d} M={M} />;
      break;
    case "wardrobe":
      el = <Wardrobe w={w} d={d} M={M} />;
      break;
    case "desk":
      el = <Desk w={w} d={d} M={M} />;
      break;
    case "bookshelf":
      el = <Bookshelf w={w} d={d} M={M} />;
      break;
    case "console":
      el = <Console w={w} d={d} M={M} />;
      break;
    case "lowTable":
      el = <LowTable w={w} d={d} M={M} />;
      break;
    case "floorCushions":
      el = <FloorCushions w={w} d={d} M={M} />;
      break;
  }
  return (
    <group position={[it.x, 0, it.z]} rotation={[0, it.rot, 0]}>
      {el}
    </group>
  );
}

export { Plant };
