export const SHARE_COLORS = ["#2BB5A0", "#FFB38A", "#8EC9F5", "#C7B8F5", "#F7D774", "#F29BB0", "#9BD6A0", "#B0B7C3"];

/** Dependency-free donut chart. Values are relative; they are normalised to 100%. */
export function Donut({ values, label, centre }: { values: number[]; label: string; centre?: string }) {
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const r = 52;
  const c = 2 * Math.PI * r;
  const offsets = values.reduce<number[]>((a, v, i) => [...a, i === 0 ? 0 : a[i - 1] + (values[i - 1] / total) * c], []);
  return (
    <svg viewBox="0 0 140 140" role="img" aria-label={label} className="h-full w-full">
      <circle cx="70" cy="70" r={r} fill="none" stroke="#ece9e1" strokeWidth="22" />
      {values.map((v, i) => {
        const len = (v / total) * c;
        return (
          <circle
            key={i}
            cx="70" cy="70" r={r} fill="none"
            stroke={SHARE_COLORS[i % SHARE_COLORS.length]}
            strokeWidth="22"
            strokeDasharray={`${Math.max(len - 1.5, 0)} ${c}`}
            strokeDashoffset={-offsets[i]}
            transform="rotate(-90 70 70)"
            style={{ transition: "stroke-dasharray .3s, stroke-dashoffset .3s" }}
          />
        );
      })}
      {centre && <text x="70" y="75" textAnchor="middle" fontSize="13" fontWeight="800" fill="#1F2933">{centre}</text>}
    </svg>
  );
}
