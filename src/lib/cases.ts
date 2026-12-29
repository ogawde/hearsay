import fs from "node:fs";
import path from "node:path";
import { deleteExpiredCases, getCase, newId, saveCase, takeQuota, updateCase } from "./db";
import { isRunning, UserError } from "./jobs";
import { LIMITS } from "./limits";
import type { CaseFile, Witness } from "./types";

export type SampleFixture = { before: CaseFile; after: CaseFile | null };

function fixture<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), "fixtures", `${name}.json`), "utf8")) as T;
}

export const sampleFixture = () => fixture<SampleFixture>("sample");
export const sceneFixture = () => fixture<CaseFile>("scene");

export function emptyCase(kind: CaseFile["kind"], title: string, prompt: string, witnesses: Witness[]): CaseFile {
  return {
    id: newId(),
    shareId: newId(),
    audioDir: newId(),
    kind,
    title,
    prompt,
    createdAt: Date.now(),
    expiresAt: Date.now() + LIMITS.ttlHours * 3600_000,
    status: "collecting",
    stage: "",
    error: null,
    witnesses,
    recordings: [],
    topics: [],
    followUps: [],
    reel: null,
    rejectedQuotes: 0,
    log: [],
  };
}

export function createCase(visitorKey: string, input: { kind: "scene" } | { kind: "custom"; title: string; prompt: string; names: string[] }) {
  deleteExpiredCases();
  if (!takeQuota(`visitor:${visitorKey}`, LIMITS.casesPerVisitorPerDay)) {
    throw new UserError("You've started a lot of stories today. Try again tomorrow, or replay the sample story.");
  }
  let file: CaseFile;
  if (input.kind === "scene") {
    const base = sceneFixture();
    const witnesses = [
      ...base.witnesses.map((w) => ({ ...w, token: newId() })),
      { id: "you", name: "You", token: newId(), isVisitor: true },
    ];
    file = { ...emptyCase("scene", base.title, base.prompt, witnesses), recordings: base.recordings };
  } else {
    const witnesses = input.names.map((name, i) => ({ id: `w${i + 1}`, name, token: newId() }));
    file = emptyCase("custom", input.title, input.prompt, witnesses);
  }
  saveCase(file);
  return file;
}

/** Loads a case and recovers it if the server restarted mid-job. */
export function loadCase(id: string) {
  const file = getCase(id);
  if (file?.status === "processing" && !isRunning(id)) {
    return updateCase(id, (f) => {
      f.status = f.topics.length ? "ready" : "failed";
      f.stage = "";
      f.error = "We got interrupted. Please try again.";
    });
  }
  return file;
}

/** What a witness may see: their own recordings and questions only. */
export function witnessView(file: CaseFile, token: string) {
  const witness = file.witnesses.find((w) => w.token === token)!;
  return {
    title: file.title,
    prompt: file.prompt,
    name: witness.name,
    status: file.status,
    stage: file.stage,
    error: file.error,
    // Only people who took part get the result, and only once it exists.
    resultPath: file.status === "ready" && file.topics.length && file.recordings.some((r) => r.witnessId === witness.id) ? `/v/${file.shareId}` : null,
    canRecord: file.status === "collecting" || file.status === "failed",
    statement: file.recordings.find((r) => r.witnessId === witness.id && r.kind === "statement")?.transcript ?? null,
    question: file.followUps.find((q) => q.witnessId === witness.id && q.status === "open") ?? null,
    lastOutcome:
      [...file.followUps].reverse().find((q) => q.witnessId === witness.id && q.status === "answered")?.outcome ?? null,
  };
}

export type WitnessView = ReturnType<typeof witnessView>;

export function sharedView(file: CaseFile): CaseFile {
  return {
    ...file,
    id: "",
    witnesses: file.witnesses.map((w) => ({ ...w, token: "" })),
    followUps: [],
    log: [],
    error: null,
  };
}
