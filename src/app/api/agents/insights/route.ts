import { NextResponse } from "next/server";
import { callOpenRouter } from "@/lib/openrouter";
import { supabaseAdmin } from "@/lib/supabase";

export const maxDuration = 300;

export async function POST() {
  try {
    const betsRes = await supabaseAdmin.from("bets").select("*").limit(5000);
    const bets = betsRes.data || [];
    const settled = bets.filter((b) => b.result !== "pending");

    const wins = settled.filter((b) => b.result === "won").length;
    const sampleSize = settled.length;
    const winRateOverall = sampleSize > 0 ? wins / sampleSize : 0;
    const roiOverall =
      settled.reduce((acc, b) => acc + Number(b.profit_loss || 0), 0) /
      Math.max(1, settled.reduce((acc, b) => acc + Number(b.flat_bet || 20), 0));

    const bySport: Record<string, { wins: number; total: number }> = {};
    const byMarket: Record<string, { wins: number; total: number }> = {};
    for (const b of settled) {
      bySport[b.sport] = bySport[b.sport] || { wins: 0, total: 0 };
      byMarket[b.market] = byMarket[b.market] || { wins: 0, total: 0 };
      bySport[b.sport].total += 1;
      byMarket[b.market].total += 1;
      if (b.result === "won") {
        bySport[b.sport].wins += 1;
        byMarket[b.market].wins += 1;
      }
    }

    const wrBySport = Object.fromEntries(
      Object.entries(bySport).map(([k, v]) => [k, v.total ? v.wins / v.total : 0]),
    );
    const wrByMarket = Object.fromEntries(
      Object.entries(byMarket).map(([k, v]) => [k, v.total ? v.wins / v.total : 0]),
    );

    const ai = await callOpenRouter<{
      best_conditions: Record<string, unknown>;
      worst_conditions: Record<string, unknown>;
      recommended_edge_threshold: number;
      raw_analysis: string;
    }>({
      model: "anthropic/claude-3.5-sonnet",
      prompt: `Analyze betting performance dataset and infer predictive signals. Data summary: ${JSON.stringify(
        { sampleSize, winRateOverall, roiOverall, wrBySport, wrByMarket },
      )}. Return strict JSON.`,
    });

    const insight = {
      generated_at: new Date().toISOString(),
      sample_size: sampleSize,
      win_rate_overall: winRateOverall,
      roi_overall: roiOverall,
      win_rate_by_sport: wrBySport,
      win_rate_by_market: wrByMarket,
      best_conditions: ai?.best_conditions || { note: "Not enough data yet." },
      worst_conditions: ai?.worst_conditions || { note: "Not enough data yet." },
      recommended_edge_threshold: ai?.recommended_edge_threshold ?? 5,
      raw_analysis:
        ai?.raw_analysis ||
        "Early sample is limited. Continue collecting full-card research bets for a stronger signal.",
    };

    await supabaseAdmin.from("insights").insert(insight);
    return NextResponse.json({ ok: true, insight });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: "insights failed", details: String(error) },
      { status: 500 },
    );
  }
}
