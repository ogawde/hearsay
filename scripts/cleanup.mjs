// Deletes expired cases. Run on a schedule by a Sprites automation.
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const dir = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
const dbFile = path.join(dir, "hearsay.db");
if (fs.existsSync(dbFile)) {
  const db = new DatabaseSync(dbFile);
  const rows = db.prepare("SELECT id, body FROM cases WHERE expires_at < ?").all(Date.now());
  for (const row of rows) {
    fs.rmSync(path.join(dir, "audio", JSON.parse(row.body).audioDir), { recursive: true, force: true });
    db.prepare("DELETE FROM witness_tokens WHERE case_id = ?").run(row.id);
    db.prepare("DELETE FROM cases WHERE id = ?").run(row.id);
  }
  console.log(`Deleted ${rows.length} expired cases`);
}
