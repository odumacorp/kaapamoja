import { ImageResponse } from "next/og";
import { HouseGlyph } from "@/components/brand/HouseGlyph";

export const dynamic = "force-static";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(<HouseGlyph size={64} />, size);
}
