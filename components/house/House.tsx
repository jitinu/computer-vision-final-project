"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { HouseParams } from "@/lib/house-params";
import { makeGarageDoorTexture, makeWallTexture } from "@/lib/textures";
import { Bush, RoundTree } from "./Nature";
import { layoutOpenings, WINDOW_SIZE, type Face, type Opening } from "./layout";

const GLASS = "#9cc3d9";

function useWallMaterial(p: HouseParams, repeatX: number, repeatY: number) {
  const mat = useMemo(() => {
    const tex = makeWallTexture(p.wallTexture, p.colors.wall);
    tex.repeat.set(repeatX, repeatY);
    return new THREE.MeshStandardMaterial({ map: tex, roughness: p.wallTexture === "stucco" ? 0.95 : 0.85 });
  }, [p.wallTexture, p.colors.wall, repeatX, repeatY]);
  useEffect(() => () => {
    mat.map?.dispose();
    mat.dispose();
  }, [mat]);
  return mat;
}

function prism(points: [number, number][], length: number) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false });
  geo.translate(0, 0, -length / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function faceTransform(p: HouseParams, face: Face): { position: [number, number, number]; rotY: number } {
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

function Window({ p, x, y }: { p: HouseParams; x: number; y: number }) {
  const [w, h] = WINDOW_SIZE[p.style];
  const frame = p.style === "modern" ? "#2a2a2a" : p.colors.trim;
  return (
    <group position={[x, y, 0.07]}>
      <mesh castShadow>
        <boxGeometry args={[w + 0.18, h + 0.18, 0.1]} />
        <meshStandardMaterial color={frame} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.04]}>
        <boxGeometry args={[w, h, 0.04]} />
        <meshStandardMaterial color={GLASS} metalness={0.4} roughness={0.08} emissive="#1d3b52" emissiveIntensity={0.25} />
      </mesh>
      {(p.style === "colonial" || p.style === "cabin") && (
        <>
          <mesh position={[0, 0, 0.07]}>
            <boxGeometry args={[0.05, h, 0.03]} />
            <meshStandardMaterial color={frame} />
          </mesh>
          <mesh position={[0, 0, 0.07]}>
            <boxGeometry args={[w, 0.05, 0.03]} />
            <meshStandardMaterial color={frame} />
          </mesh>
        </>
      )}
      <mesh position={[0, -h / 2 - 0.12, 0.08]} castShadow>
        <boxGeometry args={[w + 0.35, 0.08, 0.22]} />
        <meshStandardMaterial color={frame} roughness={0.6} />
      </mesh>
      {p.shutters &&
        [-1, 1].map((s) => (
          <mesh key={s} position={[s * (w / 2 + 0.38), 0, 0.02]} castShadow>
            <boxGeometry args={[0.45, h + 0.1, 0.06]} />
            <meshStandardMaterial color={p.colors.accent} roughness={0.7} />
          </mesh>
        ))}
    </group>
  );
}

function Door({ p, x, glass }: { p: HouseParams; x: number; glass?: boolean }) {
  const w = glass ? 1.3 : 1.05;
  const h = 2.2;
  return (
    <group position={[x, h / 2, 0.12]}>
      <mesh castShadow>
        <boxGeometry args={[w + 0.2, h + 0.15, 0.1]} />
        <meshStandardMaterial color={p.style === "modern" ? "#2a2a2a" : p.colors.trim} />
      </mesh>
      <mesh position={[0, -0.04, 0.05]}>
        <boxGeometry args={[w, h, 0.06]} />
        {glass ? (
          <meshStandardMaterial color={GLASS} metalness={0.4} roughness={0.08} emissive="#1d3b52" emissiveIntensity={0.25} />
        ) : (
          <meshStandardMaterial color={p.colors.door} roughness={0.55} />
        )}
      </mesh>
      {!glass && (
        <mesh position={[w * 0.36, 0, 0.11]}>
          <sphereGeometry args={[0.05, 12, 12]} />
          <meshStandardMaterial color="#c9a14a" metalness={0.8} roughness={0.3} />
        </mesh>
      )}
    </group>
  );
}

function Openings({ p, openings }: { p: HouseParams; openings: Opening[] }) {
  const byFace = (face: Face) => openings.filter((o) => o.face === face);
  return (
    <>
      {(["front", "back", "right", "left"] as Face[]).map((face) => {
        const { position, rotY } = faceTransform(p, face);
        return (
          <group key={face} position={position} rotation={[0, rotY, 0]}>
            {byFace(face).map((o, i) => {
              const base = o.floor * p.floorHeight;
              if (o.kind === "window") return <Window key={i} p={p} x={o.t} y={base + p.floorHeight * 0.55} />;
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

function Roof({ p, wallMat }: { p: HouseParams; wallMat: THREE.Material }) {
  const H = p.floors * p.floorHeight;
  const { width: w, depth: d, roofHeight: rh } = p;
  const roofMat = <meshStandardMaterial color={p.colors.roof} roughness={0.8} />;

  const gableWall = useMemo(() => {
    if (p.roof !== "gable" && p.roof !== "aframe") return null;
    const oh = p.roof === "aframe" ? 0.6 : 0.45;
    return prism([[-d / 2, 0], [d / 2, 0], [0, (rh * (d / 2)) / (d / 2 + oh)]], w);
  }, [p.roof, d, w, rh]);
  const shedWall = useMemo(() => (p.roof === "shed" ? prism([[-d / 2, 0], [d / 2, 0], [d / 2, rh]], w) : null), [p.roof, d, w, rh]);

  if (p.roof === "flat") {
    return (
      <group position={[0, H, 0]}>
        <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[w + 1, 0.3, d + 1]} />
          {roofMat}
        </mesh>
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[w - 0.4, 0.25, d - 0.4]} />
          <meshStandardMaterial color={p.colors.accent} roughness={0.9} />
        </mesh>
      </group>
    );
  }

  if (p.roof === "shed") {
    const oh = 0.5;
    const a = Math.atan2(rh, d);
    const len = (d + 2 * oh) / Math.cos(a);
    return (
      <group position={[0, H, 0]}>
        {shedWall && <mesh geometry={shedWall} material={wallMat} castShadow receiveShadow />}
        <mesh position={[0, rh / 2 + 0.12, 0]} rotation={[a, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[w + 0.8, 0.2, len]} />
          {roofMat}
        </mesh>
      </group>
    );
  }

  const oh = p.roof === "aframe" ? 0.6 : 0.45;
  const run = d / 2 + oh;
  const a = Math.atan2(rh, run);
  const slope = Math.hypot(run, rh);
  return (
    <group position={[0, H, 0]}>
      {gableWall && <mesh geometry={gableWall} material={wallMat} castShadow receiveShadow />}
      {[1, -1].map((s) => (
        <mesh key={s} position={[0, rh / 2 + 0.1, (s * run) / 2]} rotation={[s * a, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[w + 2 * oh, 0.2, slope + 0.1]} />
          {roofMat}
        </mesh>
      ))}
      <mesh position={[0, rh + 0.18, 0]} castShadow>
        <boxGeometry args={[w + 2 * oh + 0.05, 0.16, 0.3]} />
        <meshStandardMaterial color={p.colors.trim} roughness={0.7} />
      </mesh>
    </group>
  );
}

function Garage({ p }: { p: HouseParams }) {
  const gw = 4, gd = Math.min(6, p.depth), gh = 2.9;
  const x = -p.width / 2 - gw / 2;
  const z = p.depth / 2 - gd / 2;
  const wallMat = useWallMaterial(p, gw / 3, gh / 3);
  const doorTex = useMemo(() => makeGarageDoorTexture(p.colors.trim === "#111111" ? "#3a3a3a" : p.colors.trim), [p.colors.trim]);
  useEffect(() => () => doorTex.dispose(), [doorTex]);
  return (
    <group>
      <mesh position={[x, gh / 2, z]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[gw, gh, gd]} />
      </mesh>
      <mesh position={[x - 0.1, gh + 0.12, z]} castShadow>
        <boxGeometry args={[gw + 0.6, 0.24, gd + 0.5]} />
        <meshStandardMaterial color={p.colors.roof} roughness={0.8} />
      </mesh>
      <mesh position={[x, 1.2, p.depth / 2 + 0.04]}>
        <boxGeometry args={[3.1, 2.4, 0.06]} />
        <meshStandardMaterial map={doorTex} roughness={0.6} />
      </mesh>
      <mesh position={[x, 0.015, p.depth / 2 + 5]} receiveShadow>
        <boxGeometry args={[3.4, 0.03, 10]} />
        <meshStandardMaterial color="#a3a29d" roughness={1} />
      </mesh>
    </group>
  );
}

function Pool({ p }: { p: HouseParams }) {
  const x = p.width / 2 + 4.6;
  return (
    <group position={[x, 0, -0.5]}>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[5.6, 0.12, 8.6]} />
        <meshStandardMaterial color="#e6e1d6" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.125, 0]}>
        <boxGeometry args={[3.8, 0.04, 6.8]} />
        <meshStandardMaterial color="#38a3d1" metalness={0.2} roughness={0.05} emissive="#0e5a80" emissiveIntensity={0.35} />
      </mesh>
      {[-0.8, 0.8].map((dz) => (
        <mesh key={dz} position={[2.1 + 0.2, 0.3, dz * 2]} rotation={[0, 0, 0.15]} castShadow>
          <boxGeometry args={[0.6, 0.1, 1.7]} />
          <meshStandardMaterial color={p.colors.accent} />
        </mesh>
      ))}
    </group>
  );
}

function Garden({ p, frontOffset, doorT }: { p: HouseParams; frontOffset: number; doorT: number }) {
  const z = p.depth / 2 + 0.85 + frontOffset;
  const segs: [number, number][] = [
    [-p.width / 2 + 0.3, doorT - 1],
    [doorT + 1, p.width / 2 - 0.3],
  ];
  const flowers = ["#e85d75", "#f2c14e", "#ffffff", "#b77ee0"];
  const leftTreeX = p.garage ? -p.width / 2 - 4 - 2.6 : -p.width / 2 - 2.5;
  return (
    <group>
      {segs.map(([a, b], i) =>
        b - a > 0.4 ? (
          <group key={i}>
            <mesh position={[(a + b) / 2, 0.38, z]} castShadow>
              <boxGeometry args={[b - a, 0.75, 0.65]} />
              <meshStandardMaterial color="#3d7333" roughness={0.95} />
            </mesh>
            {Array.from({ length: Math.max(1, Math.floor((b - a) / 0.6)) }).map((_, k) => (
              <mesh key={k} position={[a + 0.3 + k * 0.6, 0.18, z + 0.6]} castShadow>
                <sphereGeometry args={[0.16, 10, 10]} />
                <meshStandardMaterial color={flowers[(k + i) % flowers.length]} roughness={0.7} />
              </mesh>
            ))}
          </group>
        ) : null,
      )}
      <RoundTree position={[p.width / 2 + 2.6, 0, p.depth / 2 + 3.6]} scale={1.1} />
      <RoundTree position={[leftTreeX, 0, p.depth / 2 + 3.2]} scale={0.95} color="#5d9a45" />
      <Bush position={[p.width / 2 + 1.2, 0.4, p.depth / 2 + 1.4]} />
      <Bush position={[-p.width / 2 + (p.garage ? -4.6 : -1.2), 0.4, p.depth / 2 + 1.4]} scale={0.8} color="#4a8a3a" />
    </group>
  );
}

function Office({ p }: { p: HouseParams }) {
  const wallMat = useWallMaterial(p, 1.1, 0.9);
  return (
    <group position={[-p.width / 2 + 1.9, 0, -p.depth / 2 - 6.2]}>
      <mesh position={[0, 1.35, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[3.6, 2.7, 3]} />
      </mesh>
      <mesh position={[0, 2.82, 0]} castShadow>
        <boxGeometry args={[4.1, 0.24, 3.5]} />
        <meshStandardMaterial color={p.colors.roof} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.35, 1.53]}>
        <boxGeometry args={[2.6, 1.7, 0.06]} />
        <meshStandardMaterial color="#ffe2b0" emissive="#ffcf7a" emissiveIntensity={0.55} roughness={0.2} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0.2, 0.02, 2.3 + i * 0.9]} receiveShadow>
          <cylinderGeometry args={[0.35, 0.35, 0.05, 16]} />
          <meshStandardMaterial color="#c9c2b5" />
        </mesh>
      ))}
    </group>
  );
}

function Patio({ p }: { p: HouseParams }) {
  return (
    <group position={[0, 0, -p.depth / 2 - 1.9]}>
      <mesh position={[0, 0.1, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.2, 0.2, 3.4]} />
        <meshStandardMaterial color="#a87b51" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.7, 0.7, 0.06, 24]} />
        <meshStandardMaterial color="#f4ede1" />
      </mesh>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.8, 8]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return (
          <mesh key={i} position={[Math.cos(ang) * 1.15, 0.5, Math.sin(ang) * 1.15]} castShadow>
            <boxGeometry args={[0.45, 0.6, 0.45]} />
            <meshStandardMaterial color={p.colors.accent} />
          </mesh>
        );
      })}
      <mesh position={[0, 2.3, 0]} castShadow>
        <coneGeometry args={[1.5, 0.5, 16]} />
        <meshStandardMaterial color={p.colors.accent} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 1.4, 6]} />
        <meshStandardMaterial color="#333" />
      </mesh>
    </group>
  );
}

function FirePit({ p }: { p: HouseParams }) {
  return (
    <group position={[p.width / 2 + 5, 0, p.depth / 2 + 7.5]}>
      <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.7, 0.22, 10, 20]} />
        <meshStandardMaterial color="#7d756c" roughness={1} />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <coneGeometry args={[0.35, 0.6, 8]} />
        <meshStandardMaterial color="#ff8a3d" emissive="#ff5a1f" emissiveIntensity={1.6} />
      </mesh>
      <pointLight position={[0, 0.9, 0]} color="#ff9a4d" intensity={6} distance={7} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.9, 0.25, 0]} castShadow>
          <boxGeometry args={[0.45, 0.5, 2]} />
          <meshStandardMaterial color="#8b6a45" />
        </mesh>
      ))}
    </group>
  );
}

function Balcony({ p, x }: { p: HouseParams; x: number }) {
  const glassRail = p.style === "modern" || p.style === "minimalist";
  const single = p.floors === 1;
  const y = single ? 0.35 : p.floorHeight;
  const bw = single ? p.width - 0.6 : 3.4;
  const bd = single ? 2.2 : 1.4;
  const cx = single ? 0 : x;
  const z = p.depth / 2 + bd / 2;
  const rail = p.style === "modern" ? "#2a2a2a" : p.colors.trim;
  const posts = Math.round(bw / 0.45);
  return (
    <group>
      <mesh position={[cx, y - 0.1, z]} castShadow receiveShadow>
        <boxGeometry args={[bw, single ? y + 0.1 : 0.2, bd]} />
        <meshStandardMaterial color={single ? "#a87b51" : p.colors.trim} roughness={0.8} />
      </mesh>
      {glassRail ? (
        <mesh position={[cx, y + 0.5, z + bd / 2 - 0.03]}>
          <boxGeometry args={[bw, 1, 0.04]} />
          <meshStandardMaterial color="#cfe6f2" transparent opacity={0.35} roughness={0.05} />
        </mesh>
      ) : (
        <>
          <mesh position={[cx, y + 0.95, z + bd / 2 - 0.05]} castShadow>
            <boxGeometry args={[bw, 0.08, 0.1]} />
            <meshStandardMaterial color={rail} />
          </mesh>
          {Array.from({ length: posts + 1 }).map((_, i) => {
            const px = cx - bw / 2 + (bw * i) / posts;
            if (single && Math.abs(px - x) < 0.8) return null;
            return (
              <mesh key={i} position={[px, y + 0.47, z + bd / 2 - 0.05]} castShadow>
                <boxGeometry args={[0.06, 0.95, 0.06]} />
                <meshStandardMaterial color={rail} />
              </mesh>
            );
          })}
        </>
      )}
    </group>
  );
}

export function House({ p }: { p: HouseParams }) {
  const H = p.floors * p.floorHeight;
  const wallMat = useWallMaterial(p, p.width / 3, H / 3);
  const { openings } = useMemo(() => layoutOpenings(p), [p]);
  const frontDoor = openings.find((o) => o.face === "front" && o.kind === "door");
  const balconyDoor = openings.find((o) => o.kind === "balcony-door");
  const doorT = frontDoor?.t ?? 0;
  const terrace = p.balcony && p.floors === 1;
  const frontOffset = terrace ? 2.2 : 0;

  return (
    <group>
      <mesh position={[0, H / 2, 0]} material={wallMat} castShadow receiveShadow>
        <boxGeometry args={[p.width, H, p.depth]} />
      </mesh>
      <mesh position={[0, 0.18, 0]} receiveShadow>
        <boxGeometry args={[p.width + 0.22, 0.36, p.depth + 0.22]} />
        <meshStandardMaterial color="#8d8a84" roughness={1} />
      </mesh>
      {Array.from({ length: p.floors - 1 }).map((_, i) => (
        <mesh key={i} position={[0, (i + 1) * p.floorHeight, 0]}>
          <boxGeometry args={[p.width + 0.08, 0.14, p.depth + 0.08]} />
          <meshStandardMaterial color={p.colors.trim} roughness={0.7} />
        </mesh>
      ))}
      <Openings p={p} openings={openings} />
      <Roof p={p} wallMat={wallMat} />
      {p.chimney && (
        <mesh position={[p.width / 2 - 1.3, H + (p.roofHeight + 1) / 2, -p.depth / 4]} castShadow>
          <boxGeometry args={[0.9, p.roofHeight + 1, 0.9]} />
          <meshStandardMaterial color={p.style === "colonial" ? "#8c4a3a" : "#857b70"} roughness={1} />
        </mesh>
      )}

      {/* Front step and path */}
      <mesh position={[doorT, 0.08, p.depth / 2 + frontOffset + 0.5]} receiveShadow castShadow>
        <boxGeometry args={[1.8, 0.16, 1]} />
        <meshStandardMaterial color="#b9b3a8" />
      </mesh>
      <mesh position={[doorT, 0.012, p.depth / 2 + frontOffset + 5]} receiveShadow>
        <boxGeometry args={[1.3, 0.025, 8]} />
        <meshStandardMaterial color="#cfc8ba" roughness={1} />
      </mesh>

      {p.garage && <Garage p={p} />}
      {p.pool && <Pool p={p} />}
      {p.garden && <Garden p={p} frontOffset={frontOffset} doorT={doorT} />}
      {p.office && <Office p={p} />}
      {p.patio && <Patio p={p} />}
      {p.firepit && <FirePit p={p} />}
      {p.balcony && <Balcony p={p} x={balconyDoor?.t ?? doorT} />}
      {p.privacyHedge && (
        <mesh position={[0, 0.9, -p.depth / 2 - 9.5]} castShadow>
          <boxGeometry args={[p.width + 16, 1.8, 0.9]} />
          <meshStandardMaterial color="#2f5f2c" roughness={1} />
        </mesh>
      )}
    </group>
  );
}

