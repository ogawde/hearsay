import fs from "node:fs/promises";
import path from "node:path";
import { AUDIO_DIR } from "@/lib/db";

const safe = /^[\w-]+(\.mp3)?$/;

/** Serves recordings with range support, which Safari needs to seek. */
export async function GET(req: Request, { params }: { params: Promise<{ dir: string; name: string }> }) {
  const { dir, name } = await params;
  if (!safe.test(dir) || !safe.test(name) || !name.endsWith(".mp3")) return new Response("Not found", { status: 404 });
  const data = await fs.readFile(path.join(AUDIO_DIR, dir, name)).catch(() => null);
  if (!data) return new Response("Not found", { status: 404 });

  const headers = { "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=3600" };
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") ?? "");
  if (!range) return new Response(new Uint8Array(data), { headers: { ...headers, "Content-Length": String(data.length) } });

  const start = range[1] ? Number(range[1]) : Math.max(0, data.length - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${data.length}` } });
  return new Response(new Uint8Array(data.subarray(start, end + 1)), {
    status: 206,
    headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${data.length}`, "Content-Length": String(end - start + 1) },
  });
}
