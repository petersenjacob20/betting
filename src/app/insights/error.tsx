"use client";

import { PageErrorFallback } from "@/components/page-error-fallback";

export default function InsightsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageErrorFallback
      title="Insights Page Error"
      message={error.message || "Could not load insights data."}
      reset={reset}
    />
  );
}
