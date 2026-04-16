"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-zinc-950 p-6 text-zinc-100">
        <div className="mx-auto mt-8 max-w-2xl rounded-xl border border-red-500/30 bg-zinc-900 p-6">
          <h2 className="text-xl font-semibold text-red-300">Critical App Error</h2>
          <p className="mt-2 text-sm text-zinc-300">
            {error.message || "A critical error occurred while rendering the app."}
          </p>
          <button
            onClick={() => reset()}
            className="mt-4 rounded-md bg-red-500 px-4 py-2 text-sm font-medium text-white"
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
