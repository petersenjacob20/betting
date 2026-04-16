import { NextResponse } from "next/server";
import { fetchAllSportsGames } from "@/lib/odds";
import { supabaseAdmin } from "@/lib/supabase";

export const maxDuration = 300;

export async function POST() {
  try {
    const { games, snapshots } = await fetchAllSportsGames();

    if (games.length > 0) {
      await supabaseAdmin.from("games").upsert(games, { onConflict: "game_id" });
    }
    if (snapshots.length > 0) {
      await supabaseAdmin.from("odds_snapshots").insert(snapshots);
    }

    return NextResponse.json({
      ok: true,
      gamesFetched: games.length,
      snapshotsLogged: snapshots.length,
      games,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: "fetch-games failed", details: String(error) },
      { status: 500 },
    );
  }
}
