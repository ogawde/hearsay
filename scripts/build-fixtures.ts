// Builds the demo cases through the real pipeline. Run on the Sprite:
// DATA_DIR=/tmp/hearsay-fixtures npx tsx scripts/build-fixtures.ts
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { SAMPLE_SCRIPT, SCENE_SCRIPT, type ScriptedWitness } from "../src/content/scripts";
import { emptyCase } from "../src/lib/cases";
import { AUDIO_DIR, getCase, saveCase } from "../src/lib/db";
import { speak } from "../src/lib/deepgram";
import { askJson } from "../src/lib/gemini";
import { hearAnswer, investigate, record } from "../src/lib/jobs";
import type { CaseFile, Recording, Word } from "../src/lib/types";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Demo only: lays the known script over Deepgram's timings so misheard words don't show. */
function align(rec: Recording, script: string): Recording {
  const want = script.split(/\s+/);
  const got = rec.words;
  const n = want.length, m = got.length;
  const cost = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  const sub = (i: number, j: number) => (norm(want[i]) === norm(got[j].text) ? 0 : 1);
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      cost[i][j] = Math.min(cost[i - 1][j - 1] + sub(i - 1, j - 1), cost[i - 1][j] + 1, cost[i][j - 1] + 1);
  if (cost[n][m]) console.log(`fixed ${cost[n][m]} words in: ${rec.transcript}`);

  const words: Word[] = new Array(n);
  let i = n, j = m;
  while (i > 0) {
    if (j > 0 && cost[i][j] === cost[i - 1][j - 1] + sub(i - 1, j - 1)) {
      words[i - 1] = { ...got[j - 1], text: want[i - 1] };
      i--; j--;
    } else if (cost[i][j] === cost[i - 1][j] + 1) {
      const t = got[j]?.start ?? rec.duration;
      words[i - 1] = { text: want[i - 1], start: Math.max(0, t - 0.2), end: t };
      i--;
    } else j--;
  }
  return { ...rec, words, transcript: want.join(" ") };
}

async function build(kind: CaseFile["kind"], script: { title: string; prompt: string; witnesses: ScriptedWitness[] }) {
  const file = emptyCase(
    kind,
    script.title,
    script.prompt,
    script.witnesses.map((w) => ({ id: w.id, name: w.name, token: "", isScripted: true })),
  );
  file.expiresAt = null;
  for (const w of script.witnesses) {
    file.recordings.push(align(await record(file.audioDir, w.id, "statement", { audio: await speak(w.text, w.voice) }), w.text));
  }
  return file;
}

function publish<T>(file: CaseFile, value: T): T {
  const dir = path.join(AUDIO_DIR, file.audioDir);
  fs.mkdirSync("public/fixtures", { recursive: true });
  for (const name of fs.readdirSync(dir)) fs.copyFileSync(path.join(dir, name), path.join("public/fixtures", name));
  return JSON.parse(JSON.stringify(value).replaceAll(`/api/audio/${file.audioDir}/`, "/fixtures/"));
}

async function main() {
  fs.mkdirSync("fixtures", { recursive: true });

  const scene = await build("scene", SCENE_SCRIPT);
  fs.writeFileSync("fixtures/scene.json", JSON.stringify(publish(scene, scene)));

  const sample = await build("sample", SAMPLE_SCRIPT);
  sample.id = "sample";
  saveCase(sample);
  await investigate(structuredClone(sample));
  const before = getCase("sample")!;

  let after: CaseFile | null = null;
  // Use a hand-written reply when the model asks Mike about the beach.
  const first = before.followUps[0];
  const place =
    first?.witnessId === "mike" &&
    before.topics.find((t) => t.id === first.topicId)?.claims.some((c) => c.quote.includes("Outer Banks"));
  const q = before.followUps[0];
  if (q) {
    const who = SAMPLE_SCRIPT.witnesses.find((w) => w.id === q.witnessId)!;
    const topic = before.topics.find((t) => t.id === q.topicId)!;
    const { reply } = place
      ? { reply: "Okay, fine. Mom and Dad are right, it was Myrtle Beach. I was mixing it up with the trip I took the next summer. In my defense, both places had sand and overpriced t-shirts." }
      : await askJson(
      `Write a funny, in-character spoken reply (30 to 45 words) for a fictional American family comedy. Use casual American English.
Character: ${who.name}. Their original account: ${SAMPLE_SCRIPT.witnesses.find((w) => w.id === q.witnessId)!.text}
Claims on this topic: ${topic.claims.map((c) => `${c.witnessId}: ${c.quote}`).join(" | ")}
Question: ${q.question}
The character reluctantly admits the other side was right and clearly agrees with one specific other account. Stay on this one topic, don't mention any other detail from the story, keep the joke simple, and refer to the others by name.
Return JSON {"reply":""}`,
      z.object({ reply: z.string() }),
    );
    console.log("Q:", q.question, "\nA:", reply);
    const prepared = align(await record(before.audioDir, q.witnessId, "answer", { audio: await speak(reply, who.voice) }), reply.trim());
    await hearAnswer(structuredClone(before), q.id, { prepared });
    after = getCase("sample");
  }
  fs.writeFileSync("fixtures/sample.json", JSON.stringify(publish(before, { before, after }), null, 1));
  for (const t of before.topics) console.log(t.status, "|", t.title, "|", t.claims.map((c) => `${c.witnessId}[${c.side}] ${c.quote}`).join(" || "));
  console.log("rejected", before.rejectedQuotes, "reel", before.reel?.segments.length);
  console.log(after?.log.map((l) => l.text).join("\n"));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
