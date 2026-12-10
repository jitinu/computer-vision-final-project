"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { HouseParams } from "@/lib/house-params";
import { seeded } from "@/lib/textures";
import { TBox, TEXTURE_SETS, useMats, type TextureKey } from "./materials";
import { Vegetation, type PlantKind, type PlantSpec } from "./Vegetation";

const GROUND: Record<HouseParams["setting"], TextureKey> = {
  beach: "sand",
  forest: "forest",
  city: "grass",
  suburb: "grass",
  countryside: "grass",
};

const RADIUS = 70;

/** Large textured ground disc that fades out so it blends into the photographic backdrop. */
function Ground({ kind }: { kind: TextureKey }) {
  const { textures } = useMats();
  const mat = useMemo(() => {
    const rep = (RADIUS * 2) / TEXTURE_SETS[kind].tile;
    const clone = (t: THREE.Texture) => {
      const c = t.clone();
      c.repeat.set(rep, rep);
      c.needsUpdate = true;
      return c;
    };
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, "#fff");
    grad.addColorStop(0.5, "#fff");
    grad.addColorStop(1, "#000");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const alpha = new THREE.CanvasTexture(c);
    const t = textures[kind];
    return new THREE.MeshStandardMaterial({
      map: clone(t.map),
      normalMap: clone(t.normalMap),
      roughnessMap: clone(t.roughnessMap),
      alphaMap: alpha,
      transparent: true,
      depthWrite: false,
      color: kind === "grass" ? "#c9d6b0" : "#ffffff",
    });
  }, [kind, textures]);
  useEffect(
    () => () => {
      mat.map?.dispose();
      mat.normalMap?.dispose();
      mat.roughnessMap?.dispose();
      mat.alphaMap?.dispose();
      mat.dispose();
    },
    [mat],
  );
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mat} renderOrder={-1}>
      <circleGeometry args={[RADIUS, 96]} />
    </mesh>
  );
}

function Road({ z, width = 7 }: { z: number; width?: number }) {
  const L = 140;
  return (
    <group position={[0, 0, z]}>
      <TBox size={[L, 0.04, width]} mat="asphalt" position={[0, 0.02, 0]} cast={false} />
      {Array.from({ length: 24 }).map((_, i) => (
        <mesh key={i} position={[-L / 2 + 3 + i * 6, 0.045, 0]}>
          <boxGeometry args={[2.6, 0.005, 0.14]} />
          <meshStandardMaterial color="#e8e2c8" roughness={0.8} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <TBox key={s} size={[L, 0.16, 2]} mat="concrete" position={[0, 0.08, s * (width / 2 + 1)]} cast={false} />
      ))}
    </group>
  );
}

function Lamp({ x, z }: { x: number; z: number }) {
  const { m } = useMats();
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 2.2, 0]} material={m.metal} castShadow>
        <cylinderGeometry args={[0.05, 0.08, 4.4, 10]} />
      </mesh>
      <TBox size={[0.9, 0.08, 0.2]} mat="metal" position={[0.35, 4.4, 0]} />
      <TBox size={[0.4, 0.03, 0.14]} mat="led" position={[0.6, 4.35, 0]} cast={false} />
    </group>
  );
}

export function Surroundings({ p }: { p: HouseParams }) {
  const { m } = useMats();
  const extentX = p.width / 2 + (p.pool ? 9 : 4);
  const extentNeg = p.width / 2 + (p.garage ? 6 : 3);
  const roadZ = p.depth / 2 + 14;

  const plants = useMemo(() => {
    const rand = seeded(p.setting.length * 1013 + 7);
    const out: PlantSpec[] = [];
    // Keep the default camera's view (front-right) and the yard clear.
    const ok = (x: number, z: number) => {
      if (x > -extentNeg - 2 && x < extentX + 2 && z > -p.depth / 2 - (p.office || p.privacyHedge ? 12 : 6) && z < roadZ + 4) return false;
      if (x > 0 && z > 0 && Math.hypot(x, z) < 48) return false;
      if (p.setting !== "forest" && Math.abs(z - roadZ) < 6) return false;
      return true;
    };
    const scatter = (n: number, kind: PlantKind, rMin: number, rMax: number, sMin: number, sMax: number) => {
      let guard = 0;
      let placed = 0;
      while (placed < n && guard++ < n * 40) {
        const a = rand() * Math.PI * 2;
        const r = rMin + rand() * (rMax - rMin);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (!ok(x, z)) continue;
        if (p.setting === "beach" && z > roadZ - 2) continue;
        out.push({ kind, x, z, s: sMin + rand() * (sMax - sMin) });
        placed++;
      }
    };
    switch (p.setting) {
      case "forest":
        scatter(70, "conifer", 14, 55, 0.9, 1.5);
        scatter(14, "round", 14, 40, 0.8, 1.2);
        scatter(30, "bush", 12, 35, 0.8, 1.4);
        break;
      case "beach":
        scatter(12, "palm", 12, 34, 0.9, 1.3);
        scatter(10, "bush", 10, 30, 0.6, 1);
        break;
      case "suburb":
        scatter(18, "round", 14, 50, 0.9, 1.4);
        scatter(14, "bush", 12, 30, 0.8, 1.3);
        for (let x = -40; x <= 40; x += 12) if (x < 0 || x > 30) out.push({ kind: "round", x, z: roadZ + 5, s: 1 + ((x / 12) % 2) * 0.1 });
        break;
      case "countryside":
        scatter(10, "round", 18, 55, 0.9, 1.4);
        scatter(12, "bush", 12, 34, 0.8, 1.3);
        break;
      default:
        for (let x = -36; x <= 36; x += 9) if (x < -4 || x > 30) out.push({ kind: "round", x, z: roadZ - 5.2, s: 0.95 });
        scatter(8, "round", 16, 40, 0.8, 1.1);
    }
    return out;
  }, [p.setting, p.depth, p.office, p.privacyHedge, extentX, extentNeg, roadZ]);

  return (
    <group>
      <Ground kind={GROUND[p.setting]} />
      {/* Paved terrace around the house */}
      <TBox size={[p.width + 3.4, 0.08, p.depth + 3.4]} mat="paving" position={[0, 0.04, 0]} cast={false} />

      {(p.setting === "suburb" || p.setting === "city") && <Road z={roadZ} width={p.setting === "city" ? 9 : 7} />}
      {p.setting === "city" &&
        [-34, -16, 38].map((x) => <Lamp key={x} x={x} z={roadZ - (9 / 2 + 1.6)} />)}

      {p.setting === "beach" && (
        <mesh position={[0, 0.03, -95]} rotation={[-Math.PI / 2, 0, 0]} material={m.water} receiveShadow>
          <planeGeometry args={[400, 120]} />
        </mesh>
      )}

      <Vegetation items={plants} seed={p.setting.length} />
    </group>
  );
}
