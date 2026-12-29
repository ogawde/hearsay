import { notFound } from "next/navigation";
import { connection } from "next/server";
import { WitnessDesk } from "@/components/witness-desk";
import { loadCase, witnessView } from "@/lib/cases";
import { getCaseByToken } from "@/lib/db";

export default async function WitnessPage({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const found = getCaseByToken(token);
  const file = found && loadCase(found.id);
  if (!file || file.witnesses.find((w) => w.token === token)?.isScripted) notFound();
  return <WitnessDesk token={token} initial={witnessView(file, token)} />;
}
