"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls, Sky } from "@react-three/drei";
import type { HouseParams } from "@/lib/house-params";
import { House } from "./House";
import { FOG, Surroundings } from "./Surroundings";

export default function HouseScene({ params }: { params: HouseParams }) {
  const H = params.floors * params.floorHeight;
  const dist = Math.max(params.width, params.depth) + 14;
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [dist * 0.85, H + 7, dist], fov: 45, near: 0.1, far: 600 }}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
    >
      <color attach="background" args={[FOG[params.setting]]} />
      <fog attach="fog" args={[FOG[params.setting], 70, 220]} />
      <Sky distance={450000} sunPosition={[80, 45, 60]} turbidity={params.setting === "city" ? 8 : 3} rayleigh={1.2} />
      <hemisphereLight args={["#e3eeff", "#6b5a3e", 0.8]} />
      <ambientLight intensity={0.15} />
      <directionalLight
        position={[22, 30, 16]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-far={90}
      />
      <Surroundings p={params} />
      <House p={params} />
      <OrbitControls
        makeDefault
        target={[0, H / 2, 0]}
        enableDamping
        minDistance={6}
        maxDistance={80}
        maxPolarAngle={Math.PI / 2.08}
      />
    </Canvas>
  );
}
