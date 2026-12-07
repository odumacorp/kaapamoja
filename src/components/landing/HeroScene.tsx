"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { MotionValue } from "framer-motion";

const COLORS = ["#2BB5A0", "#FFB38A", "#8EC9F5", "#C7B8F5", "#F7D774", "#F29BB0"];
const FLOORS = 3;
const COLS = 2;

function Room({ x, y, index, progress }: { x: number; y: number; index: number; progress: MotionValue<number> }) {
  const front = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.MeshStandardMaterial>(null);
  const total = FLOORS * COLS;
  const color = COLORS[index % COLORS.length];

  useFrame(() => {
    const p = progress.get();
    const open = THREE.MathUtils.clamp(p * 1.6, 0, 1);
    if (front.current) {
      front.current.position.z = 0.78 + open * 0.9;
      front.current.rotation.x = -open * 1.3;
      (front.current.material as THREE.MeshStandardMaterial).opacity = 1 - open * 0.85;
    }
    const start = 0.2 + (index / total) * 0.6;
    const lit = THREE.MathUtils.clamp((p - start) * 6, 0, 1);
    if (glow.current) glow.current.emissiveIntensity = 0.1 + lit * 1.1;
  });

  return (
    <group position={[x, y, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.5, 1, 1.5]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </mesh>
      {/* interior floor tinted by who lives here */}
      <mesh position={[0, -0.46, 0.05]}>
        <boxGeometry args={[1.38, 0.06, 1.38]} />
        <meshStandardMaterial ref={glow} color={color} emissive={color} emissiveIntensity={0.1} />
      </mesh>
      <mesh position={[0, 0.05, -0.6]}>
        <boxGeometry args={[1.2, 0.7, 0.05]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.15} />
      </mesh>
      <mesh ref={front} position={[0, 0, 0.78]}>
        <boxGeometry args={[1.5, 1, 0.05]} />
        <meshStandardMaterial color="#dfe7ea" transparent />
      </mesh>
    </group>
  );
}

function Building({ progress }: { progress: MotionValue<number> }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y = -0.45 + progress.get() * 0.5 + Math.sin(performance.now() / 4000) * 0.04 + dt * 0;
  });
  const rooms = [];
  for (let f = 0; f < FLOORS; f++)
    for (let c = 0; c < COLS; c++)
      rooms.push(<Room key={`${f}-${c}`} x={(c - 0.5) * 1.6} y={f * 1.08 + 0.5} index={f * COLS + c} progress={progress} />);
  return (
    <group ref={group} position={[0, -0.9, 0]}>
      {rooms}
      <mesh position={[0, FLOORS * 1.08 + 0.55, 0]} castShadow>
        <boxGeometry args={[3.5, 0.12, 1.7]} />
        <meshStandardMaterial color="#1D8A79" />
      </mesh>
    </group>
  );
}

export default function HeroScene({ progress }: { progress: MotionValue<number> }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [4.6, 2.6, 6.2], fov: 38 }}
      gl={{ antialias: true, powerPreference: "low-power" }}
      aria-label="Interactive 3D apartment block"
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 8, 5]} intensity={1.4} castShadow shadow-mapSize={[1024, 1024]} />
      <Building progress={progress} />
      <ContactShadows position={[0, -0.92, 0]} opacity={0.35} scale={9} blur={2.6} far={3} />
      <OrbitControls enableZoom={false} enablePan={false} minPolarAngle={0.9} maxPolarAngle={1.5} />
    </Canvas>
  );
}
