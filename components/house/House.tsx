"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { HouseParams } from "@/lib/house-params";
import { makeGarageDoorTexture } from "@/lib/textures";
import { isEastAsian, isSoutheastAsian } from "@/lib/styles";
import { Extras } from "./Extras";
import { BalineseShell, FilipinoShell, IndianShell, isStilted, SplitGate, StiltBase, stiltFront, stiltFrontDepth, ThaiShell, VietnameseShell } from "./Regional";
import {
  AsianShell,
  faceTransform,
  GravelGarden,
  MediterraneanShell,
  OnggiJars,
  PicketFence,
  Platform,
  platformMargin,
  Pot,
  StoneLantern,
  TudorShell,
  VictorianShell,
} from "./Heritage";
import { layoutOpenings, WINDOW_SIZE, type Face, type Opening } from "./layout";
import { scaleUv, TBox, useMats, type MaterialName } from "./materials";
import { HipRoof, SkirtRoof } from "./roofs";
import { Vegetation, type PlantSpec } from "./Vegetation";

const FRAME = 0.08;

function isFlat(p: HouseParams) {
  return p.style === "modern" || p.style === "minimalist";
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

function PaperPanel({ w, h, divide = 2 }: { w: number; h: number; divide?: number }) {
  return (
    <group>
      <TBox size={[w, h, 0.04]} mat="paper" position={[0, 0, 0.06]} cast={false} />
      <TBox size={[w + 0.24, 0.12, 0.14]} mat="timber" position={[0, h / 2 + 0.06, 0.07]} />
      <TBox size={[w + 0.24, 0.12, 0.14]} mat="timber" position={[0, -h / 2 - 0.06, 0.07]} />
      {[-1, 1].map((s) => (
        <TBox key={s} size={[0.12, h, 0.14]} mat="timber" position={[(s * (w + 0.12)) / 2, 0, 0.07]} />
      ))}
      {Array.from({ length: divide - 1 }).map((_, i) => (
        <TBox key={i} size={[0.07, h, 0.1]} mat="timber" position={[-w / 2 + (w * (i + 1)) / divide, 0, 0.09]} cast={false} />
      ))}
    </group>
  );
}

function ArchWindow({ w, h, shutters }: { w: number; h: number; shutters: boolean }) {
  const { m } = useMats();
  const rect = h - w / 2;
  return (
    <group>
      <group position={[0, -w / 4, 0]}>
        <Glazing w={w} h={rect} frame="trim" mullionsV={1} mullionsH={1} />
      </group>
      <mesh position={[0, rect / 2 - w / 4, 0.09]} material={m.glass}>
        <circleGeometry args={[w / 2, 24, 0, Math.PI]} />
      </mesh>
      <mesh position={[0, rect / 2 - w / 4, 0.1]} material={m.trim}>
        <ringGeometry args={[w / 2, w / 2 + 0.1, 24, 1, 0, Math.PI]} />
      </mesh>
      {shutters &&
        [-1, 1].map((s) => <TBox key={s} size={[w / 2 + 0.05, rect, 0.05]} mat="cushion" position={[s * (w * 0.75 + 0.1), -w / 4, 0.04]} />)}
    </group>
  );
}

/** Wooden window opening with open leaves (Thai, Vietnamese, Balinese) or a propped awning (bahay kubo). */
function TimberWindow({ p, w, h }: { p: HouseParams; w: number; h: number }) {
  const frame: MaterialName = "timber";
  if (p.style === "filipino") {
    return (
      <group>
        <TBox size={[w, h, 0.03]} mat="glass" position={[0, 0, 0.05]} cast={false} />
        {[-1, 1].map((s) => (
          <TBox key={s} size={[0.1, h + 0.1, 0.12]} mat="bamboo" position={[(s * (w + 0.1)) / 2, 0, 0.06]} />
        ))}
        <TBox size={[w + 0.3, 0.1, 0.12]} mat="bamboo" position={[0, -h / 2 - 0.05, 0.06]} />
        <group position={[0, h / 2 + 0.05, 0.08]} rotation={[-1.0, 0, 0]}>
          <TBox size={[w + 0.25, 0.06, h * 0.95]} mat="thatch" position={[0, 0, h * 0.47]} />
        </group>
        {[-1, 1].map((s) => (
          <TBox key={`p${s}`} size={[0.04, 0.04, h * 0.95]} mat="bamboo" position={[s * (w / 2), h / 2 - 0.38 * h, 0.5 * h]} rotation={[0.55, 0, 0]} cast={false} />
        ))}
      </group>
    );
  }
  const leaf: MaterialName = p.style === "balinese" ? "timber" : "teak";
  return (
    <group>
      <TBox size={[w, h, 0.03]} mat="glass" position={[0, 0, 0.05]} cast={false} />
      {Array.from({ length: 3 }).map((_, i) => (
        <TBox key={i} size={[0.04, h, 0.05]} mat={frame} position={[-w / 2 + (w * (i + 1)) / 4, 0, 0.09]} cast={false} />
      ))}
      <TBox size={[w + 0.3, 0.14, 0.18]} mat={frame} position={[0, h / 2 + 0.07, 0.07]} />
      <TBox size={[w + 0.3, 0.12, 0.22]} mat={frame} position={[0, -h / 2 - 0.06, 0.08]} />
      {[-1, 1].map((s) => (
        <TBox key={s} size={[0.12, h, 0.16]} mat={frame} position={[(s * (w + 0.12)) / 2, 0, 0.07]} />
      ))}
      {[-1, 1].map((s) => (
        <group key={`l${s}`} position={[s * (w / 2 + 0.14), 0, 0.12]} rotation={[0, s * -0.35, 0]}>
          <TBox size={[w / 2, h, 0.05]} mat={leaf} position={[s * (w / 4), 0, 0]} />
          {p.style === "balinese" && <TBox size={[w / 2 - 0.12, 0.05, 0.06]} mat="gold" position={[s * (w / 4), 0, 0.02]} cast={false} />}
        </group>
      ))}
    </group>
  );
}

function Window({ p, x, y, w: ow, h: oh }: { p: HouseParams; x: number; y: number; w?: number; h?: number }) {
  const [dw, dh] = WINDOW_SIZE[p.style];
  const w = ow ?? dw;
  const h = oh ?? dh;
  const flat = isFlat(p);
  if (isSoutheastAsian(p.style)) {
    return (
      <group position={[x, y, 0]}>
        <TimberWindow p={p} w={w} h={h} />
      </group>
    );
  }
  if (p.style === "indian") {
    return (
      <group position={[x, y, 0]}>
        <ArchWindow w={w} h={Math.max(h, w * 0.8)} shutters={false} />
      </group>
    );
  }
  if (isEastAsian(p.style)) {
    return (
      <group position={[x, y, 0]}>
        <PaperPanel w={w} h={h} />
      </group>
    );
  }
  if (p.style === "mediterranean") {
    return (
      <group position={[x, y, 0]}>
        <ArchWindow w={w} h={h} shutters={p.shutters} />
        <TBox size={[w + 0.3, 0.07, 0.24]} mat="trim" position={[0, -h / 2 - FRAME - 0.035, 0.1]} />
      </group>
    );
  }
  const frame: MaterialName = flat ? "metal" : p.style === "tudor" ? "timber" : "trim";
  const mv = flat ? Math.max(0, Math.round(w / 0.9) - 1) : p.style === "tudor" ? 2 : 1;
  const mh = p.style === "colonial" ? 2 : p.style === "cabin" || p.style === "victorian" ? 1 : p.style === "tudor" ? 3 : 0;
  return (
    <group position={[x, y, 0]}>
      <Glazing w={w} h={h} frame={frame} mullionsV={mv} mullionsH={mh} />
      <TBox size={[w + 0.3, 0.07, 0.26]} mat={flat ? "slab" : frame} position={[0, -h / 2 - FRAME - 0.035, 0.1]} />
      {p.style === "victorian" && (
        <group position={[0, h / 2 + 0.2, 0.08]}>
          <TBox size={[w + 0.45, 0.14, 0.16]} mat="trim" />
          <TBox size={[w + 0.3, 0.16, 0.1]} mat="cushion" position={[0, -0.1, 0]} cast={false} />
        </group>
      )}
      {p.shutters &&
        [-1, 1].map((s) => <TBox key={s} size={[0.48, h + 0.1, 0.05]} mat="cushion" position={[s * (w / 2 + 0.36), 0, 0.04]} />)}
    </group>
  );
}

function Door({ p, x, glass }: { p: HouseParams; x: number; glass?: boolean }) {
  const { m } = useMats();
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
  if (isEastAsian(p.style)) {
    const dw = 1.7, dh = 2.15;
    const solid = 0.5;
    return (
      <group position={[x, 0, 0]}>
        <group position={[0, solid + (dh - solid) / 2, 0]}>
          <PaperPanel w={dw} h={dh - solid} divide={p.style === "japanese" ? 2 : 2} />
        </group>
        <TBox size={[dw, solid, 0.08]} mat={p.style === "chinese" ? "lacquer" : "timber"} position={[0, solid / 2, 0.06]} />
        {p.style === "chinese" &&
          [-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.18, 1.1, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.08, 0.015, 8, 20]} />
              <meshStandardMaterial color="#c9a14a" metalness={0.9} roughness={0.25} />
            </mesh>
          ))}
      </group>
    );
  }
  if (isSoutheastAsian(p.style)) {
    const dw = p.style === "filipino" ? 0.95 : 1.4, dh = p.style === "filipino" ? 2.0 : 2.3;
    const leaf: MaterialName = p.style === "filipino" ? "bamboo" : p.style === "balinese" ? "door" : "teak";
    return (
      <group position={[x, 0, 0]}>
        {[-1, 1].map((s) => (
          <group key={s}>
            <TBox size={[dw / 2 - 0.02, dh, 0.08]} mat={leaf} position={[(s * dw) / 4, dh / 2, 0.05]} />
            {[0.5, 1.3, 1.95].map((py) => (
              <TBox key={py} size={[dw / 2 - 0.18, 0.4, 0.03]} mat={p.style === "balinese" ? "gold" : "timber"} position={[(s * dw) / 4, py, 0.1]} cast={false} />
            ))}
          </group>
        ))}
        <TBox size={[dw + 0.36, 0.2, 0.18]} mat="timber" position={[0, dh + 0.1, 0.07]} />
        {[-1, 1].map((s) => (
          <TBox key={`j${s}`} size={[0.16, dh, 0.18]} mat={p.style === "balinese" ? "cutStone" : "timber"} position={[(s * (dw + 0.16)) / 2, dh / 2, 0.07]} />
        ))}
        {p.style === "balinese" && <TBox size={[dw + 0.6, 0.5, 0.22]} mat="cutStone" position={[0, dh + 0.45, 0.08]} />}
      </group>
    );
  }
  if (p.style === "mediterranean" || p.style === "indian") {
    const indian = p.style === "indian";
    const dw = indian ? 1.6 : 1.3, dh = indian ? 2.7 : 2.5;
    const frame: MaterialName = indian ? "trim" : "cutStone";
    return (
      <group position={[x, 0, 0]}>
        <TBox size={[dw, dh - dw / 2, 0.08]} mat="door" position={[0, (dh - dw / 2) / 2, 0.04]} />
        <mesh position={[0, dh - dw / 2, 0.081]} material={m.door}>
          <circleGeometry args={[dw / 2, 24, 0, Math.PI]} />
        </mesh>
        <mesh position={[0, dh - dw / 2, 0.1]} material={m[frame]}>
          <ringGeometry args={[dw / 2, dw / 2 + 0.2, 24, 1, 0, Math.PI]} />
        </mesh>
        {[-1, 1].map((s) => (
          <TBox key={s} size={[0.2, dh - dw / 2, 0.12]} mat={frame} position={[(s * (dw + 0.2)) / 2, (dh - dw / 2) / 2, 0.06]} />
        ))}
        <mesh position={[dw * 0.3, 1.1, 0.12]} material={m.iron}>
          <torusGeometry args={[0.07, 0.012, 8, 20]} />
        </mesh>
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
                if (o.kind === "window") return <Window key={i} p={p} x={o.t} y={base + p.floorHeight * 0.52} w={o.w} h={o.h} />;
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
  const asian = isEastAsian(p.style);
  if (p.garden) {
    const z = D / 2 + 1.0 + frontOffset;
    if (!asian) {
      for (let x = -W / 2 + 0.5; x < W / 2 - 0.3; x += 0.75) {
        if (Math.abs(x - doorT) < 1.3) continue;
        out.push({ kind: Math.round(x / 0.75) % 3 === 0 ? "flowers" : "bush", x, z, s: 0.9, y: 0.12 });
      }
    }
    if (asian) {
      out.push({ kind: "maple", x: W / 2 + 3.5, z: -D / 2 + 0.5, s: 0.9 });
      out.push({ kind: "maple", x: -W / 2 - 2.5, z: D / 2 + frontOffset + 1.5, s: 0.75 });
      out.push({ kind: "round", x: p.garage ? -W / 2 - 7 : -W / 2 - 3, z: -D / 2 - 2, s: 0.9 });
      for (const [bx, bz] of [
        [doorT - 1.6, z + 0.4],
        [doorT + 1.6, z + 0.4],
        [W / 2 + 1.2, D / 2 + frontOffset + 5.5],
      ])
        out.push({ kind: "bush", x: bx, z: bz, s: 0.8 });
    } else if (isSoutheastAsian(p.style)) {
      out.push({ kind: "palm", x: -W / 2 - 2.5, z: D / 2 + frontOffset + 1, s: 1 });
      out.push({ kind: "palm", x: W / 2 + 2.8, z: -D / 2 + 0.5, s: 1.15 });
      out.push({ kind: "palm", x: W / 2 + 6, z: -D / 2 - 3, s: 0.9 });
      out.push({ kind: "round", x: W / 2 + 2, z: D / 2 + frontOffset + 4.5, s: 0.7 });
      for (const [bx, bz] of [
        [-W / 2 - 1, D / 2 + 0.8],
        [W / 2 + 1, D / 2 + 0.8],
        [-W / 2 - 1.2, -D / 2 - 1],
      ])
        out.push({ kind: "bush", x: bx, z: bz, s: 1 });
    } else if (p.style === "indian") {
      out.push({ kind: "round", x: -W / 2 - 3, z: -D / 2 - 1.5, s: 1.1 });
      out.push({ kind: "palm", x: W / 2 + 3, z: -D / 2 - 1, s: 1 });
      for (const s of [-1, 1]) out.push({ kind: "flowers", x: doorT + s * 2.2, z: D / 2 + frontOffset + 0.9, s: 0.9, y: 0.1 });
    } else if (p.style === "mediterranean") {
      out.push({ kind: "cypress", x: -W / 2 - 1.6, z: D / 2 + 1.5, s: 1 });
      out.push({ kind: "cypress", x: W / 2 + 1.8, z: -D / 2 + 0.5, s: 1 });
      out.push({ kind: "cypress", x: W / 2 + 4.5, z: -D / 2 - 1.5, s: 1.1 });
      out.push({ kind: "cypress", x: -W / 2 - 4, z: -D / 2 - 2, s: 0.95 });
      for (const s of [-1, 1]) out.push({ kind: "flowers", x: doorT + s * 1.1, z: D / 2 + frontOffset + 0.9, s: 0.7, y: 0.55 });
    } else {
      out.push({ kind: "round", x: p.garage ? -W / 2 - 7 : -W / 2 - 3, z: -D / 2 - 2, s: 1.1 });
      out.push({ kind: "round", x: W / 2 + (p.pool ? 9.5 : 3), z: -D / 2 - 3, s: 1 });
      out.push({ kind: "bush", x: W / 2 + 1.5, z: D / 2 + 1.2, s: 1.1 });
      out.push({ kind: "bush", x: p.garage ? -W / 2 - 4.8 : -W / 2 - 1.2, z: D / 2 + 1.2, s: 1.1 });
    }
  }
  if (p.extras.includes("fruit-trees")) {
    for (const [fx, fz] of [
      [-W / 2 - 6, -D / 2 - 5],
      [-W / 2 - 3, -D / 2 - 7],
      [W / 2 + 6, -D / 2 - 9],
    ])
      out.push({ kind: "round", x: fx, z: fz, s: 0.75 });
  }
  if (p.extras.includes("flowers") && !p.garden) {
    for (let x = -W / 2 + 0.5; x < W / 2 - 0.3; x += 0.75) {
      if (Math.abs(x - doorT) < 1.3) continue;
      out.push({ kind: "flowers", x, z: D / 2 + 1.0 + frontOffset, s: 0.9, y: 0.05 });
    }
  }
  if (p.era === "historic") {
    // Overgrown planting hugging the walls of an old house.
    for (let z = -D / 2 + 0.6; z < D / 2; z += 1.1) out.push({ kind: "bush", x: W / 2 + 0.6 + platformMargin(p), z, s: 1.2 });
    for (let x = -W / 2 + 0.6; x < W / 2; x += 1.3) out.push({ kind: "bush", x, z: -D / 2 - 0.6 - platformMargin(p), s: 1.3 });
  }
  if (p.privacyHedge) {
    for (let x = -W / 2 - 8; x <= W / 2 + 8; x += 0.8) out.push({ kind: "bush", x, z: -D / 2 - 9.5, s: 1.6 });
  }
  return out;
}

function frontDepth(p: HouseParams) {
  if (isStilted(p.style)) return stiltFrontDepth(p);
  if (platformMargin(p) > 0) return platformMargin(p);
  if (p.style === "mediterranean" || p.style === "victorian") return 2.6;
  return p.balcony && p.floors === 1 ? 2.2 : 0;
}

export function House({ p }: { p: HouseParams }) {
  const H = p.floors * p.floorHeight;
  const { openings } = useMemo(() => layoutOpenings(p), [p]);
  const frontDoor = openings.find((o) => o.face === "front" && o.kind === "door");
  const balconyDoor = openings.find((o) => o.kind === "balcony-door");
  const doorT = frontDoor?.t ?? 0;
  const frontOffset = frontDepth(p);
  const wallMat: MaterialName = p.modernPanels ? "panel" : p.style === "tudor" && p.wallTexture === "stucco" ? "plaster" : "wall";
  const plants = useMemo(() => plantsFor(p, doorT, frontOffset), [p, doorT, frontOffset]);
  const asian = isEastAsian(p.style);
  const classicTrim = p.style === "colonial" || p.style === "cabin" || p.style === "victorian";
  const sea = isSoutheastAsian(p.style);
  const ownPorch = asian || sea || p.style === "victorian" || p.style === "mediterranean";
  const showBalcony = p.balcony && !(ownPorch && p.floors === 1) && p.style !== "mediterranean" && p.style !== "indian";
  const entryEdge = isStilted(p.style) ? stiltFront(p) : platformMargin(p);
  const chimneyMat: MaterialName = p.style === "cabin" ? "stone" : "brick";

  return (
    <group>
      <Platform p={p} doorT={doorT} />
      <StiltBase p={p} doorT={doorT} />
      <group position={[0, p.base, 0]}>
        <TBox size={[p.width, H, p.depth]} mat={wallMat} position={[0, H / 2, 0]} />
        {classicTrim && (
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
        {p.style === "mediterranean" && (
          <TBox size={[p.width + 0.1, 0.4, p.depth + 0.1]} mat="cutStone" position={[0, 0.2, 0]} />
        )}
        {p.style === "minimalist" &&
          Array.from({ length: p.floors - 1 }).map((_, i) => (
            <TBox key={i} size={[p.width + 0.3, 0.3, p.depth + 0.3]} mat="slab" position={[0, (i + 1) * p.floorHeight, 0]} />
          ))}

        {asian && <AsianShell p={p} openings={openings} />}
        {p.style === "thai" && <ThaiShell p={p} doorT={doorT} />}
        {p.style === "vietnamese" && <VietnameseShell p={p} />}
        {p.style === "filipino" && <FilipinoShell p={p} doorT={doorT} />}
        {p.style === "balinese" && <BalineseShell p={p} />}
        {p.style === "indian" && <IndianShell p={p} openings={openings} />}
        {p.style === "tudor" && <TudorShell p={p} />}
        <Openings p={p} openings={openings} />

        {p.style === "modern" && <ModernShell p={p} frontDoorT={doorT} />}
        {p.roof === "shed" && <ShedRoof p={p} wallMat={wallMat} />}
        {(p.roof === "gable" || p.roof === "aframe") && <PitchedRoof p={p} wallMat={wallMat} />}
        {(p.roof === "hip" || p.roof === "curved-hip") && (
          <group position={[0, H, 0]}>
            <HipRoof p={p} />
          </group>
        )}
        {asian && Array.from({ length: p.floors - 1 }).map((_, i) => <SkirtRoof key={i} p={p} y={(i + 1) * p.floorHeight} />)}
        {p.roof === "flat" && p.style !== "modern" && p.style !== "indian" && <TBox size={[p.width + 2, 0.4, p.depth + 2]} mat="slab" position={[0, H + 0.2, 0]} />}

        {p.chimney && (
          <group position={[p.width / 2 - 1.4, 0, -p.depth / 4]}>
            <TBox size={[1, p.roofHeight + 1.6, 1]} mat={chimneyMat} position={[0, H + (p.roofHeight + 1.6) / 2, 0]} />
            {p.style === "tudor" &&
              [-0.22, 0.22].map((x) => (
                <mesh key={x} position={[x, H + p.roofHeight + 1.85, 0]}>
                  <cylinderGeometry args={[0.14, 0.17, 0.5, 12]} />
                  <meshStandardMaterial color="#9c5a3c" roughness={0.9} />
                </mesh>
              ))}
          </group>
        )}

        {p.style === "victorian" && (
          <VictorianShell p={p} doorT={doorT} Glass={({ w, h }) => <Glazing w={w} h={h} frame="trim" mullionsH={1} />} />
        )}
        {p.style === "mediterranean" && <MediterraneanShell p={p} doorT={doorT} openings={openings} />}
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
        {showBalcony && <Balcony p={p} x={balconyDoor?.t ?? doorT} />}
      </group>

      {/* Front path */}
      <TBox size={[1.6, 0.05, 7]} mat="paving" position={[doorT, 0.025, p.depth / 2 + frontOffset + 4.3]} cast={false} />

      {p.garage && <Garage p={p} />}
      {p.pool && <Pool p={p} />}
      {p.office && <Office p={p} />}
      {p.patio && <Patio p={p} />}
      {p.firepit && <FirePit p={p} />}
      {p.garden && !asian && !p.lowMaintenance && (
        <TBox size={[p.width - 0.4, 0.12, 0.9]} mat="soil" position={[0, 0.06, p.depth / 2 + 1 + frontOffset]} cast={false} />
      )}
      {p.garden && !asian && p.lowMaintenance && (
        <GravelGarden position={[p.width / 2 - 2.4, 0, p.depth / 2 + frontOffset + 3.2]} w={4.2} d={3} />
      )}
      {(sea || p.style === "indian") &&
        [-1, 1].map((s) => <Pot key={`pot${s}`} position={[doorT + s * 1.3, 0, p.depth / 2 + frontOffset + 0.6]} />)}
      {p.style === "balinese" && <SplitGate x={doorT} z={p.depth / 2 + frontOffset + 7.4} />}
      <Extras p={p} doorT={doorT} frontOffset={frontOffset} entryEdge={entryEdge} />
      {p.garden && asian && (
        <group>
          <GravelGarden position={[p.width / 2 - 2.4, 0, p.depth / 2 + frontOffset + 3.2]} w={4.2} d={3} />
          <StoneLantern position={[doorT + 1.5, 0, p.depth / 2 + frontOffset + 1.2]} />
          {p.style === "hanok" && <OnggiJars position={[-p.width / 2 - 2.2, 0, p.depth / 2 - 1]} />}
          {p.style === "japanese" &&
            [0, 1, 2, 3].map((i) => (
              <mesh key={i} position={[doorT + (i % 2 ? 0.25 : -0.25), 0.05, p.depth / 2 + frontOffset + 1.4 + i * 0.75]} rotation={[-Math.PI / 2, 0, i]}>
                <circleGeometry args={[0.32, 9]} />
                <meshStandardMaterial color="#8e8a82" roughness={1} />
              </mesh>
            ))}
        </group>
      )}
      {p.garden && p.style === "mediterranean" &&
        [-1, 1].map((s) => <Pot key={s} position={[doorT + s * 1.1, 0, p.depth / 2 + frontOffset + 0.9]} />)}
      {(p.style === "victorian" || p.style === "colonial") && p.setting !== "city" && (
        <PicketFence z={p.depth / 2 + frontOffset + 7.6} from={-p.width / 2 - 2} to={p.width / 2 + 2} gapX={doorT} />
      )}
      {plants.length > 0 && <Vegetation items={plants} seed={3} />}
    </group>
  );
}
