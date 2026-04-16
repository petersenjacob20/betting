create extension if not exists "pgcrypto";

create table if not exists games (
  game_id text primary key,
  date date not null,
  sport text not null,
  home_team text not null,
  away_team text not null,
  start_time timestamptz not null,
  status text not null default 'scheduled',
  home_score int,
  away_score int,
  created_at timestamptz not null default now()
);

create table if not exists odds_snapshots (
  snapshot_id uuid primary key default gen_random_uuid(),
  game_id text not null references games(game_id) on delete cascade,
  captured_at timestamptz not null,
  book text not null,
  market text not null,
  line numeric,
  odds int not null,
  implied_probability numeric not null,
  line_movement numeric
);

create table if not exists research (
  research_id uuid primary key default gen_random_uuid(),
  game_id text not null references games(game_id) on delete cascade,
  captured_at timestamptz not null,
  home_injuries text not null,
  away_injuries text not null,
  key_player_out boolean not null default false,
  sharp_pct numeric not null default 50,
  public_pct numeric not null default 50,
  sharp_side text not null default 'none',
  line_movement_direction text not null default 'flat',
  weather_wind_mph numeric not null default 0,
  weather_precip_pct numeric not null default 0,
  home_last5_record text not null default '0-0',
  away_last5_record text not null default '0-0',
  back_to_back boolean not null default false,
  revenge_game boolean not null default false,
  rest_days_home int not null default 1,
  rest_days_away int not null default 1,
  consensus_total numeric not null default 0,
  consensus_spread numeric not null default 0
);

create table if not exists bets (
  bet_id uuid primary key default gen_random_uuid(),
  game_id text not null references games(game_id) on delete cascade,
  placed_at timestamptz not null,
  sport text not null,
  market text not null,
  line numeric,
  odds int not null,
  book text not null,
  implied_probability numeric not null,
  estimated_probability numeric not null,
  edge_pct numeric not null,
  sharp_aligned boolean not null default false,
  r_checks_passed int not null default 0,
  confidence text not null default 'MEDIUM',
  flat_bet numeric not null default 20,
  bankroll_at_time numeric not null,
  result text not null default 'pending',
  actual_score text,
  profit_loss numeric,
  closing_odds int,
  clv numeric,
  bet_type text not null
);

create table if not exists insights (
  insight_id uuid primary key default gen_random_uuid(),
  generated_at timestamptz not null,
  sample_size int not null,
  win_rate_overall numeric not null,
  roi_overall numeric not null,
  win_rate_by_sport jsonb not null,
  win_rate_by_market jsonb not null,
  best_conditions jsonb not null,
  worst_conditions jsonb not null,
  recommended_edge_threshold numeric not null,
  raw_analysis text not null
);

create table if not exists bankroll (
  id uuid primary key default gen_random_uuid(),
  current_balance numeric not null default 1000,
  starting_balance numeric not null default 1000,
  total_bets int not null default 0,
  total_won int not null default 0,
  total_lost int not null default 0,
  updated_at timestamptz not null default now()
);
