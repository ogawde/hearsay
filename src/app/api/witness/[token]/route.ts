import { loadCase, witnessView } from "@/lib/cases";
import { getCaseByToken, updateCase } from "@/lib/db";
import { errorResponse, fail, readInput } from "@/lib/http";
import { dropRecording, hearAnswer, investigate, log, record, startJob } from "@/lib/jobs";

type Ctx = { params: Promise<{ token: string }> };

function find(token: string) {
  const found = getCaseByToken(token);
  const file = found && loadCase(found.id);
  const witness = file?.witnesses.find((w) => w.token === token);
  return file && witness && !witness.isScripted ? { file, witness } : null;
}

export async function GET(_req: Request, { params }: Ctx) {
  const { token } = await params;
  const hit = find(token);
  return hit ? Response.json(witnessView(hit.file, token)) : fail("This link has expired or doesn't exist.", 404);
}

/** Accepts a first statement, or the answer to an open follow-up. */
export async function POST(req: Request, { params }: Ctx) {
  const { token } = await params;
  const hit = find(token);
  if (!hit) return fail("This link has expired or doesn't exist.", 404);
  const { file, witness } = hit;
  if (file.status === "processing") return fail("Hearsay is busy. Try again in a moment.", 409);

  try {
    const question = file.followUps.find((q) => q.witnessId === witness.id && q.status === "open");
    if (file.status === "ready") {
      if (!question) return fail("This story has already been compared.", 409);
      const input = await readInput(req);
      if (loadCase(file.id)?.status !== "ready") return fail("Hearsay is busy. Try again in a moment.", 409);
      startJob(file.id, "Listening to the answer", (f) => hearAnswer(f, question.id, input));
      return Response.json(witnessView(loadCase(file.id)!, token));
    }

    const input = await readInput(req);
    const rec = await record(file.audioDir, witness.id, "statement", input);
    const current = loadCase(file.id);
    if (!current || (current.status !== "collecting" && current.status !== "failed")) {
      await dropRecording(rec);
      return fail("The comparison started before this arrived.", 409);
    }
    const old = current.recordings.find((r) => r.witnessId === witness.id);
    const updated = updateCase(file.id, (f) => {
      f.recordings = [...f.recordings.filter((r) => r.witnessId !== witness.id), rec];
      f.error = null;
      log(f, witness.isVisitor ? "You shared your version." : `${witness.name} shared their version.`);
    })!;
    if (old) await dropRecording(old);
    if (updated.kind === "scene") startJob(updated.id, "Reading the stories", investigate);
    return Response.json(witnessView(loadCase(file.id)!, token));
  } catch (err) {
    return errorResponse(err);
  }
}
