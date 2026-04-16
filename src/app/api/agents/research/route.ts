import { NextRequest, NextResponse } from "next/server";
import { callOpenRouter } from "@/lib/openrouter";
import { openAiWebSearch } from "@/lib/openai-web-search";
import { safeNumber } from "@/lib/utils";
import { supabaseAdmin } from "@/lib/supabase";
import type { GameRow, ResearchRow } from "@/types";

type ResearchPayload = {
  game: GameRow;
};

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ResearchPayload;
    if (!body.game?.game_id) {
      return NextResponse.json({ ok: false, error: "Missing game payload" }, { status: 400 });
    }

    const game = body.game;
    console.log(`[research] starting game=${game.game_id} ${game.away_team}@${game.home_team}`);
    const isWeatherSport = ["baseball_mlb", "golf_pga_tour"].includes(game.sport);
    const isNba = game.sport === "basketball_nba";
    const city = game.home_team.split(" ").slice(0, -1).join(" ") || game.home_team;
    const startHour = new Date(game.start_time).toISOString().slice(11, 16);

    const r2Queries = [
      `${game.home_team} injury report today`,
      `${game.away_team} injury report today`,
      ...(game.sport === "baseball_mlb"
        ? [
            `${game.home_team} probable starting pitcher today`,
            `${game.away_team} probable starting pitcher today`,
          ]
        : []),
    ];
    const r3Queries = [
      `${game.home_team} line movement today`,
      `${game.away_team} line movement today`,
      `${game.away_team} at ${game.home_team} opening line vs current`,
    ];
    const r4Queries = isWeatherSport
      ? [`${city} weather forecast today ${startHour}`]
      : [];
    const r5Queries = [
      `${game.away_team} vs ${game.home_team} recent matchups`,
      `${game.home_team} home splits`,
      `${game.away_team} away splits`,
      ...(isNba
        ? [
            `${game.home_team} pace offensive rating defensive rating`,
            `${game.away_team} pace offensive rating defensive rating`,
          ]
        : []),
    ];
    const r6Queries = [
      `${game.home_team} last 5 games results ATS O/U`,
      `${game.away_team} last 5 games results ATS O/U`,
    ];
    const r7Queries = [
      `${game.away_team} back to back today`,
      `${game.home_team} rest days today`,
      `${game.away_team} revenge game today`,
      `${game.home_team} must win situation today`,
    ];
    const r8Queries = [
      `${game.away_team} at ${game.home_team} betting percentages today`,
      `${game.away_team} at ${game.home_team} sharp action today`,
    ];

    const runQueries = async (queries: string[]) => {
      const chunks = await Promise.all(
        queries.map((query) => openAiWebSearch(query)),
      );
      return chunks;
    };

    const [r2Raw, r3Raw, r4Raw, r5Raw, r6Raw, r7Raw, r8Raw] = await Promise.all([
      runQueries(r2Queries),
      runQueries(r3Queries),
      runQueries(r4Queries),
      runQueries(r5Queries),
      runQueries(r6Queries),
      runQueries(r7Queries),
      runQueries(r8Queries),
    ]);

    const firstSearchFailure = [r2Raw, r3Raw, r4Raw, r5Raw, r6Raw, r7Raw, r8Raw]
      .flat()
      .find((item) => !item.ok);
    if (firstSearchFailure) {
      console.log(
        `[research] first-search-failure game=${game.game_id} status=${firstSearchFailure.status} query="${firstSearchFailure.query}" error=${firstSearchFailure.error}`,
      );
    }

    const fallback: ResearchRow = {
      game_id: game.game_id,
      captured_at: new Date().toISOString(),
      home_injuries: "Unknown",
      away_injuries: "Unknown",
      key_player_out: false,
      sharp_pct: 50,
      public_pct: 50,
      sharp_side: "none",
      line_movement_direction: "flat",
      weather_wind_mph: 0,
      weather_precip_pct: 0,
      home_last5_record: "0-0",
      away_last5_record: "0-0",
      back_to_back: false,
      revenge_game: false,
      rest_days_home: 1,
      rest_days_away: 1,
      consensus_total: 0,
      consensus_spread: 0,
    };

    const ai = await callOpenRouter<
      Partial<ResearchRow> & {
        r_checks: {
          r1_current_odds: { passed: boolean; note: string };
          r2_injuries_lineups: {
            passed: boolean;
            note: string;
            key_player_out_or_questionable: boolean;
            home_starting_pitcher_confirmed?: boolean;
            away_starting_pitcher_confirmed?: boolean;
          };
          r3_line_movement: {
            passed: boolean;
            note: string;
            moved_toward: "home" | "away" | "flat";
            movement_points: number;
          };
          r4_weather: {
            passed: boolean;
            note: string;
            wind_mph: number;
            precip_pct: number;
            weather_flag: boolean;
          };
          r5_matchup_data: { passed: boolean; note: string };
          r6_recent_form: { passed: boolean; note: string };
          r7_situational_flags: {
            passed: boolean;
            note: string;
            back_to_back: boolean;
            rest_advantage_days: number;
            revenge_game: boolean;
            must_win: boolean;
          };
          r8_sharp_money: {
            passed: boolean;
            note: string;
            sharp_pct: number;
            public_pct: number;
            reverse_line_movement: boolean;
            sharp_side: string;
          };
        };
      }
    >({
      model: "meta-llama/llama-3.1-8b-instruct:free",
      prompt: `You are a sports betting research agent. Analyze ${game.away_team} @ ${game.home_team} (${game.sport}) and return strict JSON.

Methodology requirements:
- R1 current odds already handled elsewhere, set passed=true with short note.
- R2 injuries/lineups: include both teams, and for MLB confirm starting pitchers.
- R3 line movement: determine moved toward home/away/flat and movement_points.
- R4 weather ONLY for MLB/PGA using forecast; flag wind >15mph or precipitation risk.
- R5 matchup data: recent matchups + home/away splits (+ NBA pace/off/def ratings).
- R6 recent form: last 5, ATS and O/U trends.
- R7 situational: back-to-back, rest advantage, revenge, must-win.
- R8 sharp money: percentages and reverse line movement flag.

Search data:
R2=${JSON.stringify(r2Raw)}
R3=${JSON.stringify(r3Raw)}
R4=${JSON.stringify(r4Raw)}
R5=${JSON.stringify(r5Raw)}
R6=${JSON.stringify(r6Raw)}
R7=${JSON.stringify(r7Raw)}
R8=${JSON.stringify(r8Raw)}

Return all existing research table fields plus r_checks object with keys:
r1_current_odds,r2_injuries_lineups,r3_line_movement,r4_weather,r5_matchup_data,r6_recent_form,r7_situational_flags,r8_sharp_money`,
    });
    const usedFallback = !ai;
    if (usedFallback) {
      console.error(
        `[research] fallback-triggered game=${game.game_id}`,
        JSON.stringify({
          ai_error: "OpenRouter returned null or invalid JSON",
          search_errors: {
            r2: r2Raw.filter((r) => !r.ok).map((r) => ({ query: r.query, status: r.status, error: r.error })),
            r3: r3Raw.filter((r) => !r.ok).map((r) => ({ query: r.query, status: r.status, error: r.error })),
            r4: r4Raw.filter((r) => !r.ok).map((r) => ({ query: r.query, status: r.status, error: r.error })),
            r5: r5Raw.filter((r) => !r.ok).map((r) => ({ query: r.query, status: r.status, error: r.error })),
            r6: r6Raw.filter((r) => !r.ok).map((r) => ({ query: r.query, status: r.status, error: r.error })),
            r7: r7Raw.filter((r) => !r.ok).map((r) => ({ query: r.query, status: r.status, error: r.error })),
            r8: r8Raw.filter((r) => !r.ok).map((r) => ({ query: r.query, status: r.status, error: r.error })),
          },
        }),
      );
    }

    const research: ResearchRow = {
      ...fallback,
      ...ai,
      game_id: game.game_id,
      captured_at: new Date().toISOString(),
      sharp_pct: safeNumber(ai?.sharp_pct, fallback.sharp_pct),
      public_pct: safeNumber(ai?.public_pct, fallback.public_pct),
      weather_wind_mph: safeNumber(ai?.weather_wind_mph, fallback.weather_wind_mph),
      weather_precip_pct: safeNumber(
        ai?.weather_precip_pct,
        fallback.weather_precip_pct,
      ),
      rest_days_home: safeNumber(ai?.rest_days_home, fallback.rest_days_home),
      rest_days_away: safeNumber(ai?.rest_days_away, fallback.rest_days_away),
      consensus_total: safeNumber(ai?.consensus_total, fallback.consensus_total),
      consensus_spread: safeNumber(ai?.consensus_spread, fallback.consensus_spread),
    };

    const checksFromAi = ai?.r_checks;
    const rChecks = checksFromAi || {
      r1_current_odds: { passed: true, note: "Handled by fetch-games." },
      r2_injuries_lineups: {
        passed: false,
        note: "Fallback used; injuries unavailable.",
        key_player_out_or_questionable: false,
      },
      r3_line_movement: {
        passed: false,
        note: "Fallback used; movement unavailable.",
        moved_toward: "flat" as const,
        movement_points: 0,
      },
      r4_weather: {
        passed: !isWeatherSport,
        note: isWeatherSport ? "Fallback used; weather unavailable." : "Not required for this sport.",
        wind_mph: research.weather_wind_mph,
        precip_pct: research.weather_precip_pct,
        weather_flag: false,
      },
      r5_matchup_data: {
        passed: false,
        note: "Fallback used; matchup data unavailable.",
      },
      r6_recent_form: { passed: false, note: "Fallback used; form data unavailable." },
      r7_situational_flags: {
        passed: false,
        note: "Fallback used; situational data unavailable.",
        back_to_back: false,
        rest_advantage_days: 0,
        revenge_game: false,
        must_win: false,
      },
      r8_sharp_money: {
        passed: false,
        note: "Fallback used; sharp/public data unavailable.",
        sharp_pct: research.sharp_pct,
        public_pct: research.public_pct,
        reverse_line_movement: false,
        sharp_side: research.sharp_side,
      },
    };

    console.log(
      `[research] result game=${game.game_id}`,
      JSON.stringify({
        source: usedFallback ? "fallback" : "ai",
        sharp_pct: research.sharp_pct,
        public_pct: research.public_pct,
        line_movement_direction: research.line_movement_direction,
        back_to_back: research.back_to_back,
        key_player_out: research.key_player_out,
        home_injuries: research.home_injuries,
        away_injuries: research.away_injuries,
      }),
    );

    await supabaseAdmin.from("research").insert(research);

    const checks = {
      r1_current_odds: Boolean(rChecks.r1_current_odds?.passed),
      r2_injuries_lineups: Boolean(rChecks.r2_injuries_lineups?.passed),
      r3_line_movement: Boolean(rChecks.r3_line_movement?.passed),
      r4_weather: Boolean(rChecks.r4_weather?.passed),
      r5_matchup_data: Boolean(rChecks.r5_matchup_data?.passed),
      r6_recent_form: Boolean(rChecks.r6_recent_form?.passed),
      r7_situational_flags: Boolean(rChecks.r7_situational_flags?.passed),
      r8_sharp_money: Boolean(rChecks.r8_sharp_money?.passed),
    };
    const rChecksPassed = Object.values(checks).filter(Boolean).length;

    return NextResponse.json({
      ok: true,
      research,
      used_fallback: usedFallback,
      research_source: usedFallback ? "fallback" : "ai",
      r_checks_passed: rChecksPassed,
      r_checks: rChecks,
      checks,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: "research agent failed", details: String(error) },
      { status: 500 },
    );
  }
}
