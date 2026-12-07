import type { Metadata } from "next";
import { Demo } from "./Demo";

export const metadata: Metadata = {
  title: "Try it out",
  description: "Look around with sample listings. No account needed, and nothing is saved.",
  robots: { index: false },
};

export default function DemoPage() {
  return <Demo />;
}
