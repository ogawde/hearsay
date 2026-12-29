import type { z } from "zod";
import { gatewayUrl } from "./connectors";

// Free-tier models get busy or run out of quota, so fall through the list.
const MODELS = (process.env.GEMINI_MODELS ?? "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3-flash-preview,gemini-4-helium").split(",");

const restingUntil = new Map<string, number>();

/** Asks Gemini for JSON and validates it, trying the next model on failure. */
export async function askJson<T>(prompt: string, schema: z.ZodType<T>): Promise<T> {
  const base = await gatewayUrl("gemini");
  let lastError = "";
  const isResting = (m: string) => (restingUntil.get(m) ?? 0) > Date.now();
  // Models that just hit their quota go to the back of the line.
  for (const model of [...MODELS.filter((m) => !isResting(m)), ...MODELS.filter(isResting)]) {
    try {
      const res = await fetch(`${base}/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
            thinkingConfig: { thinkingLevel: "low" },
          },
        }),
        signal: AbortSignal.timeout(35_000),
      });
      if (res.status === 429) restingUntil.set(model, Date.now() + 10 * 60_000);
      if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
      const data = await res.json();
      const parts: { text?: string; thought?: boolean }[] = data.candidates?.[0]?.content?.parts ?? [];
      const text = parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("");
      return schema.parse(JSON.parse(text));
    } catch (err) {
      lastError = `${model}: ${err instanceof Error ? err.message : String(err)}`;
      console.warn("Gemini attempt failed", lastError);
    }
  }
  throw new Error(`All Gemini models failed. ${lastError}`);
}
