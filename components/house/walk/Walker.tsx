"use client";

import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { HouseParams } from "@/lib/house-params";
import { platformMargin } from "../Heritage";
import { frontDepth } from "../House";
import { isStilted } from "../Regional";
import { doorSize, floorLift, type InteriorPlan, type Rect } from "../interior/plan";

export type WalkInput = Record<"forward" | "back" | "left" | "right" | "run", boolean>;

export interface WalkState {
  pos: THREE.Vector3;
  /** Direction the character faces (radians, 0 = +z). */
  facing: number;
  camYaw: number;
  camPitch: number;
  level: number;
  moving: boolean;
  running: boolean;
}

const R = 0.2;
const ROBOT = "/models/character.glb";
const ROBOT_H = 1.6;
const CLIPS: Record<string, string> = { Idle: "idle", Walking: "walk", Running: "run" };
const hit = (x: number, z: number, rs: Rect[], r = R) => rs.some((b) => x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r);

export function outsideColliders(p: HouseParams): Rect[] {
  const side = p.base > 0 ? (isStilted(p.style) ? 0.6 : platformMargin(p) || 0.3) : 0.12;
  const out: Rect[] = [[-p.width / 2 - side, -p.depth / 2 - side, p.width / 2 + side, p.depth / 2 + Math.max(0.12, frontDepth(p))]];
  if (p.garage) {
    const gd = Math.min(6.5, p.depth);
    out.push([-p.width / 2 - 4.2, p.depth / 2 - gd, -p.width / 2, p.depth / 2]);
  }
  if (p.pool) {
    const x = p.width / 2 + 5.2;
    out.push([x - 2.1, -4.3, x + 2.1, 3.7]);
  }
  if (p.office) out.push([-p.width / 2 + 0.1, -p.depth / 2 - 8, -p.width / 2 + 3.9, -p.depth / 2 - 4.8]);
  return out;
}

export function frontEdge(p: HouseParams) {
  return p.depth / 2 + Math.max(0.12, frontDepth(p));
}

/** Where the player appears when they walk in or out of the front door. */
export function spawnFor(p: HouseParams, plan: InteriorPlan, inside: boolean): Pick<WalkState, "pos" | "facing" | "camYaw" | "level"> {
  if (inside) {
    let z = plan.inner[3] - 2.2;
    while (z < plan.inner[3] - 0.7 && hit(plan.doorX, z, plan.colliders[0] ?? [])) z += 0.2;
    return { pos: new THREE.Vector3(plan.doorX, p.base + floorLift(p) + 0.02, z), facing: Math.PI, camYaw: Math.PI, level: 0 };
  }
  return { pos: new THREE.Vector3(plan.doorX, 0, frontEdge(p) + 3.2), facing: Math.PI, camYaw: Math.PI, level: 0 };
}

/** Moves the player one step: collisions, stairs and the front door. Shared by walk mode and the scripted demo. */
export function stepPlayer(
  s: WalkState,
  dx: number,
  dz: number,
  p: HouseParams,
  plan: InteriorPlan,
  inside: boolean,
  outside: Rect[],
): "enter" | "exit" | null {
  const { pos } = s;
  const fh = p.floorHeight;
  if (!inside) {
    const nx = pos.x + dx, nz = pos.z + dz;
    const fe = frontEdge(p);
    const atDoor = Math.abs(pos.x - plan.doorX) < 1.0 && pos.z > fe - 0.2;
    if (hit(nx, pos.z, outside)) {
      if (atDoor && dz < 0) return "enter";
    } else pos.x = nx;
    if (hit(pos.x, nz, outside)) {
      if (atDoor && dz < 0) return "enter";
    } else pos.z = nz;
    const d = Math.hypot(pos.x, pos.z);
    if (d > 48) pos.multiplyScalar(48 / d);
    pos.y = 0;
    return null;
  }

  const [x0, z0, x1, z1] = plan.inner;
  const st = plan.stairs;
  const lo = st ? Math.min(st.xb, st.xt) : 0, hi = st ? Math.max(st.xb, st.xt) : 0;
  const inStairs = (x: number, z: number) => !!st && x > lo && x < hi && z > st.z0 && z < st.z1;
  const prog = (x: number) => (st ? THREE.MathUtils.clamp((x - st.xb) / (st.xt - st.xb), 0, 1) : 0);
  const floorY = (level: number) => p.base + floorLift(p) + 0.02 + level * fh;
  const doorW = doorSize(p)[0];
  const inDoor = (x: number) => s.level === 0 && Math.abs(x - plan.doorX) < doorW / 2 - 0.12;
  const zMax = (x: number) => (inDoor(x) ? z1 + 0.6 : z1 - R);

  if (st && inStairs(pos.x, pos.z)) {
    // On the flight: stay between the wall and the side rail, except where the rail is open
    // (bottom steps toward the ground floor, top steps toward the upper floor).
    const nx = THREE.MathUtils.clamp(pos.x + dx, x0 + R, x1 - R);
    const pr = prog(nx);
    const openBottom = pr < prog(st.railFrom) - 0.02;
    const openTop = pr > prog(st.guardTo) + 0.02;
    let nz = Math.max(st.z0 + 0.15, pos.z + dz);
    if (!openBottom && !openTop) nz = Math.min(nz, st.z1 - 0.15);
    if (inStairs(nx, nz)) {
      pos.x = nx;
      pos.z = nz;
      pos.y = floorY(0) + pr * fh;
      return null;
    }
    // Stepping off the flight onto whichever floor is level with this end of it.
    const level = pr > 0.5 ? 1 : 0;
    const cols = plan.colliders[level] ?? [];
    if (!hit(nx, nz, cols)) {
      pos.x = nx;
      pos.z = nz;
    } else if (!hit(nx, pos.z, cols) && inStairs(nx, pos.z)) {
      pos.x = nx;
    }
    if (!inStairs(pos.x, pos.z)) {
      s.level = level;
      pos.y = floorY(level);
    } else {
      pos.y = floorY(0) + prog(pos.x) * fh;
    }
    return null;
  }

  const cols = plan.colliders[s.level] ?? [];
  const nx = Math.min(x1 - R, Math.max(x0 + R, pos.x + dx));
  if (!hit(nx, pos.z, cols) && (pos.z < z1 - R || inDoor(nx))) pos.x = nx;
  const nz = Math.min(zMax(pos.x), Math.max(z0 + R, pos.z + dz));
  if (!hit(pos.x, nz, cols)) pos.z = nz;
  if (pos.z > z1 + 0.15) return "exit";

  if (st && inStairs(pos.x, pos.z)) {
    pos.z = THREE.MathUtils.clamp(pos.z, st.z0 + 0.15, st.z1 - 0.15);
    pos.y = floorY(0) + prog(pos.x) * fh;
  } else {
    pos.y = floorY(s.level);
  }
  return null;
}

/** Third person camera behind the player that slides in instead of passing through walls. */
export function chaseCamera(
  target: THREE.Vector3,
  out: THREE.Vector3,
  s: WalkState,
  p: HouseParams,
  plan: InteriorPlan,
  inside: boolean,
  outside: Rect[],
  want = inside ? 2.6 : 4.6,
) {
  const cp = Math.cos(s.camPitch), sp = Math.sin(s.camPitch);
  const fx = Math.sin(s.camYaw), fz = Math.cos(s.camYaw);
  const lift0 = p.base + floorLift(p);
  const ceil = inside ? (s.level === plan.levels - 1 ? plan.ceiling : (s.level + 1) * p.floorHeight - 0.2) + lift0 - 0.25 : 99;
  const [x0, z0, x1, z1] = plan.inner;
  const st = plan.stairs;
  const stairBox: Rect | null = st ? [Math.min(st.xb, st.xt), st.z0, Math.max(st.xb, st.xt), st.z1] : null;
  const onStairs = !!stairBox && hit(s.pos.x, s.pos.z, [stairBox], 0);
  const camCols = onStairs ? [] : (plan.colliders[s.level] ?? []);
  const ceilY = onStairs ? plan.ceiling + lift0 - 0.25 : ceil;
  // Over the flight, ride above the treads instead of passing through the solid steps.
  const treadY = (x: number, z: number) =>
    !st || !stairBox
      ? -99
      : hit(x, z, [st.landing], 0.15)
        ? lift0 + p.floorHeight + 0.45
        : hit(x, z, [stairBox], 0.15)
          ? lift0 + THREE.MathUtils.clamp((x - st.xb) / (st.xt - st.xb), 0, 1) * p.floorHeight + 0.45
          : -99;
  let dist = want;
  for (let t = 0.3; t <= want; t += 0.08) {
    const x = target.x - fx * cp * t, z = target.z - fz * cp * t;
    const y = Math.max(target.y + sp * t, inside ? treadY(x, z) : -99);
    const blocked = inside
      ? x < x0 + 0.1 || x > x1 - 0.1 || z < z0 + 0.1 || z > z1 - 0.1 || y > ceilY || hit(x, z, camCols, 0.05)
      : y < 0.2 || hit(x, z, outside, 0.1);
    if (blocked) {
      dist = Math.max(0.35, t - 0.15);
      break;
    }
  }
  const lift = Math.max(0, want - dist) * 0.2;
  const cx = target.x - fx * cp * dist, cz = target.z - fz * cp * dist;
  const cy = Math.max(target.y + sp * dist + lift, inside ? treadY(cx, cz) : -99);
  out.set(cx, Math.min(cy, inside ? ceilY : 99), cz);
  return out;
}

/** `clock` pins the animation time (seconds) for deterministic demo renders. */
export function Robot({ state, visible, clock }: { state: MutableRefObject<WalkState>; visible: boolean; clock?: MutableRefObject<number> }) {
  const gltf = useGLTF(ROBOT);
  const model = useMemo(() => {
    const m = cloneSkinned(gltf.scene) as THREE.Object3D;
    m.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(m, true);
    const h = box.max.y - box.min.y || 1;
    m.scale.setScalar(ROBOT_H / h);
    m.position.y = (-box.min.y * ROBOT_H) / h;
    m.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
        mat.color.set(mat.name.includes("Joints") ? "#2b3340" : "#7f9cc4");
        mat.roughness = 0.45;
        mat.metalness = 0.15;
        mesh.material = mat;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
      }
    });
    return m;
  }, [gltf.scene]);
  const group = useRef<THREE.Group>(null);
  const { actions, mixer } = useAnimations(gltf.animations, group);
  const current = useRef<string>("");

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const s = state.current;
    g.position.copy(s.pos);
    g.rotation.y = s.facing;
    const want = CLIPS[s.moving ? (s.running ? "Running" : "Walking") : "Idle"];
    if (want !== current.current) {
      // Fades are scheduled in mixer time, which demo renders rewind every frame, so swap clips instantly there.
      if (clock) {
        actions[current.current]?.stop();
        actions[want]?.reset().setEffectiveWeight(1).play();
      } else {
        actions[current.current]?.fadeOut(0.2);
        actions[want]?.reset().fadeIn(0.2).play();
      }
      current.current = want;
    }
    if (clock) mixer.setTime(clock.current);
  });
  return (
    <group ref={group} visible={visible}>
      <primitive object={model} />
    </group>
  );
}

/** Third or first person character controller for exploring the generated house. */
export function Walker({
  p,
  plan,
  inside,
  firstPerson,
  input,
  onDoor,
  stateRef,
}: {
  p: HouseParams;
  plan: InteriorPlan;
  inside: boolean;
  firstPerson: boolean;
  input: MutableRefObject<WalkInput>;
  onDoor: (to: "inside" | "outside") => void;
  stateRef: MutableRefObject<WalkState>;
}) {
  const { camera, gl, invalidate } = useThree();
  const outside = useMemo(() => outsideColliders(p), [p]);
  const busy = useRef(false);
  const lastActive = useRef(0);

  useEffect(() => {
    const sp = spawnFor(p, plan, inside);
    const s = stateRef.current;
    s.pos.copy(sp.pos);
    s.facing = sp.facing;
    s.camYaw = sp.camYaw;
    s.level = sp.level;
    s.camPitch = inside ? 0.12 : 0.22;
    busy.current = false;
    (window as unknown as { __walk?: unknown }).__walk = { state: s, plan, inside };
    invalidate();
  }, [inside, p, plan, stateRef, invalidate]);

  useEffect(() => {
    const el = gl.domElement;
    let drag = false;
    let lx = 0, ly = 0;
    const down = (e: PointerEvent) => {
      drag = true;
      lx = e.clientX;
      ly = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const s = stateRef.current;
      const locked = document.pointerLockElement === el;
      if (!drag && !locked) return;
      const mx = locked ? e.movementX : e.clientX - lx;
      const my = locked ? e.movementY : e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      s.camYaw -= mx * 0.005;
      s.camPitch = THREE.MathUtils.clamp(s.camPitch + my * 0.004, firstPerson ? -1.2 : -0.35, firstPerson ? 1.2 : 1.1);
      lastActive.current = performance.now();
      invalidate();
    };
    const up = () => (drag = false);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [gl, stateRef, firstPerson, invalidate]);

  const tmp = useMemo(() => ({ target: new THREE.Vector3(), cam: new THREE.Vector3() }), []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const s = stateRef.current;
    const k = input.current;
    const fwd = (k.forward ? 1 : 0) - (k.back ? 1 : 0);
    const str = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    s.moving = !busy.current && (fwd !== 0 || str !== 0);
    s.running = k.run;
    if (s.moving) {
      const speed = (k.run ? 3.6 : 1.7) * dt;
      const fx = Math.sin(s.camYaw), fz = Math.cos(s.camYaw);
      let mx = fx * fwd - fz * str;
      let mz = fz * fwd + fx * str;
      const len = Math.hypot(mx, mz) || 1;
      mx /= len;
      mz /= len;
      const target = Math.atan2(mx, mz);
      let d = target - s.facing;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      s.facing += d * Math.min(1, dt * 12);
      const door = stepPlayer(s, mx * speed, mz * speed, p, plan, inside, outside);
      if (door && !busy.current) {
        busy.current = true;
        onDoor(door === "enter" ? "inside" : "outside");
      }
      lastActive.current = performance.now();
    }

    // Camera.
    const eye = firstPerson ? 1.5 : 1.3;
    tmp.target.set(s.pos.x, s.pos.y + eye, s.pos.z);
    const cp = Math.cos(s.camPitch), sp = Math.sin(s.camPitch);
    const fx = Math.sin(s.camYaw), fz = Math.cos(s.camYaw);
    if (firstPerson) {
      camera.position.copy(tmp.target);
      camera.lookAt(tmp.target.x + fx * cp, tmp.target.y - sp, tmp.target.z + fz * cp);
    } else {
      chaseCamera(tmp.target, tmp.cam, s, p, plan, inside, outside);
      camera.position.lerp(tmp.cam, 1 - Math.exp(-dt * 18));
      if (camera.position.distanceTo(tmp.cam) > 6) camera.position.copy(tmp.cam);
      camera.lookAt(tmp.target);
    }

    // Keep rendering while moving; slow down to save battery while idle.
    if (performance.now() - lastActive.current < 800) invalidate();
    else setTimeout(invalidate, 60);
  });

  return (
    <Robot state={stateRef} visible={!firstPerson} />
  );
}

useGLTF.preload(ROBOT);
