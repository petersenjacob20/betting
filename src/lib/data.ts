import { supabaseAdmin } from "@/lib/supabase";

export async function getDashboardData() {
  const today = new Date().toISOString().slice(0, 10);
  const todayStart = `${today}T00:00:00.000Z`;
  const tomorrowDate = new Date();
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
  const tomorrow = tomorrowDate.toISOString().slice(0, 10);
  const tomorrowStart = `${tomorrow}T00:00:00.000Z`;

  const [bankrollRes, betsRes, alertsRes] = await Promise.all([
    supabaseAdmin
      .from("bankroll")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabaseAdmin.from("bets").select("*").order("placed_at", { ascending: false }).limit(50),
    supabaseAdmin
      .from("bets")
      .select("*")
      .gt("edge_pct", 5)
      .in("sport", ["baseball_mlb", "basketball_nba", "golf_pga_tour"])
      .order("placed_at", { ascending: false })
      .limit(10),
  ]);

  const [gamesCountRes, betsCountRes, edgesCountRes] = await Promise.all([
    supabaseAdmin
      .from("games")
      .select("game_id", { count: "exact", head: true })
      .gte("created_at", todayStart)
      .lt("created_at", tomorrowStart),
    supabaseAdmin
      .from("bets")
      .select("bet_id", { count: "exact", head: true })
      .gte("placed_at", todayStart)
      .lt("placed_at", tomorrowStart),
    supabaseAdmin
      .from("bets")
      .select("bet_id", { count: "exact", head: true })
      .gt("edge_pct", 5)
      .in("sport", ["baseball_mlb", "basketball_nba", "golf_pga_tour"])
      .gte("placed_at", todayStart)
      .lt("placed_at", tomorrowStart),
  ]);

  return {
    bankroll:
      bankrollRes.data || {
        current_balance: 1000,
        starting_balance: 1000,
        total_bets: 0,
        total_won: 0,
        total_lost: 0,
      },
    bets: betsRes.data || [],
    alerts: alertsRes.data || [],
    stats: {
      gamesAnalyzedToday: gamesCountRes.count || 0,
      betsLoggedToday: betsCountRes.count || 0,
      edgesFoundToday: edgesCountRes.count || 0,
    },
  };
}
