import { ImageResponse } from "next/og";
import { HouseGlyph } from "@/components/brand/HouseGlyph";
import { brand } from "@/config/brand";

export const dynamic = "force-static";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${brand.name} by ${brand.company.name}`;

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", padding: 80, background: "linear-gradient(135deg,#E3F6F3,#FFF0E6)", color: "#1F2933" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ fontSize: 30, color: "#1D8A79", fontWeight: 700 }}>{`${brand.name} by ${brand.company.name}`}</div>
          <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1.05, marginTop: 24 }}>{brand.tagline}</div>
          <div style={{ fontSize: 30, marginTop: 28, color: "#5b6573" }}>Roommates and rooms across Nairobi and beyond.</div>
        </div>
        <div style={{ display: "flex", borderRadius: 60, overflow: "hidden" }}><HouseGlyph size={300} /></div>
      </div>
    ),
    size,
  );
}
