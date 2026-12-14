"use client";

import { ContactShadows, Environment, Loader, OrbitControls, useTexture } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { GroundedSkybox } from "three/examples/jsm/objects/GroundedSkybox.js";
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { HouseParams } from "@/lib/house-params";
import { House } from "./House";
import { MaterialsProvider } from "./materials";
import { Surroundings } from "./Surroundings";
import { HouseInterior } from "./interior/Interior";
import { planInterior } from "./interior/plan";
import { Walker, type WalkInput, type WalkState } from "./walk/Walker";
import { WalkHud } from "./walk/WalkHud";

const ENV_ROTATION: Record<HouseParams["setting"], number> = { beach: 2.0, forest: 0, city: 1.2, suburb: 2.2, countryside: 1.0 };

/** Sharp photographic backdrop: a high-res panorama projected onto a dome with a flat floor. */
function Backdrop({ setting, rotation }: { setting: HouseParams["setting"]; rotation: number }) {
  const tex = useTexture(`/hdri/${setting}-bg.jpg`);
  const sky = useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.anisotropy = 8;
    const height = 7;
    const s = new GroundedSkybox(tex, height, 220, 128);
    s.position.y = height - 0.03;
    const mat = s.material as THREE.MeshBasicMaterial;
    mat.envMapRotation.set(0, rotation, 0);
    mat.color.setScalar(1.15);
    return s;
  }, [tex, rotation]);
  useEffect(() => () => sky.geometry.dispose(), [sky]);
  return <primitive object={sky} />;
}

const KEYS: Record<string, keyof WalkInput> = {
  KeyW: "forward",
  ArrowUp: "forward",
  KeyS: "back",
  ArrowDown: "back",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  ShiftLeft: "run",
  ShiftRight: "run",
};

export default function HouseScene({ params }: { params: HouseParams }) {
  const H = params.floors * params.floorHeight;
  const span = Math.max(params.width + (params.garage ? 4 : 0) + (params.pool ? 6 : 0), params.depth) + 8;
  const rot = ENV_ROTATION[params.setting];
  const plan = useMemo(() => planInterior(params), [params]);
  const [walk, setWalk] = useState(false);
  const [inside, setInside] = useState(false);
  const [firstPerson, setFirstPerson] = useState(false);
  const [fade, setFade] = useState(false);
  const input = useRef<WalkInput>({ forward: false, back: false, left: false, right: false, run: false });
  const walkState = useRef<WalkState>({ pos: new THREE.Vector3(), facing: 0, camYaw: 0, camPitch: 0.2, level: 0, moving: false, running: false });
  const wrap = useRef<HTMLDivElement>(null);

  const go = useCallback((to: "inside" | "outside") => {
    setFade(true);
    setTimeout(() => {
      setInside(to === "inside");
      setTimeout(() => setFade(false), 120);
    }, 280);
  }, []);

  useEffect(() => {
    if (!walk) return;
    const set = (e: KeyboardEvent, v: boolean) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      const k = KEYS[e.code];
      if (k) {
        input.current[k] = v;
        e.preventDefault();
      }
      if (v && e.code === "KeyV") setFirstPerson((f) => !f);
      if (v && e.code === "Escape") setWalk(false);
    };
    const down = (e: KeyboardEvent) => set(e, true);
    const up = (e: KeyboardEvent) => set(e, false);
    const blur = () => Object.keys(input.current).forEach((k) => (input.current[k as keyof WalkInput] = false));
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    wrap.current?.focus();
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      blur();
    };
  }, [walk]);

  const startWalk = (startInside: boolean) => {
    setInside(startInside);
    setFirstPerson(false);
    setWalk(true);
  };
  const stopWalk = () => {
    setWalk(false);
    setInside(false);
  };

  return (
    <div ref={wrap} tabIndex={-1} className="relative h-full w-full outline-none">
      <Canvas
        shadows="soft"
        frameloop="demand"
        dpr={[1, 1.5]}
        camera={{ position: [params.width / 2 + 9 + span * 0.1, 2.3, params.depth / 2 + 13 + span * 0.12], fov: 42, near: 0.1, far: 1000 }}
        gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          <Environment
            files={`/hdri/${params.setting}.hdr`}
            environmentIntensity={inside ? 0.55 : 1}
            environmentRotation={[0, rot, 0]}
          />
          <Backdrop setting={params.setting} rotation={rot} />
          <MaterialsProvider p={params}>
            <Surroundings p={params} />
            <House p={params} hideBuilding={walk && inside} />
            {walk && inside && <HouseInterior p={params} plan={plan} />}
          </MaterialsProvider>
          {!(walk && inside) && <ContactShadows position={[0, 0.09, 0]} scale={span * 1.6} opacity={0.35} blur={2.5} far={6} resolution={1024} />}
          {walk && <Walker p={params} plan={plan} inside={inside} firstPerson={firstPerson} input={input} onDoor={go} stateRef={walkState} />}
        </Suspense>
        <directionalLight
          position={[20, 30, 30]}
          intensity={3.4}
          color="#fff4e5"
          castShadow
          shadow-mapSize={[4096, 4096]}
          shadow-bias={-0.0002}
          shadow-normalBias={0.03}
          shadow-camera-left={-32}
          shadow-camera-right={32}
          shadow-camera-top={32}
          shadow-camera-bottom={-32}
          shadow-camera-far={110}
        />
        {!walk && (
          <OrbitControls
            makeDefault
            target={[params.width * 0.08, H * 0.5, 0]}
            enableDamping
            minDistance={6}
            maxDistance={60}
            maxPolarAngle={Math.PI / 2.05}
          />
        )}
        <EffectComposer multisampling={4} enableNormalPass={false}>
          <N8AO aoRadius={walk && inside ? 0.6 : 1.2} intensity={walk && inside ? 1.6 : 2.2} distanceFalloff={0.8} quality="medium" halfRes />
          <Bloom luminanceThreshold={1.1} intensity={0.35} mipmapBlur />
          <Vignette offset={0.3} darkness={0.45} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Canvas>
      <WalkHud
        walk={walk}
        inside={inside}
        firstPerson={firstPerson}
        floors={plan.levels}
        input={input}
        onStart={startWalk}
        onStop={stopWalk}
        onToggleView={() => setFirstPerson((f) => !f)}
        onDoor={() => go(inside ? "outside" : "inside")}
      />
      <div className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-300 ${fade ? "opacity-100" : "opacity-0"}`} />
      <Loader />
    </div>
  );
}
