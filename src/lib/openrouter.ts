export async function callOpenRouter<T>(params: {
  model: string;
  prompt: string;
  system?: string;
}): Promise<T | null> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return null;
  }

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: params.model,
        messages: [
          {
            role: "system",
            content:
              params.system ||
              "Return strict JSON only. Do not include markdown fences.",
          },
          { role: "user", content: params.prompt },
        ],
      }),
    });

    if (!response.ok) return null;
    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== "string") return null;
    return JSON.parse(content) as T;
  } catch {
    return null;
  }
}
