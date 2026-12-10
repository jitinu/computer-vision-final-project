"use client";

export function Conifer({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.22, 1.2, 8]} />
        <meshStandardMaterial color="#5a3d26" roughness={1} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 1.6 + i * 1.05, 0]} castShadow>
          <coneGeometry args={[1.5 - i * 0.38, 1.9, 9]} />
          <meshStandardMaterial color={i === 2 ? "#3f6b3a" : "#2f5a32"} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
}

export function RoundTree({ position, scale = 1, color = "#4f8a3e" }: { position: [number, number, number]; scale?: number; color?: string }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.2, 2, 8]} />
        <meshStandardMaterial color="#6b4a2f" roughness={1} />
      </mesh>
      <mesh position={[0, 2.6, 0]} castShadow>
        <icosahedronGeometry args={[1.25, 1]} />
        <meshStandardMaterial color={color} roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0.6, 2.2, 0.3]} castShadow>
        <icosahedronGeometry args={[0.8, 1]} />
        <meshStandardMaterial color={color} roughness={0.9} flatShading />
      </mesh>
    </group>
  );
}

export function Palm({ position, scale = 1, lean = 0.15 }: { position: [number, number, number]; scale?: number; lean?: number }) {
  const segments = 7;
  return (
    <group position={position} scale={scale}>
      {Array.from({ length: segments }).map((_, i) => (
        <mesh key={i} position={[i * i * lean * 0.05, 0.35 + i * 0.62, 0]} rotation={[0, 0, -i * lean * 0.08]} castShadow>
          <cylinderGeometry args={[0.16 - i * 0.008, 0.2 - i * 0.008, 0.62, 7]} />
          <meshStandardMaterial color={i % 2 ? "#8b6a45" : "#7a5b3a"} roughness={1} />
        </mesh>
      ))}
      <group position={[segments * segments * lean * 0.05, 0.35 + segments * 0.62, 0]}>
        {Array.from({ length: 7 }).map((_, i) => (
          <mesh key={i} rotation={[0, (i / 7) * Math.PI * 2, 0.55]} position={[0, -0.1, 0]} castShadow>
            <boxGeometry args={[0.35, 0.05, 2.6]} />
            <meshStandardMaterial color="#3f7d3a" roughness={0.9} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function Bush({ position, scale = 1, color = "#3e7a35" }: { position: [number, number, number]; scale?: number; color?: string }) {
  return (
    <mesh position={position} scale={scale} castShadow>
      <icosahedronGeometry args={[0.55, 1]} />
      <meshStandardMaterial color={color} roughness={0.95} flatShading />
    </mesh>
  );
}
