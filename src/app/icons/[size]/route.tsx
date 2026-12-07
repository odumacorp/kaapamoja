import { ImageResponse } from "next/og";
import { HouseGlyph } from "@/components/brand/HouseGlyph";

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const n = Math.min(Math.max(parseInt((await params).size, 10) || 192, 48), 1024);
  return new ImageResponse(<HouseGlyph size={n} />, { width: n, height: n });
}
