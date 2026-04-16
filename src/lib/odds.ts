import { americanOddsToImpliedProbability } from "@/lib/utils";
import type { GameRow, OddsSnapshotRow, SportKey } from "@/types";

const SPORTS: SportKey[] = [
  "baseball_mlb",
  "basketball_nba",
  "golf_pga_tour",
  "americanfootball_nfl",
  "icehockey_nhl",
  "basketball_ncaab",
];

type OddsGame = {
  id: string;
  sport_key: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  scores?: { name: string; score: number }[];
  bookmakers?: {
    key: string;
    title: string;
    markets: {
      key: string;
      outcomes: { name: string; price: number; point?: number }[];
    }[];
  }[];
};

export async function fetchAllSportsGames() {
  const apiKey = process.env.ODDS_API_KEY || process.env.the_odds_api_key;
  if (!apiKey) return { games: [] as GameRow[], snapshots: [] as OddsSnapshotRow[] };

  const nowDate = new Date();
  const cutoffDate = new Date(nowDate.getTime() + 24 * 60 * 60 * 1000);
  const now = nowDate.toISOString();
  const games: GameRow[] = [];
  const snapshots: OddsSnapshotRow[] = [];

  await Promise.all(
    SPORTS.map(async (sport) => {
      try {
        const url = new URL(`https://api.the-odds-api.com/v4/sports/${sport}/odds`);
        url.searchParams.set("apiKey", apiKey);
        url.searchParams.set("regions", "us");
        url.searchParams.set("markets", "h2h,spreads,totals");
        url.searchParams.set("oddsFormat", "american");
        url.searchParams.set("dateFormat", "iso");

        const response = await fetch(url.toString());
        if (!response.ok) return;
        const data = (await response.json()) as OddsGame[];

        for (const game of data) {
          const commence = new Date(game.commence_time);
          // Keep only games in the next 24 hours.
          if (commence < nowDate || commence > cutoffDate) {
            continue;
          }

          const homeScore =
            game.scores?.find((s) => s.name === game.home_team)?.score ?? null;
          const awayScore =
            game.scores?.find((s) => s.name === game.away_team)?.score ?? null;

          games.push({
            game_id: game.id,
            date: now.slice(0, 10),
            sport: game.sport_key,
            home_team: game.home_team,
            away_team: game.away_team,
            start_time: game.commence_time,
            status: "scheduled",
            home_score: homeScore,
            away_score: awayScore,
          });

          for (const book of game.bookmakers || []) {
            for (const market of book.markets || []) {
              for (const outcome of market.outcomes || []) {
                snapshots.push({
                  game_id: game.id,
                  captured_at: now,
                  book: book.key,
                  market: market.key,
                  line: outcome.point ?? null,
                  odds: outcome.price,
                  implied_probability: americanOddsToImpliedProbability(
                    outcome.price,
                  ),
                  line_movement: null,
                });
              }
            }
          }
        }
      } catch {
        // Keep pipeline resilient per requirements.
      }
    }),
  );

  return { games, snapshots };
}
