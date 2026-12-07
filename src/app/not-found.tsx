import Link from "next/link";
import { PinScene } from "@/components/illustrations/Scenes";

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-items-center px-6 text-center">
      <div>
        <div className="mx-auto w-60"><PinScene /></div>
        <h1 className="mt-6 text-3xl font-extrabold">We could not find that page</h1>
        <p className="mt-2 text-muted">The link may be old, or the listing may have been taken down.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/app/map" className="inline-flex min-h-12 items-center rounded-full bg-primary-dark px-6 font-bold text-white">Find a room</Link>
          <Link href="/" className="inline-flex min-h-12 items-center rounded-full border border-line bg-white px-6 font-bold">Home</Link>
        </div>
      </div>
    </main>
  );
}
