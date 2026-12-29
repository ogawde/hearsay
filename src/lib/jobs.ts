import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import { analyse, nextFollowUp, weighAnswer } from "./agent";
import { audioPath, buildReel, caseAudio, normalizeAudio, type ReelPart } from "./audio";
import { newId, takeQuota, updateCase } from "./db";
import { speak, transcribe } from "./deepgram";
import { LIMITS } from "./limits";
import type { CaseFile, Recording } from "./types";

const g = globalThis as unknown as { hearsayJobs?: Set<string> };
const running = (g.hearsayJobs ??= new Set());

function keepAwake(args: string[]) {
  execFile("/.sprite/bin/sprite-env", ["keep-awake", ...args], () => {});
}

export function log(file: CaseFile, text: string) {
  file.log.push({ at: Date.now(), text });
}

export type Input = { audio: Buffer } | { text: string };

export async function record(audioDir: string, witnessId: string, kind: Recording["kind"], input: Input): Promise<Recording> {
  const id = newId(8);
  if ("text" in input) {
    const words = input.text.split(/\s+/).filter(Boolean).map((text) => ({ text, start: 0, end: 0 }));
    return { id, witnessId, kind, audioUrl: null, duration: 0, peaks: [], words, transcript: words.map((w) => w.text).join(" ") };
  }
  const { url, file } = await caseAudio(audioDir, `${id}.mp3`);
  let measured;
  try {
    measured = await normalizeAudio(input.audio, file);
  } catch {
    throw new UserError("That file couldn't be read as audio. Try recording again or upload an mp3, m4a or wav.");
  }
  const { words, transcript } = await transcribe(await fs.readFile(file));
  if (words.length < 3) {
    await fs.rm(file, { force: true });
    throw new UserError("We couldn't hear enough words in that recording. Please try again.");
  }
  return { id, witnessId, kind, audioUrl: url, ...measured, words, transcript };
}

export class UserError extends Error {}

/** Voices the judge's lines and cuts the dispute reel. Failures here don't block the case. */
export async function produceReel(file: CaseFile) {
  const recs = new Map(file.recordings.map((r) => [r.id, r]));
  const disputes = file.topics
    .filter((t) => t.status === "disputed" && t.claims.filter((c) => recs.get(c.recordingId)?.audioUrl).length >= 2)
    .slice(0, 4);
  const parts: ReelPart[] = [];
  try {
    await Promise.all(
      disputes.map(async (t) => {
        if (t.narrationUrl) return;
        const { url, file: out } = await caseAudio(file.audioDir, `${newId(6)}.mp3`);
        await fs.writeFile(out, await speak(t.narration));
        t.narrationUrl = url;
      }),
    );
    for (const t of disputes) {
      const clips = t.claims.filter((c) => recs.get(c.recordingId)?.audioUrl);
      parts.push({ url: t.narrationUrl!, topicId: t.id, claimId: null });
      for (const c of clips) {
        parts.push({ url: recs.get(c.recordingId)!.audioUrl!, start: c.start, end: c.end, topicId: t.id, claimId: c.id });
      }
    }
    if (!parts.length) return null;
    const { url, file: out } = await caseAudio(file.audioDir, `reel-${newId(6)}.mp3`);
    return { audioUrl: url, segments: await buildReel(parts, out) };
  } catch (err) {
    console.error("Reel failed", err);
    return null;
  }
}

export function isRunning(id: string) {
  return running.has(id);
}

/** Runs work after the response is sent, holding the Sprite awake until it ends. */
export function startJob(id: string, stage: string, work: (file: CaseFile) => Promise<void>) {
  running.add(id);
  const file = updateCase(id, (f) => {
    f.status = "processing";
    f.stage = stage;
    f.error = null;
  })!;
  keepAwake(["--for", "5m"]);
  work(file)
    .catch((err) => {
      console.error(err);
      updateCase(id, (f) => {
        f.status = f.topics.length ? "ready" : "failed";
        f.stage = "";
        f.error =
          err instanceof UserError
            ? err.message
            : "Hearsay couldn't reach its AI services. Please try again in a minute.";
      });
    })
    .finally(() => {
      running.delete(id);
      if (!running.size) keepAwake(["--release"]);
    });
}

const setStage = (id: string, stage: string) => updateCase(id, (f) => void (f.stage = stage));

export async function investigate(file: CaseFile) {
  if (!takeQuota("analyses", LIMITS.analysesPerDay)) {
    throw new UserError("We've settled all the stories we can today. The sample story still works.");
  }
  setStage(file.id, "Comparing accounts");
  const { topics, followUps, rejected } = await analyse(file);
  setStage(file.id, "Checking every quote against the recordings");
  file.topics = topics;
  file.followUps = followUps;
  file.rejectedQuotes = rejected;
  setStage(file.id, "Putting the highlights together");
  file.reel = await produceReel(file);

  const disputes = topics.filter((t) => t.status === "disputed").length;
  const quotes = topics.reduce((n, t) => n + t.claims.length, 0);
  updateCase(file.id, (f) => {
    Object.assign(f, { topics, followUps, rejectedQuotes: rejected, reel: file.reel, status: "ready", stage: "" });
    log(f, `Compared ${file.recordings.length} accounts and found ${disputes} disagreement${disputes === 1 ? "" : "s"}.`);
    log(f, `Verified ${quotes} quotes against the transcripts${rejected ? ` and threw out ${rejected} that didn't match` : ""}.`);
    const q = followUps[0];
    if (q) log(f, `Chose to ask ${nameOf(f, q.witnessId)}. ${q.reason}`);
  });
}

export async function hearAnswer(file: CaseFile, followUpId: string, input: Input | { prepared: Recording }) {
  const followUp = file.followUps.find((q) => q.id === followUpId)!;
  if (!takeQuota("analyses", LIMITS.analysesPerDay)) {
    throw new UserError("We've settled all the stories we can today. Please come back tomorrow.");
  }
  const answer = "prepared" in input ? input.prepared : await record(file.audioDir, followUp.witnessId, "answer", input);
  setStage(file.id, "Weighing the answer");
  file.recordings.push(answer);
  const { topic, outcome } = await weighAnswer(file, followUp, answer);
  Object.assign(followUp, { status: "answered", answerRecordingId: answer.id, outcome });
  const next = file.kind === "sample" ? null : nextFollowUp(file, file.topics, file.followUps);
  if (next) file.followUps.push(next);
  if (topic.claims.some((c) => c.recordingId === answer.id)) {
    setStage(file.id, "Updating the highlights");
    file.reel = await produceReel(file);
  }

  updateCase(file.id, (f) => {
    Object.assign(f, { recordings: file.recordings, topics: file.topics, followUps: file.followUps, reel: file.reel, status: "ready", stage: "" });
    log(f, `Revisited the story after ${nameOf(f, followUp.witnessId)} answered. ${outcome}`);
    if (topic.status === "settled") log(f, `Marked "${topic.title}" as settled.`);
    if (next) log(f, `Now asking ${nameOf(f, next.witnessId)} about "${f.topics.find((t) => t.id === next.topicId)?.title}".`);
  });
}

export async function dropRecording(rec: Recording) {
  if (rec.audioUrl?.startsWith("/api/audio/")) await fs.rm(audioPath(rec.audioUrl), { force: true });
}

const nameOf = (f: CaseFile, id: string) => {
  const w = f.witnesses.find((x) => x.id === id);
  return w?.isVisitor ? "you" : (w?.name ?? "a witness");
};
