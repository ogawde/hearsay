import { notFound } from "next/navigation";
import { connection } from "next/server";
import { LiveCase } from "@/components/case/live-case";
import { loadCase } from "@/lib/cases";

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const file = loadCase((await params).id);
  if (!file) notFound();
  return <LiveCase initial={file} />;
}
