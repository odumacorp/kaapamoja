"use client";

import { useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import type { Room } from "@/lib/listing/types";
import { SHARE_COLORS } from "@/components/ui/Donut";

const GAP = 0.25;
const WALL_H = 1.5;
const WALL_T = 0.12;

export type PlacedRoom = { room: Room; index: number; x: number; z: number };

/** Lays rooms out in a grid behind a shared living area. Dimensions are the sizes the host entered. */
export function layoutRooms(rooms: Room[]) {
  const cols = rooms.length <= 2 ? rooms.length : rooms.length <= 4 ? 2 : 3;
  const rows = Math.ceil(rooms.length / cols);
  const colW = Array.from({ length: cols }, (_, c) => Math.max(...rooms.filter((_, i) => i % cols === c).map((r) => r.w)));
  const rowD = Array.from({ length: rows }, (_, r) => Math.max(...rooms.filter((_, i) => Math.floor(i / cols) === r).map((r2) => r2.d)));
  const width = colW.reduce((a, b) => a + b, 0) + GAP * (cols - 1);
  const hallD = 2.8;
  const depth = rowD.reduce((a, b) => a + b, 0) + GAP * rows + hallD;
  const placed: PlacedRoom[] = rooms.map((room, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    const x = colW.slice(0, c).reduce((a, b) => a + b + GAP, 0) + colW[c] / 2 - width / 2;
    const z = rowD.slice(0, r).reduce((a, b) => a + b + GAP, 0) + rowD[r] / 2 - depth / 2;
    return { room, index: i, x, z };
  });
  return { placed, width, depth, hallD };
}

function Walls({ w, d, h, color }: { w: number; d: number; h: number; color: string }) {
  const m = <meshStandardMaterial color={color} roughness={0.9} />;
  return (
    <group>
      <mesh position={[0, h / 2, -d / 2]} castShadow>{<boxGeometry args={[w, h, WALL_T]} />}{m}</mesh>
      <mesh position={[0, h / 2, d / 2]} castShadow>{<boxGeometry args={[w, h, WALL_T]} />}{m}</mesh>
      <mesh position={[-w / 2, h / 2, 0]} castShadow>{<boxGeometry args={[WALL_T, h, d]} />}{m}</mesh>
      <mesh position={[w / 2, h / 2, 0]} castShadow>{<boxGeometry args={[WALL_T, h, d]} />}{m}</mesh>
    </group>
  );
}

function RoomMesh({ p, selected, onSelect, label }: { p: PlacedRoom; selected: boolean; onSelect: () => void; label: string }) {
  const free = !p.room.occupant;
  const color = free ? "#e5e7eb" : SHARE_COLORS[p.index % SHARE_COLORS.length];
  return (
    <group position={[p.x, 0, p.z]} onClick={(e) => { e.stopPropagation(); onSelect(); }} onPointerOver={() => (document.body.style.cursor = "pointer")} onPointerOut={() => (document.body.style.cursor = "")}>
      <mesh position={[0, 0.05, 0]} receiveShadow><boxGeometry args={[p.room.w, 0.1, p.room.d]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected ? 0.55 : 0.1} /></mesh>
      <Walls w={p.room.w} d={p.room.d} h={selected ? WALL_H + 0.5 : WALL_H} color={selected ? "#ffffff" : "#f3f1ea"} />
      <Html center position={[0, 0.9, 0]} distanceFactor={9} zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
        <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold shadow ${selected ? "bg-foreground text-white" : "bg-white text-foreground"}`}>{label}</span>
      </Html>
    </group>
  );
}

export default function FloorPlan3D({ rooms, labels, selected, onSelect }: { rooms: Room[]; labels: string[]; selected: number | null; onSelect: (i: number | null) => void }) {
  const { placed, width, depth, hallD } = useMemo(() => layoutRooms(rooms), [rooms]);
  const span = Math.max(width, depth);
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ position: [span * 0.9, span * 1.0, span * 1.2], fov: 38 }} gl={{ antialias: true, powerPreference: "low-power" }} onPointerMissed={() => onSelect(null)} aria-label="3D floor plan. Drag to rotate, scroll or pinch to zoom, tap a room for details.">
      <color attach="background" args={["#faf8f2"]} />
      <ambientLight intensity={1} />
      <directionalLight position={[span, span * 1.6, span * 0.6]} intensity={1.3} castShadow shadow-mapSize={[1024, 1024]} />
      <group>
        {/* shared living area */}
        <group position={[0, 0, depth / 2 - hallD / 2]}>
          <mesh position={[0, 0.05, 0]} receiveShadow><boxGeometry args={[width, 0.1, hallD]} /><meshStandardMaterial color="#d9d4c7" /></mesh>
          <Walls w={width} d={hallD} h={0.6} color="#ebe7dc" />
          <Html center position={[0, 0.5, 0]} distanceFactor={9} style={{ pointerEvents: "none" }}><span className="whitespace-nowrap rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-muted shadow">Shared living area</span></Html>
        </group>
        {placed.map((p) => <RoomMesh key={p.index} p={p} selected={selected === p.index} onSelect={() => onSelect(p.index)} label={labels[p.index]} />)}
      </group>
      <OrbitControls makeDefault enablePan={false} minDistance={span * 0.9} maxDistance={span * 3} maxPolarAngle={Math.PI / 2.2} target={[0, 0, 0]} />
    </Canvas>
  );
}
