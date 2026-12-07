/** A soft Nairobi-style skyline for the bottom of the hero. Purely decorative. */
const BACK = [
  [0, 70, 60], [60, 40, 50], [110, 85, 44], [154, 55, 58], [212, 95, 40], [252, 60, 64], [316, 80, 48], [364, 45, 56], [420, 100, 42], [462, 65, 60],
  [522, 85, 46], [568, 50, 54], [622, 92, 44], [666, 60, 62], [728, 78, 50], [778, 48, 58], [836, 98, 42], [878, 62, 56], [934, 82, 48], [982, 52, 60],
  [1042, 90, 44], [1086, 58, 56], [1142, 76, 50], [1192, 46, 58], [1250, 96, 42], [1292, 64, 60], [1352, 80, 46], [1398, 54, 54],
] as const;
const FRONT = [
  [20, 60, 70], [96, 100, 56], [158, 74, 64], [228, 110, 52], [286, 66, 70], [362, 92, 60], [428, 120, 48], [482, 70, 66], [554, 98, 58], [618, 82, 72],
  [696, 114, 54], [756, 64, 68], [830, 96, 60], [896, 124, 50], [952, 72, 66], [1024, 104, 58], [1088, 68, 72], [1166, 112, 52], [1224, 78, 64], [1296, 100, 60], [1362, 66, 66],
] as const;

export function Skyline() {
  const base = 160;
  return (
    <svg viewBox="0 0 1440 160" preserveAspectRatio="xMidYMax slice" aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full sm:h-36 lg:h-44">
      <g fill="#C7B8F5" opacity=".35">{BACK.map(([x, h, w]) => <rect key={x} x={x} y={base - h - 20} width={w} height={h + 20} rx="4" />)}</g>
      <g fill="#8EC9F5" opacity=".45">{FRONT.map(([x, h, w]) => <rect key={x} x={x} y={base - h} width={w} height={h} rx="5" />)}</g>
      <g fill="#fff">
        {FRONT.flatMap(([x, h, w], i) => Array.from({ length: Math.floor(h / 22) }, (_, r) => Array.from({ length: Math.floor(w / 20) }, (_, c) => (
          (i + r + c) % 3 === 0 ? <rect key={`${x}-${r}-${c}`} x={x + 8 + c * 18} y={base - h + 10 + r * 20} width="8" height="10" rx="2" className={(i + r * 2 + c) % 4 === 0 ? "window-glow" : undefined} opacity=".85" fill="#FFD9A8" /> : null
        )))) }
      </g>
      <path d="M0 160 L0 150 Q360 132 720 148 T1440 140 L1440 160 Z" fill="#fafaf7" />
    </svg>
  );
}
