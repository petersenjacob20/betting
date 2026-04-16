"use client";

import { PageErrorFallback } from "@/components/page-error-fallback";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageErrorFallback
      title="App Error"
      message={error.message || "Unexpected app error."}
      reset={reset}
    />
  );
}
