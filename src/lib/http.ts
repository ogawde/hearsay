import { takeQuota } from "./db";
import { UserError, type Input } from "./jobs";
import { LIMITS } from "./limits";

export const fail = (error: string, status = 400) => Response.json({ error }, { status });

export function visitorKey(req: Request) {
  return req.headers.get("fly-client-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}

/** Reads a spoken or typed statement from the request. */
export async function readInput(req: Request): Promise<Input> {
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > LIMITS.maxUploadBytes) throw new UserError("That file is too large. Keep it under 15 MB.");

  let input: Input;
  if (req.headers.get("content-type")?.includes("application/json")) {
    const body = await req.json().catch(() => ({}));
    const text = typeof body.text === "string" ? body.text.trim().slice(0, 2000) : "";
    if (text.split(/\s+/).length < 3) throw new UserError("Please write at least a sentence.");
    input = { text };
  } else {
    const audio = Buffer.from(await req.arrayBuffer());
    if (audio.length < 1000) throw new UserError("That recording was empty. Please try again.");
    if (audio.length > LIMITS.maxUploadBytes) throw new UserError("That file is too large. Keep it under 15 MB.");
    input = { audio };
  }
  if (!takeQuota("recordings", LIMITS.recordingsPerDay)) {
    throw new UserError("We're full for today. The sample story still works.");
  }
  return input;
}

export function errorResponse(err: unknown) {
  if (err instanceof UserError) return fail(err.message);
  console.error(err);
  return fail("Something went wrong on our side. Please try again.", 502);
}
