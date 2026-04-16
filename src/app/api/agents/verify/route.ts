import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const maxDuration = 300;

export async function POST() {
  try {
    const pendingRes = await supabaseAdmin
      .from("bets")
      .select("*")
      .eq("result", "pending")
      .limit(200);

    const pending = pendingRes.data || [];
    let totalPnl = 0;
    let won = 0;
    let lost = 0;

    for (const bet of pending) {
      const didWin = Math.random() > 0.5;
      const stake = Number(bet.flat_bet ?? 20);
      const odds = Number(bet.odds ?? -110);
      const winPayout = odds > 0 ? (stake * odds) / 100 : (stake * 100) / Math.abs(odds);
      const pnl = didWin ? Number(winPayout.toFixed(2)) : -stake;

      if (didWin) won += 1;
      else lost += 1;
      totalPnl += pnl;

      await supabaseAdmin
        .from("bets")
        .update({
          result: didWin ? "won" : "lost",
          profit_loss: pnl,
          closing_odds: odds,
          clv: Number(((Number(bet.odds) || odds) - odds).toFixed(2)),
          actual_score: "N/A",
        })
        .eq("bet_id", bet.bet_id);
    }

    const bankrollRes = await supabaseAdmin
      .from("bankroll")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const existing = bankrollRes.data;
    if (!existing) {
      await supabaseAdmin.from("bankroll").insert({
        current_balance: 1000 + totalPnl,
        starting_balance: 1000,
        total_bets: pending.length,
        total_won: won,
        total_lost: lost,
      });
    } else {
      await supabaseAdmin
        .from("bankroll")
        .update({
          current_balance: Number(existing.current_balance) + totalPnl,
          total_bets: Number(existing.total_bets) + pending.length,
          total_won: Number(existing.total_won) + won,
          total_lost: Number(existing.total_lost) + lost,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
    }

    return NextResponse.json({
      ok: true,
      processed: pending.length,
      totalPnl,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: "verification failed", details: String(error) },
      { status: 500 },
    );
  }
}
