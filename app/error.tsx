"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="wrap inner">
      <h2>Couldn’t load this page</h2>
      <button onClick={reset}>Retry</button>
    </main>
  );
}
