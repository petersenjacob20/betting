import { NextResponse } from "next/server";
import { chunkArray } from "@/lib/utils";

type FetchGamesResponse = {
  games: {
    game_id: string;
    sport: string;
    home_team: string;
    away_team: string;
  }[];
};

export const maxDuration = 300;

export async function POST(request: Request) {
  try {
    const origin = new URL(request.url).origin;
    const fetchGamesRes = await fetch(`${origin}/api/agents/fetch-games`, {
      method: "POST",
    });
    const fetchGamesData = (await fetchGamesRes.json()) as FetchGamesResponse;
    const games = fetchGamesData.games || [];
    const alerts: unknown[] = [];
    let researched = 0;
    let researchRealDataGames = 0;
    let researchFallbackGames = 0;
    let logged = 0;

    for (const batch of chunkArray(games, 5)) {
      const researchedBatch = await Promise.all(
        batch.map(async (game) => {
          try {
            const res = await fetch(`${origin}/api/agents/research`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ game }),
            });
            const data = await res.json();
            if (data.ok) {
              researched += 1;
              if (data.used_fallback) researchFallbackGames += 1;
              else researchRealDataGames += 1;
            }
            console.log(
              `[orchestrate] research game=${game.game_id} ok=${Boolean(data.ok)} data=${JSON.stringify(
                data.research || null,
              )}`,
            );
            return {
              game,
              research: data.research,
              r_checks_passed: Number(data.r_checks_passed || 0),
              r_checks: data.r_checks || null,
            };
          } catch {
            console.log(`[orchestrate] research game=${game.game_id} failed`);
            return { game, research: null, r_checks_passed: 0, r_checks: null };
          }
        }),
      );

      const detectBatch = await Promise.all(
        researchedBatch.map(async ({ game, research, r_checks_passed, r_checks }) => {
          if (!research) return null;
          try {
            const res = await fetch(`${origin}/api/agents/detect-edge`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ game, research, r_checks_passed, r_checks }),
            });
            const data = await res.json();
            if (data.ok) logged += Number(data.logged_bets || 0);
            if (Array.isArray(data.alerts) && data.alerts.length > 0) {
              alerts.push(...data.alerts);
            }
            return data;
          } catch {
            return null;
          }
        }),
      );
      void detectBatch;
    }

    return NextResponse.json({
      ok: true,
      games_analyzed: games.length,
      research_completed: researched,
      research_real_data_games: researchRealDataGames,
      research_fallback_games: researchFallbackGames,
      research_quality_pct:
        researched > 0 ? Number(((researchRealDataGames / researched) * 100).toFixed(1)) : 0,
      bets_logged: logged,
      edges_found: alerts.length,
      alerts,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: "orchestrator failed", details: String(error) },
      { status: 500 },
    );
  }
}
