import { gatewayUrl } from "./connectors";
import type { Word } from "./types";

export const JUDGE_VOICE = "aura-2-apollo-en";

/** Posts to Deepgram through the gateway, retrying brief outages. */
async function post(path: string, contentType: string, body: string | Uint8Array<ArrayBuffer>) {
  const base = await gatewayUrl("deepgram");
  let error = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, attempt * 1500));
    try {
      const res = await fetch(`${base}${path}`, {
        method: "POST",
        headers: { "Content-Type": contentType },
        body,
        signal: AbortSignal.timeout(60_000),
      });
      if (res.ok) return res;
      error = `Deepgram failed (${res.status}): ${await res.text()}`;
      if (res.status < 500 && res.status !== 429) break;
    } catch (err) {
      error = `Deepgram unreachable: ${err}`;
    }
  }
  throw new Error(error);
}

export async function transcribe(audio: Buffer) {
  const res = await post("/v1/listen?model=nova-3&smart_format=true&punctuate=true&language=en", "audio/mpeg", new Uint8Array(audio));
  const data = await res.json();
  const alt = data.results.channels[0].alternatives[0];
  const words: Word[] = alt.words.map(
    (w: { word: string; punctuated_word?: string; start: number; end: number }) => ({
      text: (w.punctuated_word ?? w.word).replace(/^0(\d:\d\d)/, "$1"),
      start: w.start,
      end: w.end,
    }),
  );
  return { words, transcript: words.map((w) => w.text).join(" ") };
}

export async function speak(text: string, voice = JUDGE_VOICE) {
  const res = await post(`/v1/speak?model=${voice}&encoding=mp3`, "application/json", JSON.stringify({ text: text.slice(0, 1900) }));
  return Buffer.from(await res.arrayBuffer());
}
