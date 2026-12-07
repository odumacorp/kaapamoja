"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useScroll, useTransform } from "framer-motion";

const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

/** Static stand-in: used while 3D loads, on low-end phones, and for reduced motion. */
function BlockFallback() {
  const colors = ["#2BB5A0", "#FFB38A", "#8EC9F5", "#C7B8F5", "#F7D774", "#F29BB0"];
  return (
    <svg viewBox="0 0 320 320" role="img" aria-label="An apartment block with lit rooms" className="h-full w-full">
      <ellipse cx="160" cy="288" rx="110" ry="12" fill="#1F2933" opacity=".12" />
      <rect x="50" y="60" width="220" height="220" rx="14" fill="#fff" />
      <rect x="40" y="46" width="240" height="22" rx="8" fill="#1D8A79" />
      {colors.map((c, i) => (
        <rect key={c} x={66 + (i % 2) * 100} y={84 + Math.floor(i / 2) * 64} width="88" height="52" rx="10" fill={c} opacity=".9" />
      ))}
    </svg>
  );
}

export function HeroSceneLoader({ targetId }: { targetId: string }) {
  const [mode, setMode] = useState<"checking" | "3d" | "static">("checking");
  const { scrollY } = useScroll();
  const progress = useTransform(scrollY, [0, 700], [0, 1]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowEnd = (nav.deviceMemory ?? 8) <= 2 || (navigator.hardwareConcurrency ?? 8) <= 2;
    if (reduce || lowEnd) return setMode("static");
    const el = document.getElementById(targetId);
    if (!el || !("IntersectionObserver" in window)) return setMode("3d");
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setMode("3d");
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [targetId]);

  return (
    <div id={targetId} className="relative aspect-square w-full max-w-[520px]">
      {mode === "3d" ? <HeroScene progress={progress} /> : <BlockFallback />}
    </div>
  );
}
