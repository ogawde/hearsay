import { loadCase } from "@/lib/cases";
import { deleteCase } from "@/lib/db";
import { fail } from "@/lib/http";
import { investigate, startJob } from "@/lib/jobs";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const file = loadCase((await params).id);
  return file ? Response.json(file) : fail("This story has expired or doesn't exist.", 404);
}

/** Starts the investigation. */
export async function POST(_req: Request, { params }: Ctx) {
  const file = loadCase((await params).id);
  if (!file) return fail("This story has expired or doesn't exist.", 404);
  if (file.status === "processing") return fail("We're already comparing these stories.", 409);
  if (file.status === "ready") return fail("This story has already been compared.", 409);
  if (file.recordings.filter((r) => r.kind === "statement").length < 2) {
    return fail("At least two people need to share their version first.");
  }
  startJob(file.id, "Reading the stories", investigate);
  return Response.json(loadCase(file.id));
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const file = loadCase((await params).id);
  if (!file) return fail("This story is already gone.", 404);
  if (file.status === "processing") return fail("Wait for the comparison to finish first.", 409);
  deleteCase(file);
  return Response.json({ ok: true });
}
