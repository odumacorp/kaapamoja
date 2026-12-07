/**
 * One flat, rounded illustration style used across the product.
 * Palette: teal, peach, sky, lavender on soft tints. People have varied skin tones and hair.
 */
import type { ReactNode } from "react";

const skin = ["#8D5A3C", "#6B4128", "#B07A55", "#4E2E1B"];
const hair = "#2A1B14";

function Person({ x, y, tone = 0, shirt = "#2BB5A0", scale = 1 }: { x: number; y: number; tone?: number; shirt?: string; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="-16" y="22" width="32" height="38" rx="14" fill={shirt} />
      <circle cx="0" cy="8" r="14" fill={skin[tone % skin.length]} />
      <path d="M-14 6a14 12 0 0 1 28 0c-6-5-20-5-28 0z" fill={hair} />
    </g>
  );
}

function Frame({ children, label, bg = "#E3F6F3" }: { children: ReactNode; label: string; bg?: string }) {
  return (
    <svg viewBox="0 0 240 180" role="img" aria-label={label} className="h-full w-full">
      <rect width="240" height="180" rx="24" fill={bg} />
      <circle cx="205" cy="32" r="14" fill="#FFB38A" opacity=".55" />
      {children}
    </svg>
  );
}

function Pin({ x, y, color = "#FFB38A" }: { x: number; y: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0c-10-12-14-18-14-26a14 14 0 0 1 28 0c0 8-4 14-14 26z" fill={color} />
      <circle cx="0" cy="-26" r="5" fill="#fff" />
    </g>
  );
}

export function SearchScene() {
  return (
    <Frame label="A person looking at a map with price pins">
      <rect x="28" y="30" width="120" height="96" rx="14" fill="#fff" />
      <path d="M28 88c30-20 50 10 120-14" stroke="#8EC9F5" strokeWidth="8" fill="none" />
      <path d="M70 30v96" stroke="#E5E7EB" strokeWidth="6" />
      <Pin x={70} y={78} color="#2BB5A0" />
      <Pin x={112} y={62} />
      <rect x="86" y="96" width="50" height="16" rx="8" fill="#C7B8F5" />
      <Person x={185} y={96} tone={1} shirt="#FFB38A" />
    </Frame>
  );
}

export function ChatScene() {
  return (
    <Frame label="Two people chatting about a house viewing" bg="#EEE9FD">
      <rect x="28" y="34" width="110" height="34" rx="17" fill="#fff" />
      <rect x="44" y="46" width="60" height="8" rx="4" fill="#C7B8F5" />
      <rect x="100" y="80" width="112" height="34" rx="17" fill="#2BB5A0" />
      <rect x="116" y="92" width="64" height="8" rx="4" fill="#fff" opacity=".8" />
      <Person x={52} y={112} tone={0} shirt="#8EC9F5" scale={0.9} />
      <Person x={196} y={130} tone={2} shirt="#FFB38A" scale={0.8} />
    </Frame>
  );
}

export function MoveInScene() {
  return (
    <Frame label="Roommates carrying boxes into a new home" bg="#FFF0E6">
      <rect x="120" y="40" width="96" height="86" rx="10" fill="#fff" />
      <path d="M112 44 168 14l56 30" fill="none" stroke="#1D8A79" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="142" y="82" width="22" height="44" rx="11" fill="#2BB5A0" />
      <rect x="172" y="82" width="22" height="44" rx="11" fill="#FFB38A" />
      <Person x={52} y={100} tone={3} shirt="#C7B8F5" />
      <Person x={92} y={110} tone={1} shirt="#8EC9F5" scale={0.9} />
      <rect x="36" y="100" width="22" height="18" rx="4" fill="#C98F55" />
    </Frame>
  );
}

export function PinScene() {
  return (
    <Frame label="A house with a location pin">
      <rect x="62" y="72" width="116" height="62" rx="8" fill="#fff" />
      <path d="M54 76 120 34l66 42" fill="#FFB38A" />
      <rect x="108" y="98" width="24" height="36" rx="12" fill="#2BB5A0" />
      <Pin x={120} y={30} color="#1D8A79" />
      <ellipse cx="120" cy="144" rx="70" ry="8" fill="#2BB5A0" opacity=".2" />
    </Frame>
  );
}

export function SplitScene() {
  return (
    <Frame label="A rent split shown as a ring" bg="#EEE9FD">
      <circle cx="120" cy="90" r="46" fill="none" stroke="#2BB5A0" strokeWidth="22" strokeDasharray="97 193" />
      <circle cx="120" cy="90" r="46" fill="none" stroke="#FFB38A" strokeWidth="22" strokeDasharray="96 193" strokeDashoffset="-97" />
      <circle cx="120" cy="90" r="46" fill="none" stroke="#8EC9F5" strokeWidth="22" strokeDasharray="96 193" strokeDashoffset="-193" />
      <text x="120" y="96" textAnchor="middle" fontSize="16" fontWeight="800" fill="#1F2933">KES</text>
    </Frame>
  );
}

export function PickScene() {
  return (
    <Frame label="A host meeting three potential roommates" bg="#E8F4FD">
      <Person x={56} y={86} tone={0} shirt="#2BB5A0" />
      <Person x={112} y={86} tone={2} shirt="#FFB38A" />
      <Person x={168} y={86} tone={3} shirt="#C7B8F5" />
      <circle cx="112" cy="40" r="12" fill="#fff" />
      <path d="m106 40 5 5 9-10" stroke="#1D8A79" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

export function LandlordScene() {
  return (
    <Frame label="A landlord beside an apartment block with a for-rent sign" bg="#E3F6F3">
      <rect x="110" y="28" width="86" height="104" rx="8" fill="#fff" />
      {[0, 1, 2].map((r) =>
        [0, 1].map((c) => (
          <rect key={`${r}${c}`} x={124 + c * 34} y={42 + r * 30} width="22" height="18" rx="4" fill={(r + c) % 2 ? "#FFB38A" : "#8EC9F5"} />
        )),
      )}
      <Person x={60} y={92} tone={1} shirt="#1D8A79" />
      <rect x="30" y="62" width="48" height="20" rx="6" fill="#FFB38A" />
    </Frame>
  );
}

export function SafetyScene() {
  return (
    <Frame label="A shield with a tick" bg="#E8F4FD">
      <path d="M120 28 166 46v36c0 28-20 48-46 58-26-10-46-30-46-58V46z" fill="#2BB5A0" />
      <path d="m98 86 16 16 30-34" stroke="#fff" strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}
