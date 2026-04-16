"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function RunAnalysisButton() {
  const router = useRouter();
  const [status, setStatus] = useState("Idle");
  const [summary, setSummary] = useState<string>("");
  const [researchQuality, setResearchQuality] = useState<string>("");
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true);
    setStatus("Running full pipeline...");
    setSummary("");
    setResearchQuality("");

    try {
      const res = await fetch("/api/orchestrate", { method: "POST" });
      const data = await res.json();
      if (!data.ok) {
        setStatus("Pipeline failed");
        setSummary(data.error || "Unknown error");
        return;
      }

      setStatus("Completed");
      setSummary(
        `${data.games_analyzed} games analyzed, ${data.bets_logged} bets logged, ${data.edges_found} edge alerts`,
      );
      setResearchQuality(
        `Research Quality: ${Number(data.research_quality_pct || 0).toFixed(1)}% of games had real data vs fallback (${data.research_real_data_games || 0} real / ${data.research_fallback_games || 0} fallback)`,
      );
      router.refresh();
    } catch {
      setStatus("Pipeline failed");
      setSummary("Network/API issue while running orchestration.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
      <button
        onClick={run}
        disabled={running}
        className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-medium text-zinc-950 disabled:opacity-50"
      >
        {running ? "Running..." : "Run Analysis"}
      </button>
      <div className="mt-3 text-sm text-zinc-300">{status}</div>
      {summary ? <div className="mt-1 text-xs text-zinc-400">{summary}</div> : null}
      {researchQuality ? (
        <div className="mt-1 text-xs text-emerald-300">{researchQuality}</div>
      ) : null}
    </div>
  );
}
