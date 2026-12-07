import Link from "next/link";

/** Shown instead of a page when the database keys are missing, so setup problems are explained rather than crashing. */
export function SetupNote() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-lg place-items-center px-6 text-center">
      <div>
        <h1 className="text-2xl font-extrabold">Connect your database to continue</h1>
        <p className="mt-2 text-muted">
          Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to <code>.env.local</code>, run the migrations in <code>supabase/migrations</code>, then restart the dev server. The README has the steps.
        </p>
        <Link href="/" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-primary-dark px-6 font-bold text-white">Back to home</Link>
      </div>
    </main>
  );
}
