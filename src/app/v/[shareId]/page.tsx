import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Button } from "@/components/ui/button";
import { CaseView } from "@/components/case/case-view";
import { sharedView } from "@/lib/cases";
import { getCaseByShare } from "@/lib/db";

export default async function SharedPage({ params }: { params: Promise<{ shareId: string }> }) {
  await connection();
  const file = getCaseByShare((await params).shareId);
  if (!file || !file.topics.length) notFound();
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:px-5 sm:py-10">
      <header>
        <p className="eyebrow text-primary">From the family record</p>
        <h1 className="mt-1 font-display text-3xl font-semibold sm:text-5xl">{file.title}</h1>
      </header>
      <CaseView file={sharedView(file)} isShared />
      <Button asChild size="lg" className="h-11 px-5"><Link href="/new">Start your own story</Link></Button>
    </div>
  );
}
