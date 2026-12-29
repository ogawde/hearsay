import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { CaseFile } from "./types";

export const DATA_DIR = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
export const AUDIO_DIR = path.join(DATA_DIR, "audio");

const store = globalThis as unknown as { hearsayDb?: DatabaseSync };

function db() {
  if (store.hearsayDb) return store.hearsayDb;
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  const conn = new DatabaseSync(path.join(DATA_DIR, "hearsay.db"));
  conn.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS cases (id TEXT PRIMARY KEY, share_id TEXT UNIQUE, expires_at INTEGER, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS witness_tokens (token TEXT PRIMARY KEY, case_id TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS usage (key TEXT PRIMARY KEY, day TEXT NOT NULL, count INTEGER NOT NULL);
  `);
  store.hearsayDb = conn;
  return conn;
}

export const newId = (bytes = 12) => randomBytes(bytes).toString("base64url");

function parse(row: unknown): CaseFile | null {
  if (!row) return null;
  const file = JSON.parse((row as { body: string }).body) as CaseFile;
  return file.expiresAt && file.expiresAt < Date.now() ? null : file;
}

export function saveCase(file: CaseFile) {
  db()
    .prepare("INSERT OR REPLACE INTO cases (id, share_id, expires_at, body) VALUES (?, ?, ?, ?)")
    .run(file.id, file.shareId, file.expiresAt, JSON.stringify(file));
  const insert = db().prepare("INSERT OR IGNORE INTO witness_tokens (token, case_id) VALUES (?, ?)");
  for (const w of file.witnesses) insert.run(w.token, file.id);
}

export function getCase(id: string) {
  return parse(db().prepare("SELECT body FROM cases WHERE id = ?").get(id));
}

export function getCaseByShare(shareId: string) {
  return parse(db().prepare("SELECT body FROM cases WHERE share_id = ?").get(shareId));
}

export function getCaseByToken(token: string) {
  return parse(
    db()
      .prepare("SELECT body FROM cases JOIN witness_tokens ON cases.id = witness_tokens.case_id WHERE token = ?")
      .get(token),
  );
}

/** Re-reads the case before changing it so concurrent jobs don't overwrite each other. */
export function updateCase(id: string, change: (file: CaseFile) => void) {
  const file = getCase(id);
  if (!file) return null;
  change(file);
  saveCase(file);
  return file;
}

export function deleteCase(file: CaseFile) {
  fs.rmSync(path.join(AUDIO_DIR, file.audioDir), { recursive: true, force: true });
  db().prepare("DELETE FROM witness_tokens WHERE case_id = ?").run(file.id);
  db().prepare("DELETE FROM cases WHERE id = ?").run(file.id);
}

export function deleteExpiredCases() {
  const rows = db().prepare("SELECT body FROM cases WHERE expires_at < ?").all(Date.now());
  for (const row of rows) deleteCase(JSON.parse((row as { body: string }).body) as CaseFile);
  db().prepare("DELETE FROM usage WHERE day < ?").run(today());
  return rows.length;
}

const today = () => new Date().toISOString().slice(0, 10);

/** Counts one use against a daily cap. Returns false when the cap is reached. */
export function takeQuota(name: string, max: number) {
  const key = `${today()}:${name}`;
  const row = db().prepare("SELECT count FROM usage WHERE key = ?").get(key) as { count: number } | undefined;
  if ((row?.count ?? 0) >= max) return false;
  db()
    .prepare("INSERT INTO usage (key, day, count) VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET count = count + 1")
    .run(key, today());
  return true;
}
