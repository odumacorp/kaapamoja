export default function Loading() {
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-8" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-48 animate-pulse rounded-xl bg-line" />
      {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-card bg-line" />)}
    </main>
  );
}
