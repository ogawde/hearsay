import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { AUDIO_DIR } from "./db";
import { LIMITS } from "./limits";
import type { ReelSegment } from "./types";

const run = promisify(execFile);

export function audioPath(url: string) {
  if (url.startsWith("/fixtures/")) return path.join(process.cwd(), "public", "fixtures", path.basename(url));
  const [caseId, name] = url.replace("/api/audio/", "").split("/");
  return path.join(AUDIO_DIR, path.basename(caseId), path.basename(name));
}

export async function caseAudio(caseId: string, name: string) {
  await fs.mkdir(path.join(AUDIO_DIR, caseId), { recursive: true });
  const url = `/api/audio/${caseId}/${name}`;
  return { url, file: audioPath(url) };
}

async function ffmpeg(args: string[]) {
  return run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], {
    encoding: "buffer",
    maxBuffer: 50 * 1024 * 1024,
    timeout: 60_000,
  });
}

/** Converts any upload to mono mp3 and measures its waveform. */
export async function normalizeAudio(input: Buffer, output: string) {
  const tmp = `${output}.src`;
  await fs.writeFile(tmp, input);
  try {
    await ffmpeg([
      "-protocol_whitelist", "file",
      // Only real media containers, so playlist files can't pull in other files.
      "-format_whitelist", "mov,matroska,mp3,wav,ogg,flac,aac,amr,caf,aiff,asf",
      "-i", tmp,
      "-vn",
      "-t", String(LIMITS.maxSeconds + 5),
      "-ac", "1",
      "-ar", "24000",
      "-af", "loudnorm=I=-18:TP=-2",
      "-b:a", "64k",
      output,
    ]);
  } finally {
    await fs.rm(tmp, { force: true });
  }
  return measure(output);
}

export async function measure(file: string) {
  const rate = 4000;
  const { stdout } = await ffmpeg(["-i", file, "-f", "s16le", "-ac", "1", "-ar", String(rate), "pipe:1"]);
  const samples = Math.floor(stdout.length / 2);
  const bars = 120;
  const size = Math.max(1, Math.floor(samples / bars));
  const raw: number[] = [];
  for (let b = 0; b < bars; b++) {
    let sum = 0;
    let n = 0;
    for (let i = b * size; i < Math.min(samples, (b + 1) * size); i++) {
      const v = stdout.readInt16LE(i * 2);
      sum += v * v;
      n++;
    }
    raw.push(n ? Math.sqrt(sum / n) : 0);
  }
  const max = Math.max(1, ...raw);
  return {
    duration: samples / rate,
    peaks: raw.map((v) => Math.round((v / max) * 100) / 100),
  };
}

export type ReelPart = { url: string; start?: number; end?: number; topicId: string; claimId: string | null };

/** Joins narration and witness clips into one mp3 so playback works on every phone. */
export async function buildReel(parts: ReelPart[], output: string) {
  const gap = 0.35;
  const args: string[] = [];
  const filters: string[] = [];
  const segments: ReelSegment[] = [];
  let cursor = 0;
  for (const [i, part] of parts.entries()) {
    const file = audioPath(part.url);
    const start = part.start ?? 0;
    const end = part.end ?? (await measure(file)).duration;
    const length = end - start;
    args.push("-ss", start.toFixed(2), "-t", length.toFixed(2), "-i", file);
    filters.push(
      `[${i}:a]aresample=24000,aformat=channel_layouts=mono,afade=t=in:d=0.05,apad=pad_dur=${gap}[a${i}]`,
    );
    segments.push({ start: cursor, end: cursor + length + gap, topicId: part.topicId, claimId: part.claimId });
    cursor += length + gap;
  }
  const joined = parts.map((_, i) => `[a${i}]`).join("");
  filters.push(`${joined}concat=n=${parts.length}:v=0:a=1[out]`);
  await ffmpeg([...args, "-filter_complex", filters.join(";"), "-map", "[out]", "-b:a", "64k", output]);
  return segments;
}
