import { EdgeAlertCard } from "@/components/edge-alert-card";
import { RunAnalysisButton } from "@/components/run-analysis-button";
import { StatCard } from "@/components/stat-card";
import { getDashboardData } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { bankroll, bets, alerts, stats } = await getDashboardData();
  const pnl = Number(bankroll.current_balance) - Number(bankroll.starting_balance);
  const settled = bets.filter((b) => b.result !== "pending");
  const wins = settled.filter((b) => b.result === "won").length;
  const winRate = settled.length ? (wins / settled.length) * 100 : 0;
  const stakeTotal = bets.reduce((acc, b) => acc + Number(b.flat_bet || 20), 0);
  const roi = stakeTotal
    ? (bets.reduce((acc, b) => acc + Number(b.profit_loss || 0), 0) / stakeTotal) * 100
    : 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Current Balance" value={`$${Number(bankroll.current_balance).toFixed(2)}`} />
        <StatCard label="Starting Balance" value={`$${Number(bankroll.starting_balance).toFixed(2)}`} />
        <StatCard label="P&L" value={`${pnl >= 0 ? "+" : ""}$${pnl.toFixed(2)}`} />
        <StatCard label="Win Rate / ROI" value={`${winRate.toFixed(1)}% / ${roi.toFixed(1)}%`} />
      </div>

      <RunAnalysisButton />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Games Analyzed Today" value={`${stats.gamesAnalyzedToday}`} />
        <StatCard label="Bets Logged" value={`${stats.betsLoggedToday}`} />
        <StatCard label="Edges Found" value={`${stats.edgesFoundToday}`} />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Recent Edge Alerts</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {alerts.length === 0 ? (
            <p className="text-sm text-zinc-400">No edge alerts yet. Run analysis to generate alerts.</p>
          ) : (
            alerts.map((alert) => (
              <EdgeAlertCard
                key={alert.bet_id}
                game={alert.game_id}
                sport={alert.sport}
                market={alert.market}
                side={alert.book}
                line={`${alert.line ?? "-"} (${alert.odds})`}
                implied={`${Number(alert.implied_probability * 100).toFixed(2)}%`}
                estimated={`${Number(alert.estimated_probability * 100).toFixed(2)}%`}
                edge={`${Number(alert.edge_pct).toFixed(2)}%`}
                signals={["sharp divergence", "line movement", "situational"]}
                checks={`${alert.r_checks_passed}/6`}
                confidence={alert.confidence}
                reasoning={`Research bet logged for training with ${Number(alert.edge_pct).toFixed(2)}% edge.`}
              />
            ))
          )}
        </div>
      </section>
    </div>
  );
}
