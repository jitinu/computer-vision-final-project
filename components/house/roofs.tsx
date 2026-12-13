"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { HouseParams } from "@/lib/house-params";
import { isEastAsian, isThatched, isTimberFramed } from "@/lib/styles";
import { TBox, useMats, type MaterialName } from "./materials";

/** Height of a hip roof surface: concave sag toward the eaves plus East Asian corner lift. */
function hipY(x: number, z: number, W: number, D: number, h: number, curve: number, up: number) {
  const half = Math.min(W, D) / 2;
  const e = Math.min(W / 2 - Math.abs(x), D / 2 - Math.abs(z));
  const t = THREE.MathUtils.clamp(e / half, 0, 1);
  const cx = Math.min(1, Math.abs(x) / (W / 2));
  const cz = Math.min(1, Math.abs(z) / (D / 2));
  return h * Math.pow(t, 1 + curve) + up * Math.pow(cx * cz, 2.5) * Math.pow(1 - t, 2);
}

function hipSurface(W: number, D: number, h: number, curve: number, up: number, tile: number, offset = 0) {
  const g = new THREE.PlaneGeometry(W, D, 140, 100);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const half = Math.min(W, D) / 2;
  const k = Math.hypot(1, h / half);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, hipY(x, z, W, D, h, curve, up) + offset);
    const ex = W / 2 - Math.abs(x), ez = D / 2 - Math.abs(z);
    if (ez <= ex) uv.setXY(i, x / tile, (ez * k) / tile);
    else uv.setXY(i, z / tile, (ex * k) / tile);
  }
  g.computeVertexNormals();
  return g;
}

function fasciaRibbon(W: number, D: number, h: number, curve: number, up: number, th: number) {
  const pts: [number, number][] = [];
  const n = 60;
  const corners: [number, number][] = [
    [-W / 2, D / 2],
    [W / 2, D / 2],
    [W / 2, -D / 2],
    [-W / 2, -D / 2],
  ];
  for (let c = 0; c < 4; c++) {
    const [x0, z0] = corners[c];
    const [x1, z1] = corners[(c + 1) % 4];
    for (let i = 0; i < n; i++) pts.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n]);
  }
  pts.push(pts[0]);
  const verts: number[] = [];
  const idx: number[] = [];
  pts.forEach(([x, z], i) => {
    const y = hipY(x, z, W, D, h, curve, up);
    verts.push(x, y + 0.02, z, x, y - th, z);
    if (i > 0) {
      const a = (i - 1) * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Instanced round rafter ends poking out under the eaves (hanok / Japanese / Chinese). */
function Rafters({ W, D, h, curve, up, th, mat }: { W: number; D: number; h: number; curve: number; up: number; th: number; mat: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mats = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    const o = new THREE.Object3D();
    const step = 0.36;
    const put = (x: number, z: number, rotY: number) => {
      o.position.set(x, hipY(x, z, W, D, h, curve, up) - th - 0.05, z);
      o.rotation.set(Math.PI / 2, 0, 0);
      o.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), rotY);
      o.updateMatrix();
      out.push(o.matrix.clone());
    };
    for (let x = -W / 2 + 0.5; x <= W / 2 - 0.5; x += step) {
      put(x, D / 2 - 0.35, 0);
      put(x, -D / 2 + 0.35, 0);
    }
    for (let z = -D / 2 + 0.5; z <= D / 2 - 0.5; z += step) {
      put(W / 2 - 0.35, z, Math.PI / 2);
      put(-W / 2 + 0.35, z, Math.PI / 2);
    }
    return out;
  }, [W, D, h, curve, up, th]);
  const geo = useMemo(() => new THREE.CylinderGeometry(0.075, 0.075, 0.8, 10), []);
  useEffect(() => () => geo.dispose(), [geo]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    mats.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [mats]);
  return <instancedMesh ref={ref} args={[geo, mat, mats.length]} castShadow />;
}

export function Tube({ points, radius, mat }: { points: THREE.Vector3[]; radius: number; mat: MaterialName }) {
  const { m } = useMats();
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, radius, 8), [points, radius]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={m[mat]} castShadow />;
}

/** Hip roof with optional curve and lifted corners. Sits on the wall top at y = 0 of its parent. */
export function HipRoof({ p }: { p: HouseParams }) {
  const { m, tile } = useMats();
  const asian = isTimberFramed(p.style);
  const tiled = isEastAsian(p.style) || p.style === "vietnamese";
  const thatch = isThatched(p.style);
  const oh = p.roofOverhang;
  const W = p.width + 2 * oh;
  const D = p.depth + 2 * oh;
  const h = p.roofHeight;
  const half = Math.min(W, D) / 2;
  const curve = p.roofCurve;
  const up = p.roofUpturn;
  const th = thatch ? 0.42 : asian ? 0.26 : 0.18;
  const top = useMemo(() => hipSurface(W, D, h, curve, up, tile.roof), [W, D, h, curve, up, tile.roof]);
  const under = useMemo(() => hipSurface(W, D, h, curve, up, tile.timber, -th), [W, D, h, curve, up, th, tile.timber]);
  const fascia = useMemo(() => fasciaRibbon(W, D, h, curve, up, th), [W, D, h, curve, up, th]);
  const underMat = useMemo(() => {
    const c = (asian ? m.timber : m.slab).clone();
    c.side = THREE.BackSide;
    return c;
  }, [m, asian]);
  const fasciaMat = useMemo(() => {
    const c = (asian ? m.timber : m.trim).clone();
    c.side = THREE.DoubleSide;
    return c;
  }, [m, asian]);
  useEffect(
    () => () => {
      [top, under, fascia].forEach((g) => g.dispose());
      underMat.dispose();
      fasciaMat.dispose();
    },
    [top, under, fascia, underMat, fasciaMat],
  );

  const ridgeHalf = Math.max(0, W / 2 - half);
  const hips = useMemo(
    () =>
      [-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) =>
          Array.from({ length: 17 }, (_, i) => {
            const s = i / 16;
            const x = sx * (W / 2 - s * half);
            const z = sz * (D / 2 - s * half);
            return new THREE.Vector3(x, hipY(x, z, W, D, h, curve, up) + 0.05, z);
          }),
        ),
      ),
    [W, D, h, curve, up, half],
  );
  // Height under the roof at the wall line, filled with a frieze so the roof meets the walls.
  const wallY = hipY(0, p.depth / 2, W, D, h, curve, up) - th;
  const ridgeMat: MaterialName = p.style === "vietnamese" ? "terracotta" : tiled ? "ridge" : "roof";

  return (
    <group>
      {wallY > 0 && <TBox size={[p.width, wallY, p.depth]} mat={asian ? "timber" : "wall"} position={[0, wallY / 2, 0]} />}
      <mesh geometry={top} material={m.roof} castShadow receiveShadow />
      <mesh geometry={under} material={underMat} receiveShadow />
      <mesh geometry={fascia} material={fasciaMat} castShadow />
      {tiled && <Rafters W={W} D={D} h={h} curve={curve} up={up} th={th} mat={m.timber} />}
      {hips.map((pts, i) => (
        <Tube key={i} points={pts} radius={thatch ? 0.16 : asian ? 0.11 : 0.09} mat={ridgeMat} />
      ))}
      {ridgeHalf > 0 && (
        <group position={[0, h, 0]}>
          {p.style === "hanok" && <TBox size={[ridgeHalf * 2 + 0.2, 0.32, 0.34]} mat="slab" position={[0, 0.12, 0]} />}
          <TBox size={[ridgeHalf * 2 + 0.3, 0.22, 0.42]} mat={ridgeMat} position={[0, p.style === "hanok" ? 0.36 : 0.1, 0]} />
          {p.style === "chinese" &&
            [-1, 1].map((s) => (
              <Tube
                key={s}
                points={[
                  new THREE.Vector3(s * ridgeHalf, 0.15, 0),
                  new THREE.Vector3(s * (ridgeHalf + 0.35), 0.3, 0),
                  new THREE.Vector3(s * (ridgeHalf + 0.5), 0.75, 0),
                  new THREE.Vector3(s * (ridgeHalf + 0.35), 1.05, 0),
                ]}
                radius={0.12}
                mat="ridge"
              />
            ))}
          {p.style === "vietnamese" &&
            [-1, 1].map((s) => (
              <Tube
                key={s}
                points={[
                  new THREE.Vector3(s * ridgeHalf, 0.12, 0),
                  new THREE.Vector3(s * (ridgeHalf + 0.3), 0.2, 0),
                  new THREE.Vector3(s * (ridgeHalf + 0.45), 0.55, 0),
                  new THREE.Vector3(s * (ridgeHalf + 0.25), 0.75, 0),
                ]}
                radius={0.11}
                mat="terracotta"
              />
            ))}
          {p.style === "balinese" &&
            [0, 1, 2].map((i) => <TBox key={i} size={[0.42 - i * 0.12, 0.2, 0.42 - i * 0.12]} mat="gold" position={[0, 0.22 + i * 0.2, 0]} />)}
          {p.style === "japanese" &&
            [-1, 1].map((s) => <TBox key={s} size={[0.3, 0.55, 0.5]} mat="ridge" position={[s * (ridgeHalf + 0.1), 0.25, 0]} />)}
        </group>
      )}
    </group>
  );
}

/** A narrow tiled skirt roof wrapping the walls at a floor line (multi-storey East Asian houses). */
export function SkirtRoof({ p, y }: { p: HouseParams; y: number }) {
  const out = 1.0;
  const a = 0.42;
  const len = out / Math.cos(a);
  const { width: W, depth: D } = p;
  return (
    <group position={[0, y, 0]}>
      {[1, -1].map((s) => (
        <TBox key={`z${s}`} size={[W + 2 * out, 0.14, len]} mat="roof" position={[0, -Math.sin(a) * len * 0.5 + 0.15, s * (D / 2 + out / 2)]} rotation={[s * a, 0, 0]} />
      ))}
      {[1, -1].map((s) => (
        <TBox key={`x${s}`} size={[len, 0.14, D + 2 * out]} mat="roof" position={[s * (W / 2 + out / 2), -Math.sin(a) * len * 0.5 + 0.15, 0]} rotation={[0, 0, -s * a]} />
      ))}
      <TBox size={[W + 0.1, 0.3, D + 0.1]} mat="timber" position={[0, 0, 0]} />
    </group>
  );
}

/** A front-facing gable (Victorian / Tudor) centered at x on the front wall, sitting on the wall top. */
export function CrossGable({ p, x, w, rh, wallMat }: { p: HouseParams; x: number; w: number; rh: number; wallMat: MaterialName }) {
  const { m, tile } = useMats();
  const L = p.depth / 2 + 0.5;
  const tri = useMemo(() => {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rh)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false });
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile[wallMat], uv.getY(i) / tile[wallMat]);
    g.translate(0, 0, -L);
    return g;
  }, [w, rh, L, tile, wallMat]);
  useEffect(() => () => tri.dispose(), [tri]);
  const run = w / 2 + 0.4;
  const a = Math.atan2(rh, w / 2);
  const slope = run / Math.cos(a);
  return (
    <group position={[x, 0, p.depth / 2]}>
      <mesh geometry={tri} material={m[wallMat]} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (run / 2), rh - Math.tan(a) * (run / 2) + 0.12, -L / 2 + 0.2]} rotation={[0, 0, -s * a]}>
          <TBox size={[slope + 0.1, 0.16, L + 0.4]} mat="roof" />
          <TBox size={[slope + 0.1, 0.26, 0.07]} mat="trim" position={[0, -0.05, L / 2 + 0.22]} />
        </group>
      ))}
    </group>
  );
}
