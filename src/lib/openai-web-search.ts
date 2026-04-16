/**
 * Web research via OpenRouter using Perplexity Sonar (built-in web search).
 *
 * OpenRouter docs: https://openrouter.ai/perplexity/sonar
 * As of 2026, `perplexity/sonar` is billed per token (e.g. ~$1/M input, ~$1/M output on the model page)
 * plus a per-request web search fee — it is not part of OpenRouter's free-models pool
 * (see `openrouter/free` for that). Account credits apply; it is not a zero-cost free-tier model.
 */

export type WebSearchResult = {
  ok: boolean;
  status: number | null;
  query: string;
  error: string | null;
  snippets: string[];
  raw: unknown | null;
};

const OPENROUTER_CHAT = "https://openrouter.ai/api/v1/chat/completions";
const SONAR_MODEL = "perplexity/sonar";

let hasLoggedOpenRouterKey = false;

function getOpenRouterKey() {
  return process.env.OPENROUTER_API_KEY;
}

function logOpenRouterKeyPreview() {
  if (hasLoggedOpenRouterKey) return;
  hasLoggedOpenRouterKey = true;
  const key = getOpenRouterKey();
  if (!key) {
    console.log("[openrouter-web-search] OPENROUTER_API_KEY is missing");
    return;
  }
  console.log(`[openrouter-web-search] OPENROUTER_API_KEY loaded: ${key.slice(0, 8)}...`);
}

function extractAssistantText(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const d = data as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const content = d.choices?.[0]?.message?.content;
  return typeof content === "string" ? content : "";
}

export async function openAiWebSearch(query: string): Promise<WebSearchResult> {
  logOpenRouterKeyPreview();
  const apiKey = getOpenRouterKey();
  if (!apiKey) {
    return {
      ok: false,
      status: null,
      query,
      error: "OPENROUTER_API_KEY is missing",
      snippets: [],
      raw: null,
    };
  }

  try {
    const response = await fetch(OPENROUTER_CHAT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: SONAR_MODEL,
        messages: [
          {
            role: "system",
            content:
              "You have access to current web information. Answer with concise factual notes only: one short point per line, no preamble.",
          },
          {
            role: "user",
            content: `Search and summarize for sports betting research:\n\n${query}`,
          },
        ],
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        query,
        error: `OpenRouter non-200 response: ${response.status}`,
        snippets: [],
        raw: data,
      };
    }

    const text = extractAssistantText(data);
    const snippets = text
      .split("\n")
      .map((line) => line.trim().replace(/^[-*•]\s*/, ""))
      .filter(Boolean)
      .slice(0, 5);

    return {
      ok: true,
      status: response.status,
      query,
      error: null,
      snippets,
      raw: data,
    };
  } catch (error) {
    return {
      ok: false,
      status: null,
      query,
      error: error instanceof Error ? error.stack || error.message : String(error),
      snippets: [],
      raw: null,
    };
  }
}
