"use client";

import { useMemo } from "react";
import type { HouseParams } from "@/lib/house-params";
import { seeded } from "@/lib/textures";
import { Bush, Conifer, Palm, RoundTree } from "./Nature";

export const GROUND: Record<HouseParams["setting"], string> = {
  beach: "#e3cf9f",
  forest: "#56743f",
  city: "#8d8f8c",
  suburb: "#7fae5a",
};

export const FOG: Record<HouseParams["setting"], string> = {
  beach: "#cfe6f5",
  forest: "#bccdb8",
  city: "#c9ced4",
  suburb: "#d4e5f2",
};

function ring(rand: () => number, n: number, rMin: number, rMax: number, accept: (x: number, z: number) => boolean = () => true) {
  const out: [number, number, number][] = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 20) {
    const a = rand() * Math.PI * 2;
    const r = rMin + rand() * (rMax - rMin);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (accept(x, z)) out.push([x, z, 0.8 + rand() * 0.5]);
  }
  return out;
}

function Road({ z, width = 6.5 }: { z: number; width?: number }) {
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[320, 0.04, width]} />
        <meshStandardMaterial color="#3b3d40" roughness={1} />
      </mesh>
      {Array.from({ length: 40 }).map((_, i) => (
        <mesh key={i} position={[-156 + i * 8, 0.045, 0]}>
          <boxGeometry args={[3, 0.01, 0.18]} />
          <meshStandardMaterial color="#e8e2c8" />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0.06, s * (width / 2 + 0.9)]} receiveShadow>
          <boxGeometry args={[320, 0.12, 1.8]} />
          <meshStandardMaterial color="#b9b7b1" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function NeighborHouse({ position, color, roof, rotY = 0 }: { position: [number, number, number]; color: string; roof: string; rotY?: number }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[8, 3.2, 7]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <mesh position={[0, 4.1, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 1]} castShadow>
        <boxGeometry args={[4, 4, 7.6]} />
        <meshStandardMaterial color={roof} roughness={0.9} />
      </mesh>
    </group>
  );
}

export function Surroundings({ p }: { p: HouseParams }) {
  const clearR = Math.max(p.width, p.depth) / 2 + 12;
  const data = useMemo(() => {
    const rand = seeded(p.setting.length * 1013 + 7);
    // Keep the default camera's line of sight (front-right quadrant) clear.
    const inView = (x: number, z: number) => x > -4 && z > -4 && Math.hypot(x, z) < 45;
    const away = (x: number, z: number) => Math.hypot(x, z) > clearR && !inView(x, z);
    switch (p.setting) {
      case "forest":
        return { trees: ring(rand, 80, clearR, 60, away), bushes: ring(rand, 25, clearR - 3, 40, away) };
      case "beach":
        return { trees: ring(rand, 12, clearR, 32, (x, z) => away(x, z) && z > -24), bushes: [] };
      case "suburb":
        return { trees: ring(rand, 16, clearR + 2, 50, (x, z) => away(x, z) && Math.abs(z - (p.depth / 2 + 12)) > 6), bushes: [] };
      default: {
        const buildings: { x: number; z: number; w: number; d: number; h: number; c: string }[] = [];
        const colors = ["#b8bcc2", "#9aa3ad", "#c7c2b8", "#7d8894", "#d6d3cc", "#a6b4c0"];
        for (let i = 0; i < 34; i++) {
          const a = rand() * Math.PI * 2;
          const r = 36 + rand() * 40;
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          if (Math.abs(z - (p.depth / 2 + 12)) < 9 || (x > 0 && z > 0 && Math.hypot(x, z) < 50)) continue;
          buildings.push({ x, z, w: 8 + rand() * 8, d: 8 + rand() * 8, h: 8 + rand() * 20, c: colors[i % colors.length] });
        }
        return { trees: ring(rand, 8, clearR - 2, clearR + 4, away), bushes: [], buildings };
      }
    }
  }, [p.setting, clearR, p.depth]);

  const roadZ = p.depth / 2 + 12;

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[200, 64]} />
        <meshStandardMaterial color={GROUND[p.setting]} roughness={1} />
      </mesh>

      {p.setting === "beach" && (
        <>
          <mesh position={[0, 0.03, -26]} receiveShadow>
            <boxGeometry args={[400, 0.02, 4]} />
            <meshStandardMaterial color="#cdb27f" roughness={1} />
          </mesh>
          <mesh position={[0, 0.05, -90]}>
            <boxGeometry args={[400, 0.02, 124]} />
            <meshStandardMaterial color="#2f86b8" roughness={0.15} metalness={0.2} emissive="#0d4a6e" emissiveIntensity={0.3} />
          </mesh>
          {data.trees.map(([x, z, s], i) => (
            <Palm key={i} position={[x, 0, z]} scale={s * 1.2} lean={0.1 + (i % 3) * 0.08} />
          ))}
        </>
      )}

      {p.setting === "forest" && (
        <>
          {data.trees.map(([x, z, s], i) => (
            <Conifer key={i} position={[x, 0, z]} scale={s * 1.6} />
          ))}
          {data.bushes.map(([x, z, s], i) => (
            <Bush key={i} position={[x, 0.35, z]} scale={s} />
          ))}
        </>
      )}

      {p.setting === "suburb" && (
        <>
          <Road z={roadZ} />
          <NeighborHouse position={[-26, 0, 0]} color="#e9e1d3" roof="#5c4a3f" rotY={0.1} />
          <NeighborHouse position={[27, 0, -2]} color="#d7e3ea" roof="#3e4c5a" rotY={-0.1} />
          <NeighborHouse position={[-14, 0, roadZ + 13]} color="#efe6c8" roof="#6b3a2e" rotY={Math.PI} />
          <NeighborHouse position={[14, 0, roadZ + 13]} color="#dfe8d8" roof="#3f5a3a" rotY={Math.PI} />
          {data.trees.map(([x, z, s], i) => (
            <RoundTree key={i} position={[x, 0, z]} scale={s * 1.3} color={i % 2 ? "#4f8a3e" : "#5f9a48"} />
          ))}
        </>
      )}

      {p.setting === "city" && (
        <>
          <mesh position={[0, 0.01, -2]} receiveShadow>
            <boxGeometry args={[p.width + 22, 0.02, p.depth + 20]} />
            <meshStandardMaterial color="#6f9a4f" roughness={1} />
          </mesh>
          <Road z={roadZ} width={8} />
          {data.buildings?.map((b, i) => (
            <group key={i} position={[b.x, b.h / 2, b.z]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[b.w, b.h, b.d]} />
                <meshStandardMaterial color={b.c} roughness={0.8} />
              </mesh>
              {Array.from({ length: Math.floor(b.h / 3) }).map((_, k) => (
                <mesh key={k} position={[0, -b.h / 2 + 2 + k * 3, 0]}>
                  <boxGeometry args={[b.w + 0.04, 0.9, b.d + 0.04]} />
                  <meshStandardMaterial color="#5b6f82" metalness={0.5} roughness={0.2} />
                </mesh>
              ))}
            </group>
          ))}
          {data.trees.map(([x, z, s], i) => (
            <RoundTree key={i} position={[x, 0, z]} scale={s} />
          ))}
        </>
      )}
    </group>
  );
}
