import { NextRequest, NextResponse } from "next/server";
import { safeNumber } from "@/lib/utils";
import { supabaseAdmin } from "@/lib/supabase";
import type { BetRow, GameRow, ResearchRow } from "@/types";

type DetectPayload = {
  game: GameRow;
  research: ResearchRow;
  r_checks_passed?: number;
  r_checks?: {
    r8_sharp_money?: {
      reverse_line_movement?: boolean;
      sharp_pct?: number;
      public_pct?: number;
      sharp_side?: string;
    };
    r2_injuries_lineups?: {
      key_player_out_or_questionable?: boolean;
    };
    r7_situational_flags?: {
      back_to_back?: boolean;
      rest_advantage_days?: number;
    };
    r4_weather?: {
      wind_mph?: number;
      precip_pct?: number;
    };
  } | null;
};

export const maxDuration = 300;

const clampProbability = (value: number) => Math.max(0.02, Math.min(0.98, value));

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as DetectPayload;
    const { game, research } = body;
    const rChecksPassed = Number(body.r_checks_passed || 0);
    const rChecks = body.r_checks || null;
    if (!game?.game_id || !research?.game_id) {
      return NextResponse.json({ ok: false, error: "Missing game or research" }, { status: 400 });
    }

    const [bankrollRes, allOddsRes] = await Promise.all([
      supabaseAdmin
        .from("bankroll")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabaseAdmin
        .from("odds_snapshots")
        .select("*")
        .eq("game_id", game.game_id)
        .in("market", ["h2h", "spreads", "totals"])
        .order("captured_at", { ascending: false })
        .limit(300),
    ]);
    const allOdds = allOddsRes.data || [];
    const marketCandidates = ["h2h", "spreads", "totals"]
      .map((market) => {
        const marketRows = allOdds.filter((row) => row.market === market);
        return marketRows.length > 0 ? marketRows[0] : null;
      })
      .filter(Boolean);

    if (marketCandidates.length === 0) {
      return NextResponse.json({
        ok: true,
        alert_worthy: false,
        alerts: [],
        logged_bets: 0,
        bets: [],
      });
    }

    const trackedSports = ["baseball_mlb", "basketball_nba", "golf_pga_tour"];
    const bankroll = bankrollRes.data?.current_balance ?? 1000;
    const createdBets: BetRow[] = [];
    const alerts: Array<{
      edge_pct: number;
      market: string;
      confidence: "HIGH" | "MEDIUM" | "LOW";
      reasoning: string;
      signals: string[];
      clv_target: string;
      bet: BetRow;
    }> = [];

    for (const marketOdds of marketCandidates) {
      const implied = safeNumber(marketOdds.implied_probability, 0.5);
      const signalsFound: string[] = [];
      const adjustmentsMade: string[] = [];
      let adjustmentPct = 0;

      const sharpPct = safeNumber(rChecks?.r8_sharp_money?.sharp_pct, research.sharp_pct);
      const publicPct = safeNumber(rChecks?.r8_sharp_money?.public_pct, research.public_pct);

      // Deterministic signal 1:
      // if sharp_pct > 65 AND public_pct < 40 add 8% to sharp_side probability.
      if (sharpPct > 65 && publicPct < 40) {
        const sharpSide = research.sharp_side || rChecks?.r8_sharp_money?.sharp_side || "unknown-side";
        adjustmentPct += 8;
        signalsFound.push(`sharp_money_divergence(side=${sharpSide}, sharp=${sharpPct}, public=${publicPct})`);
        adjustmentsMade.push("+8% sharp side probability");
      }

      // Deterministic signal 2:
      // if line_movement_direction is toward a team add 6% to that team's probability.
      const lineDirection = (research.line_movement_direction || "").toLowerCase();
      if (
        lineDirection.includes("home") ||
        lineDirection.includes("away") ||
        lineDirection.includes("toward")
      ) {
        adjustmentPct += 6;
        signalsFound.push(`line_movement_direction=${research.line_movement_direction}`);
        adjustmentsMade.push("+6% toward moved team probability");
      }

      // Deterministic signal 3:
      // if key_player_out is true add 7% to opponent probability.
      const keyOut =
        research.key_player_out || Boolean(rChecks?.r2_injuries_lineups?.key_player_out_or_questionable);
      if (keyOut) {
        adjustmentPct += 7;
        signalsFound.push("key_player_out=true");
        adjustmentsMade.push("+7% opponent probability");
      }

      // Deterministic signal 4:
      // if back_to_back is true add 5% to home team probability.
      if (research.back_to_back || Boolean(rChecks?.r7_situational_flags?.back_to_back)) {
        adjustmentPct += 5;
        signalsFound.push("back_to_back=true");
        adjustmentsMade.push("+5% home team probability");
      }

      // Deterministic signal 5:
      // if rest_days_home > rest_days_away + 2 add 4% to home probability.
      if (safeNumber(research.rest_days_home, 1) > safeNumber(research.rest_days_away, 1) + 2) {
        adjustmentPct += 4;
        signalsFound.push(
          `rest_advantage_home=${safeNumber(research.rest_days_home, 1) - safeNumber(research.rest_days_away, 1)}`,
        );
        adjustmentsMade.push("+4% home probability");
      }

      const estimated = clampProbability(implied + adjustmentPct / 100);
      const edgePct = (estimated - implied) * 100;

      console.log(
        `[detect-edge] game=${game.game_id} market=${marketOdds.market} signals=${JSON.stringify(
          signalsFound,
        )} adjustments=${JSON.stringify(
          adjustmentsMade,
        )} calculation=implied(${implied.toFixed(4)}) + adjustment(${(adjustmentPct / 100).toFixed(
          4,
        )}) = estimated(${estimated.toFixed(4)}); edge=${edgePct.toFixed(2)}%`,
      );

      const confidence: "HIGH" | "MEDIUM" | "LOW" =
        signalsFound.length >= 3 && rChecksPassed >= 6
          ? "HIGH"
          : signalsFound.length >= 2 && rChecksPassed >= 4
            ? "MEDIUM"
            : "LOW";

      const closingOddsTarget = Math.round((100 / estimated) - 100);
      const clvTarget =
        closingOddsTarget > 0 ? `Beat +${closingOddsTarget} at close` : `Beat ${closingOddsTarget} at close`;

      const bet: BetRow = {
        game_id: game.game_id,
        placed_at: new Date().toISOString(),
        sport: game.sport,
        market: marketOdds.market,
        line: marketOdds.line ?? null,
        odds: safeNumber(marketOdds.odds, -110),
        book: marketOdds.book || "unknown",
        implied_probability: implied,
        estimated_probability: estimated,
        edge_pct: edgePct,
        sharp_aligned: sharpPct > publicPct,
        r_checks_passed: rChecksPassed,
        confidence,
        flat_bet: 20,
        bankroll_at_time: bankroll,
        result: "pending",
        actual_score: null,
        profit_loss: null,
        closing_odds: null,
        clv: null,
        bet_type: "research",
      };
      createdBets.push(bet);

      const alertWorthy = edgePct > 5 && trackedSports.includes(game.sport);
      if (alertWorthy) {
        alerts.push({
          edge_pct: edgePct,
          market: marketOdds.market,
          confidence,
          reasoning: `Deterministic edge model applied ${adjustmentPct.toFixed(
            1,
          )}% total adjustment (${adjustmentsMade.join(", ") || "no qualifying signals"}).`,
          signals: signalsFound,
          clv_target: clvTarget,
          bet,
        });
      }
    }

    await supabaseAdmin.from("bets").insert(createdBets);

    return NextResponse.json({
      ok: true,
      alert_worthy: alerts.length > 0,
      logged_bets: createdBets.length,
      alerts,
      methodology: {
        implied_probability_step: "completed",
        weighted_adjustments_step: "completed",
        confidence_rules_step: "completed",
        clv_target_step: "completed",
      },
      bets: createdBets,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: "detect-edge failed", details: String(error) },
      { status: 500 },
    );
  }
}
