"use client";

import { useEffect } from "react";

function send(body: Record<string, string>) {
  const payload = JSON.stringify(body);
  if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([payload], { type: "application/json" }));
  else fetch("/api/track", { method: "POST", body: payload, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
}

/** Counts a visit and clicks on anything marked data-track. No cookies and nothing that identifies a person. */
export function Track() {
  useEffect(() => {
    if (navigator.doNotTrack === "1") return;
    let session = sessionStorage.getItem("kp-s");
    if (!session) { session = crypto.randomUUID(); sessionStorage.setItem("kp-s", session); }
    send({ event: "page_view", path: "/", session });
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-track]");
      if (el?.dataset.track) send({ event: "cta_click", path: "/", target: el.dataset.track, session: session! });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
