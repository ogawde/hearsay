import { z } from "zod";
import { createCase } from "@/lib/cases";
import { errorResponse, fail, visitorKey } from "@/lib/http";
import { LIMITS } from "@/lib/limits";

const schema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("scene") }),
  z.object({
    kind: z.literal("custom"),
    title: z.string().trim().min(2).max(80),
    prompt: z.string().trim().max(240),
    names: z.array(z.string().trim().min(1).max(30)).min(2).max(LIMITS.maxWitnesses),
  }),
]);

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Give the story a title and name at least two people.");
  try {
    const file = createCase(visitorKey(req), parsed.data);
    return Response.json({ id: file.id });
  } catch (err) {
    return errorResponse(err);
  }
}
