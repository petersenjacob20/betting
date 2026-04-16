"use client";

import { PageErrorFallback } from "@/components/page-error-fallback";

export default function PerformanceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageErrorFallback
      title="Performance Page Error"
      message={error.message || "Could not load performance metrics."}
      reset={reset}
    />
  );
}
