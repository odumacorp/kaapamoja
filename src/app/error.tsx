"use client";

import { useEffect } from "react";
import { ChatScene } from "@/components/illustrations/Scenes";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-items-center px-6 text-center">
      <div>
        <div className="mx-auto w-60"><ChatScene /></div>
        <h1 className="mt-6 text-3xl font-extrabold">Something went wrong</h1>
        <p className="mt-2 text-muted">It is on our side. Please try again in a moment.</p>
        <button type="button" onClick={reset} className="mt-6 min-h-12 rounded-full bg-primary-dark px-6 font-bold text-white">Try again</button>
      </div>
    </main>
  );
}
