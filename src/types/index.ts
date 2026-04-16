export type SportKey =
  | "baseball_mlb"
  | "basketball_nba"
  | "golf_pga_tour"
  | "americanfootball_nfl"
  | "icehockey_nhl"
  | "basketball_ncaab";

export type Confidence = "HIGH" | "MEDIUM" | "LOW";
export type BetResult = "pending" | "won" | "lost" | "push";

export interface GameRow {
  game_id: string;
  date: string;
  sport: string;
  home_team: string;
  away_team: string;
  start_time: string;
  status: string;
  home_score: number | null;
  away_score: number | null;
  created_at?: string;
}

export interface OddsSnapshotRow {
  snapshot_id?: string;
  game_id: string;
  captured_at: string;
  book: string;
  market: string;
  line: number | null;
  odds: number;
  implied_probability: number;
  line_movement: number | null;
}

export interface ResearchRow {
  research_id?: string;
  game_id: string;
  captured_at: string;
  home_injuries: string;
  away_injuries: string;
  key_player_out: boolean;
  sharp_pct: number;
  public_pct: number;
  sharp_side: string;
  line_movement_direction: string;
  weather_wind_mph: number;
  weather_precip_pct: number;
  home_last5_record: string;
  away_last5_record: string;
  back_to_back: boolean;
  revenge_game: boolean;
  rest_days_home: number;
  rest_days_away: number;
  consensus_total: number;
  consensus_spread: number;
}

export interface BetRow {
  bet_id?: string;
  game_id: string;
  placed_at: string;
  sport: string;
  market: string;
  line: number | null;
  odds: number;
  book: string;
  implied_probability: number;
  estimated_probability: number;
  edge_pct: number;
  sharp_aligned: boolean;
  r_checks_passed: number;
  confidence: Confidence;
  flat_bet?: number;
  bankroll_at_time: number;
  result?: BetResult;
  actual_score: string | null;
  profit_loss: number | null;
  closing_odds: number | null;
  clv: number | null;
  bet_type: string;
}

export interface InsightsRow {
  insight_id?: string;
  generated_at: string;
  sample_size: number;
  win_rate_overall: number;
  roi_overall: number;
  win_rate_by_sport: Record<string, number>;
  win_rate_by_market: Record<string, number>;
  best_conditions: Record<string, unknown>;
  worst_conditions: Record<string, unknown>;
  recommended_edge_threshold: number;
  raw_analysis: string;
}

export interface BankrollRow {
  id?: string;
  current_balance: number;
  starting_balance: number;
  total_bets: number;
  total_won: number;
  total_lost: number;
  updated_at?: string;
}
