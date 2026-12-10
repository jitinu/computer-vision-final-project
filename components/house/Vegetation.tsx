"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { seeded } from "@/lib/textures";
import { useMats } from "./materials";

export type PlantKind = "round" | "conifer" | "palm" | "bush" | "flowers" | "maple" | "cypress";
export interface PlantSpec {
  kind: PlantKind;
  x: number;
  z: number;
  s: number;
  y?: number;
}

function canvasTexture(draw: (g: CanvasRenderingContext2D, S: number) => void, S = 512) {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  draw(g, S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function leafTexture(seed: number, hue: [number, number], flowers?: string[]) {
  const rand = seeded(seed);
  return canvasTexture((g, S) => {
    const n = 260;
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * S * 0.44;
      const x = S / 2 + Math.cos(a) * r;
      const y = S / 2 + Math.sin(a) * r;
      const len = S * (0.035 + rand() * 0.035);
      const flower = flowers && rand() < 0.22;
      g.save();
      g.translate(x, y);
      g.rotate(rand() * Math.PI * 2);
      if (flower) {
        g.fillStyle = flowers![Math.floor(rand() * flowers!.length)];
        for (let k = 0; k < 5; k++) {
          g.rotate((Math.PI * 2) / 5);
          g.beginPath();
          g.ellipse(0, len * 0.28, len * 0.18, len * 0.3, 0, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "#f4d35e";
        g.beginPath();
        g.arc(0, 0, len * 0.12, 0, Math.PI * 2);
        g.fill();
      } else {
        const l = 22 + rand() * 22;
        const h = hue[0] + rand() * (hue[1] - hue[0]);
        g.fillStyle = `hsl(${h} ${38 + rand() * 25}% ${l}%)`;
        g.beginPath();
        g.moveTo(0, -len);
        g.quadraticCurveTo(len * 0.55, 0, 0, len);
        g.quadraticCurveTo(-len * 0.55, 0, 0, -len);
        g.fill();
        g.strokeStyle = `hsl(${h} 30% ${l + 14}%)`;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(0, -len * 0.9);
        g.lineTo(0, len * 0.9);
        g.stroke();
      }
      g.restore();
    }
  });
}

function needleTexture(seed: number) {
  const rand = seeded(seed);
  return canvasTexture((g, S) => {
    for (let b = 0; b < 9; b++) {
      const x0 = S * (0.15 + rand() * 0.7);
      const y0 = S * (0.1 + rand() * 0.2);
      const x1 = x0 + (rand() - 0.5) * S * 0.3;
      const y1 = S * (0.75 + rand() * 0.2);
      g.strokeStyle = "#3b2c1e";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
      for (let i = 0; i < 70; i++) {
        const t = rand();
        const x = x0 + (x1 - x0) * t;
        const y = y0 + (y1 - y0) * t;
        const a = (rand() - 0.5) * 2.4 + Math.PI / 2;
        const len = S * (0.04 + rand() * 0.05);
        g.strokeStyle = `hsl(${120 + rand() * 30} ${30 + rand() * 20}% ${16 + rand() * 16}%)`;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * len * (rand() < 0.5 ? 1 : -1), y + Math.sin(a) * len * 0.4);
        g.stroke();
      }
    }
  });
}

function frondTexture() {
  return canvasTexture((g, S) => {
    g.strokeStyle = "#6b5a32";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(S / 2, S);
    g.lineTo(S / 2, 0);
    g.stroke();
    for (let i = 0; i < 46; i++) {
      const y = S - (i / 46) * S;
      const len = S * 0.46 * Math.sin((i / 46) * Math.PI * 0.95 + 0.1);
      for (const s of [-1, 1]) {
        g.strokeStyle = `hsl(${95 + (i % 5) * 4} 45% ${26 + (i % 3) * 5}%)`;
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(S / 2, y);
        g.quadraticCurveTo(S / 2 + s * len * 0.6, y - S * 0.02, S / 2 + s * len, y + S * 0.06);
        g.stroke();
      }
    }
  });
}

function InstancedSet({
  geometry,
  material,
  matrices,
  colors,
}: {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  matrices: THREE.Matrix4[];
  colors?: THREE.Color[];
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    if (colors) colors.forEach((c, i) => mesh.setColorAt(i, c));
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [matrices, colors]);
  if (matrices.length === 0) return null;
  return <instancedMesh ref={ref} args={[geometry, material, matrices.length]} castShadow receiveShadow frustumCulled={false} />;
}

const tmp = new THREE.Object3D();
function mat4(pos: [number, number, number], rot: [number, number, number], scale: [number, number, number], order: THREE.EulerOrder = "XYZ") {
  tmp.position.set(...pos);
  tmp.rotation.set(rot[0], rot[1], rot[2], order);
  tmp.scale.set(...scale);
  tmp.updateMatrix();
  return tmp.matrix.clone();
}

/** Trees, palms and bushes built from instanced trunks and alpha leaf cards. */
export function Vegetation({ items, seed = 1 }: { items: PlantSpec[]; seed?: number }) {
  const { m } = useMats();

  const res = useMemo(() => {
    const leaf = leafTexture(seed * 13 + 1, [85, 125]);
    const flower = leafTexture(seed * 17 + 3, [90, 130], ["#e85d75", "#ffffff", "#f2c14e", "#b77ee0"]);
    const needles = needleTexture(seed * 7 + 5);
    const frond = frondTexture();
    const maple = leafTexture(seed * 19 + 11, [-8, 28]);
    const card = (map: THREE.Texture) =>
      new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 });
    const plane = new THREE.PlaneGeometry(1, 1);
    const frondGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    const trunk = new THREE.CylinderGeometry(0.6, 1, 1, 10, 1).translate(0, 0.5, 0);
    return {
      leafMat: card(leaf),
      flowerMat: card(flower),
      needleMat: card(needles),
      frondMat: card(frond),
      mapleMat: card(maple),
      plane,
      frondGeo,
      trunk,
      textures: [leaf, flower, needles, frond, maple],
    };
  }, [seed]);

  useLayoutEffect(
    () => () => {
      res.textures.forEach((t) => t.dispose());
      [res.leafMat, res.flowerMat, res.needleMat, res.frondMat, res.mapleMat].forEach((x) => x.dispose());
      [res.plane, res.frondGeo, res.trunk].forEach((x) => x.dispose());
    },
    [res],
  );

  const data = useMemo(() => {
    const rand = seeded(seed * 101 + items.length);
    const trunks: THREE.Matrix4[] = [];
    const leaves: THREE.Matrix4[] = [];
    const leafColors: THREE.Color[] = [];
    const flowers: THREE.Matrix4[] = [];
    const needles: THREE.Matrix4[] = [];
    const needleColors: THREE.Color[] = [];
    const fronds: THREE.Matrix4[] = [];
    const maples: THREE.Matrix4[] = [];
    const tint = (base: number) => new THREE.Color().setHSL(0.25 + (rand() - 0.5) * 0.05, 0.25 + rand() * 0.2, base + rand() * 0.15);

    for (const it of items) {
      const { x, z, s } = it;
      const y0 = it.y ?? 0;
      if (it.kind === "maple") {
        const th = 1.6 * s;
        trunks.push(mat4([x, y0, z], [0, 0, 0.08], [0.14 * s, th + 0.8 * s, 0.14 * s]));
        const cy = y0 + th + 0.9 * s;
        for (let i = 0; i < 70; i++) {
          const u = rand() * Math.PI * 2, v = Math.acos(2 * rand() - 1), r = 0.5 + rand() * 0.5;
          const px = x + Math.sin(v) * Math.cos(u) * 2.0 * s * r;
          const py = cy + Math.cos(v) * 1.0 * s * r;
          const pz = z + Math.sin(v) * Math.sin(u) * 2.0 * s * r;
          const sz = (1.0 + rand() * 0.6) * s;
          maples.push(mat4([px, py, pz], [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI], [sz, sz, sz]));
        }
      } else if (it.kind === "cypress") {
        const h = 8 * s;
        trunks.push(mat4([x, y0, z], [0, 0, 0], [0.12 * s, h * 0.6, 0.12 * s]));
        for (let i = 0; i < 150; i++) {
          const t = rand();
          const py = y0 + 0.5 * s + t * (h - 0.5 * s);
          const rad = Math.sin(Math.min(1, (1 - t) * 1.3) * Math.PI * 0.5) * 0.75 * s * (0.4 + rand() * 0.6);
          const a = rand() * Math.PI * 2;
          const sz = 1.1 * s;
          needles.push(mat4([x + Math.cos(a) * rad, py, z + Math.sin(a) * rad], [-0.2 - rand() * 0.3, -a + Math.PI / 2, (rand() - 0.5) * 0.4], [sz * 0.8, sz * 1.3, sz], "YXZ"));
          needleColors.push(tint(0.45));
        }
      } else if (it.kind === "round") {
        const th = 2.4 * s;
        trunks.push(mat4([x, y0, z], [0, 0, 0], [0.2 * s, th + 0.6 * s, 0.2 * s]));
        const cy = y0 + th + 1.2 * s;
        const rx = 1.9 * s, ry = 1.6 * s;
        const n = 75;
        for (let i = 0; i < n; i++) {
          const u = rand() * Math.PI * 2, v = Math.acos(2 * rand() - 1), r = 0.55 + rand() * 0.45;
          const px = x + Math.sin(v) * Math.cos(u) * rx * r;
          const py = cy + Math.cos(v) * ry * r;
          const pz = z + Math.sin(v) * Math.sin(u) * rx * r;
          const sz = (1.1 + rand() * 0.7) * s;
          leaves.push(mat4([px, py, pz], [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI], [sz, sz, sz]));
          leafColors.push(tint(0.75 + (py - cy) / (ry * 6)));
        }
      } else if (it.kind === "conifer") {
        const h = 7.5 * s;
        trunks.push(mat4([x, y0, z], [0, 0, 0], [0.18 * s, h * 0.9, 0.18 * s]));
        const n = 170;
        for (let i = 0; i < n; i++) {
          const t = Math.pow(rand(), 0.8);
          const py = y0 + 1.1 * s + t * (h - 1.1 * s);
          const rad = (1 - t) * 2.1 * s * (0.35 + rand() * 0.65);
          const a = rand() * Math.PI * 2;
          const sz = (1.3 + (1 - t) * 1.3) * s;
          needles.push(
            mat4([x + Math.cos(a) * rad, py, z + Math.sin(a) * rad], [-0.5 - rand() * 0.5, -a + Math.PI / 2, (rand() - 0.5) * 0.6], [sz * 1.2, sz, sz], "YXZ"),
          );
          needleColors.push(tint(0.6));
        }
      } else if (it.kind === "palm") {
        const segs = 8;
        const lean = (rand() - 0.5) * 0.5;
        let px = x, py = y0;
        for (let i = 0; i < segs; i++) {
          const segH = 0.75 * s;
          trunks.push(mat4([px, py, z], [0, 0, -lean * 0.3], [0.17 * s, segH, 0.17 * s]));
          px += Math.sin(lean * 0.3) * segH * (1 + i * 0.15);
          py += segH * 0.98;
        }
        for (let i = 0; i < 13; i++) {
          const yaw = (i / 13) * Math.PI * 2 + rand() * 0.3;
          const pitch = 0.9 + rand() * 0.9;
          const len = (2.6 + rand() * 0.8) * s;
          fronds.push(mat4([px, py, z], [pitch, yaw, 0], [0.9 * s, len, 1], "YXZ"));
        }
      } else {
        const isFlower = it.kind === "flowers";
        const n = isFlower ? 10 : 16;
        for (let i = 0; i < n; i++) {
          const a = rand() * Math.PI * 2, r = rand() * 0.55 * s;
          const py = y0 + (0.3 + rand() * 0.5) * s;
          const sz = (0.7 + rand() * 0.5) * s;
          const mtx = mat4([x + Math.cos(a) * r, py, z + Math.sin(a) * r], [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI], [sz, sz, sz]);
          if (isFlower) flowers.push(mtx);
          else {
            leaves.push(mtx);
            leafColors.push(tint(0.62));
          }
        }
      }
    }
    return { trunks, leaves, leafColors, flowers, needles, needleColors, fronds, maples };
  }, [items, seed]);

  return (
    <group>
      <InstancedSet geometry={res.trunk} material={m.bark} matrices={data.trunks} />
      <InstancedSet geometry={res.plane} material={res.leafMat} matrices={data.leaves} colors={data.leafColors} />
      <InstancedSet geometry={res.plane} material={res.flowerMat} matrices={data.flowers} />
      <InstancedSet geometry={res.plane} material={res.needleMat} matrices={data.needles} colors={data.needleColors} />
      <InstancedSet geometry={res.frondGeo} material={res.frondMat} matrices={data.fronds} />
      <InstancedSet geometry={res.plane} material={res.mapleMat} matrices={data.maples} />
    </group>
  );
}
