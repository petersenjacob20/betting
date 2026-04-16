import { RunInsightsButton } from "@/components/run-insights-button";
import { supabaseAdmin } from "@/lib/supabase";

export default async function InsightsPage() {
  const { data: latest } = await supabaseAdmin
    .from("insights")
    .select("*")
    .order("generated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Insights</h1>
      <RunInsightsButton />
      {!latest ? (
        <p className="text-sm text-zinc-400">No insights report yet.</p>
      ) : (
        <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <div>
            <h2 className="text-sm text-zinc-400">Recommended Edge Threshold</h2>
            <p className="text-lg font-semibold text-emerald-400">
              {latest.recommended_edge_threshold}%
            </p>
          </div>
          <div>
            <h2 className="text-sm text-zinc-400">Best Performing Conditions</h2>
            <pre className="mt-1 overflow-auto rounded bg-zinc-950 p-3 text-xs">
              {JSON.stringify(latest.best_conditions, null, 2)}
            </pre>
          </div>
          <div>
            <h2 className="text-sm text-zinc-400">Worst Performing Conditions</h2>
            <pre className="mt-1 overflow-auto rounded bg-zinc-950 p-3 text-xs">
              {JSON.stringify(latest.worst_conditions, null, 2)}
            </pre>
          </div>
          <div>
            <h2 className="text-sm text-zinc-400">Full Analysis</h2>
            <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-200">{latest.raw_analysis}</p>
          </div>
        </div>
      )}
    </div>
  );
}
