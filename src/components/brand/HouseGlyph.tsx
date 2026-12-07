/** Logo as plain elements so it can be rendered into PNGs (icons, share image). */
export function HouseGlyph({ size }: { size: number }) {
  return (
    <div style={{ width: size, height: size, display: "flex", background: "#E3F6F3", alignItems: "center", justifyContent: "center" }}>
      <svg width={size * 0.8} height={size * 0.8} viewBox="0 0 48 48">
        <path d="M9 23.5 24 10l15 13.5" fill="none" stroke="#1D8A79" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M13 21v16a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V21" fill="#fff" stroke="#1D8A79" strokeWidth="3" strokeLinejoin="round" />
        <rect x="17" y="26" width="6" height="13" rx="3" fill="#2BB5A0" />
        <rect x="25" y="26" width="6" height="13" rx="3" fill="#FFB38A" />
      </svg>
    </div>
  );
}
