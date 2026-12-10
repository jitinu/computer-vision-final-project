"use client";

import { ContactShadows, Environment, Loader, OrbitControls, useTexture } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { GroundedSkybox } from "three/examples/jsm/objects/GroundedSkybox.js";
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Suspense, useEffect, useMemo } from "react";
import type { HouseParams } from "@/lib/house-params";
import { House } from "./House";
import { MaterialsProvider } from "./materials";
import { Surroundings } from "./Surroundings";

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

export default function HouseScene({ params }: { params: HouseParams }) {
  const H = params.floors * params.floorHeight;
  const span = Math.max(params.width + (params.garage ? 4 : 0) + (params.pool ? 6 : 0), params.depth) + 8;
  const rot = ENV_ROTATION[params.setting];
  return (
    <div className="relative h-full w-full">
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
            environmentIntensity={1}
            environmentRotation={[0, rot, 0]}
          />
          <Backdrop setting={params.setting} rotation={rot} />
          <MaterialsProvider p={params}>
            <Surroundings p={params} />
            <House p={params} />
          </MaterialsProvider>
          <ContactShadows position={[0, 0.09, 0]} scale={span * 1.6} opacity={0.35} blur={2.5} far={6} resolution={1024} />
        </Suspense>
        <directionalLight
          position={[20, 30, 30]}
          intensity={3.4}
          color="#fff4e5"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0002}
          shadow-normalBias={0.03}
          shadow-camera-left={-32}
          shadow-camera-right={32}
          shadow-camera-top={32}
          shadow-camera-bottom={-32}
          shadow-camera-far={110}
        />
        <OrbitControls
          makeDefault
          target={[params.width * 0.08, H * 0.5, 0]}
          enableDamping
          minDistance={6}
          maxDistance={60}
          maxPolarAngle={Math.PI / 2.05}
        />
        <EffectComposer multisampling={4} enableNormalPass={false}>
          <N8AO aoRadius={1.2} intensity={2.2} distanceFalloff={0.8} quality="medium" halfRes />
          <Bloom luminanceThreshold={1.1} intensity={0.35} mipmapBlur />
          <Vignette offset={0.3} darkness={0.45} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Canvas>
      <Loader />
    </div>
  );
}
