"use client";

type Props = {
  title: string;
  message?: string;
  reset: () => void;
};

export function PageErrorFallback({ title, message, reset }: Props) {
  return (
    <div className="mx-auto mt-8 max-w-2xl rounded-xl border border-red-500/30 bg-zinc-900 p-6">
      <h2 className="text-xl font-semibold text-red-300">{title}</h2>
      <p className="mt-2 text-sm text-zinc-300">
        {message ||
          "A request failed while loading this page. The app is still running and you can retry."}
      </p>
      <button
        onClick={() => reset()}
        className="mt-4 rounded-md bg-red-500 px-4 py-2 text-sm font-medium text-white"
      >
        Try Again
      </button>
    </div>
  );
}
