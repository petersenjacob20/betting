"use client";

import { useState } from "react";

export function RunInsightsButton() {
  const [state, setState] = useState("Idle");

  const run = async () => {
    setState("Running weekly insights...");
    try {
      const response = await fetch("/api/agents/insights", { method: "POST" });
      const data = await response.json();
      setState(data.ok ? "Insights generated" : "Insights failed");
    } catch {
      setState("Insights failed");
    }
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
      <button
        onClick={run}
        className="rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium text-white"
      >
        Run Weekly Analysis
      </button>
      <div className="mt-2 text-sm text-zinc-300">{state}</div>
    </div>
  );
}
