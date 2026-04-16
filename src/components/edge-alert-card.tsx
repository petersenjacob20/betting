type Props = {
  game: string;
  sport: string;
  market: string;
  side: string;
  line: string;
  implied: string;
  estimated: string;
  edge: string;
  signals: string[];
  checks: string;
  confidence: string;
  reasoning: string;
};

export function EdgeAlertCard(props: Props) {
  return (
    <div className="rounded-xl border border-emerald-500/30 bg-zinc-900 p-4">
      <div className="text-sm font-semibold text-emerald-400">🔥 EDGE FOUND</div>
      <div className="mt-3 space-y-1 text-sm text-zinc-200">
        <p>Game: {props.game}</p>
        <p>Sport: {props.sport}</p>
        <p>
          Market: {props.market} | Side: {props.side}
        </p>
        <p>Line: {props.line}</p>
        <p>
          Implied Prob: {props.implied} | True Prob Est: {props.estimated}
        </p>
        <p className="font-semibold text-emerald-300">Edge: +{props.edge}</p>
        <p>Key Signals: {props.signals.join(", ") || "N/A"}</p>
        <p>
          R-Checks: {props.checks} | Confidence: {props.confidence}
        </p>
        <p>Flat Bet: $20</p>
        <p className="text-zinc-400">Reasoning: {props.reasoning}</p>
      </div>
    </div>
  );
}
