import { NextResponse } from "next/server";
import { openAiWebSearch } from "@/lib/openai-web-search";

export const maxDuration = 300;

export async function GET() {
  const query = "Cubs injury report today";
  const result = await openAiWebSearch(query);

  // This mirrors the exact helper path used by the research agent.
  const mockGame = {
    away_team: "Chicago Cubs",
    home_team: "St. Louis Cardinals",
  };
  const researchStyleQuery = `${mockGame.home_team} injury report today`;
  const researchStyleResult = await openAiWebSearch(researchStyleQuery);

  return NextResponse.json({
    basic_test: {
      ok: result.ok,
      query,
      status: result.status,
      error: result.error,
      snippets: result.snippets,
      raw_response: result.raw,
    },
    research_path_test: {
      ok: researchStyleResult.ok,
      query: researchStyleQuery,
      status: researchStyleResult.status,
      error: researchStyleResult.error,
      snippets: researchStyleResult.snippets,
      raw_response: researchStyleResult.raw,
    },
  });
}
