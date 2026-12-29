import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SampleCase } from "@/components/case/sample-case";
import { sampleFixture } from "@/lib/cases";

export default function SamplePage() {
  const fixture = sampleFixture();
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:px-5 sm:py-10">
      <header>
        <p className="eyebrow text-primary">Sample story</p>
        <h1 className="mt-1 font-display text-3xl font-semibold sm:text-5xl">{fixture.before.title}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          A fictional family, voiced with Deepgram. Hearsay found these disagreements and chose the follow-up
          itself, the same way it will for your story.
        </p>
      </header>
      <SampleCase fixture={fixture} />
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-secondary p-6">
        <p className="font-display text-2xl">Ready to test your own memory?</p>
        <Button asChild size="lg" className="h-11 px-5"><Link href="/join">Play the memory game</Link></Button>
      </div>
    </div>
  );
}
