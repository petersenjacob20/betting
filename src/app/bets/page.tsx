import { supabaseAdmin } from "@/lib/supabase";

export default async function BetsPage() {
  const { data } = await supabaseAdmin
    .from("bets")
    .select(`
      *,
      games (
        home_team,
        away_team
      )
    `)
    .order("placed_at", { ascending: false })
    .limit(5000);
  const bets = data ?? [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Bets Table</h1>
      <div className="overflow-x-auto rounded-xl border border-zinc-800">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-zinc-900 text-zinc-300">
            <tr>
              {[
                "Game",
                "Sport",
                "Market",
                "Line",
                "Odds",
                "Implied%",
                "Estimated%",
                "Edge%",
                "Sharp",
                "R-checks",
                "Confidence",
                "Result",
                "P&L",
                "CLV",
              ].map((h) => (
                <th key={h} className="px-3 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bets.map((b) => (
              <tr key={b.bet_id} className="border-t border-zinc-800">
                <td className="px-3 py-2">
                  {b.games?.away_team && b.games?.home_team
                    ? `${b.games.away_team} @ ${b.games.home_team}`
                    : b.game_id}
                </td>
                <td className="px-3 py-2">{b.sport}</td>
                <td className="px-3 py-2">{b.market}</td>
                <td className="px-3 py-2">{b.line ?? "-"}</td>
                <td className="px-3 py-2">{b.odds}</td>
                <td className="px-3 py-2">{(Number(b.implied_probability) * 100).toFixed(2)}</td>
                <td className="px-3 py-2">{(Number(b.estimated_probability) * 100).toFixed(2)}</td>
                <td className="px-3 py-2">{Number(b.edge_pct).toFixed(2)}</td>
                <td className="px-3 py-2">{b.sharp_aligned ? "Yes" : "No"}</td>
                <td className="px-3 py-2">{b.r_checks_passed}</td>
                <td className="px-3 py-2">{b.confidence}</td>
                <td
                  className={`px-3 py-2 ${
                    b.result === "won"
                      ? "text-emerald-400"
                      : b.result === "lost"
                        ? "text-red-400"
                        : "text-yellow-300"
                  }`}
                >
                  {b.result}
                </td>
                <td className="px-3 py-2">{b.profit_loss ?? "-"}</td>
                <td className="px-3 py-2">{b.clv ?? "-"}</td>
              </tr>
            ))}
            {bets.length === 0 ? (
              <tr>
                <td colSpan={14} className="px-3 py-6 text-center text-zinc-400">
                  No bets found.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
