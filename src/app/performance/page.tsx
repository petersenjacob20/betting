import { supabaseAdmin } from "@/lib/supabase";
import dynamic from "next/dynamic";

const PerformanceCharts = dynamic(
  () => import("@/components/performance-charts").then((m) => m.PerformanceCharts),
  { ssr: false },
);

function bucketEdge(edgePct: number) {
  if (edgePct < 5) return "0-5%";
  if (edgePct < 10) return "5-10%";
  if (edgePct < 15) return "10-15%";
  return "15%+";
}

export default async function PerformancePage() {
  const { data } = await supabaseAdmin
    .from("bets")
    .select("*")
    .order("placed_at", { ascending: true })
    .limit(2000);
  const bets = data ?? [];

  const settled = bets.filter((b) => b.result !== "pending");
  const sportMap: Record<string, { wins: number; total: number }> = {};
  const marketMap: Record<string, { wins: number; total: number }> = {};
  const edgeMap: Record<string, { wins: number; total: number }> = {};
  const roiTimeline: { date: string; roi: number; clv: number }[] = [];
  let runningStake = 0;
  let runningPnl = 0;

  for (const b of settled) {
    sportMap[b.sport] = sportMap[b.sport] || { wins: 0, total: 0 };
    marketMap[b.market] = marketMap[b.market] || { wins: 0, total: 0 };
    const edgeRange = bucketEdge(Number(b.edge_pct));
    edgeMap[edgeRange] = edgeMap[edgeRange] || { wins: 0, total: 0 };
    sportMap[b.sport].total += 1;
    marketMap[b.market].total += 1;
    edgeMap[edgeRange].total += 1;
    if (b.result === "won") {
      sportMap[b.sport].wins += 1;
      marketMap[b.market].wins += 1;
      edgeMap[edgeRange].wins += 1;
    }
    runningStake += Number(b.flat_bet || 20);
    runningPnl += Number(b.profit_loss || 0);
    roiTimeline.push({
      date: new Date(b.placed_at).toISOString().slice(0, 10),
      roi: runningStake ? (runningPnl / runningStake) * 100 : 0,
      clv: Number(b.clv || 0),
    });
  }

  const bySport = Object.entries(sportMap).map(([k, v]) => ({
    name: k,
    winRate: v.total ? (v.wins / v.total) * 100 : 0,
  }));
  const byMarket = Object.entries(marketMap).map(([k, v]) => ({
    name: k,
    winRate: v.total ? (v.wins / v.total) * 100 : 0,
  }));
  const byEdge = Object.entries(edgeMap).map(([k, v]) => ({
    name: k,
    winRate: v.total ? (v.wins / v.total) * 100 : 0,
  }));

  const sharpSplit = [
    {
      name: "Sharp aligned",
      winRate:
        settled.filter((b) => b.sharp_aligned && b.result === "won").length /
          Math.max(1, settled.filter((b) => b.sharp_aligned).length) *
        100,
    },
    {
      name: "Not aligned",
      winRate:
        settled.filter((b) => !b.sharp_aligned && b.result === "won").length /
          Math.max(1, settled.filter((b) => !b.sharp_aligned).length) *
        100,
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Performance</h1>
      <PerformanceCharts
        barDatasets={[bySport, byMarket, byEdge, sharpSplit]}
        roiTimeline={roiTimeline}
      />
    </div>
  );
}
