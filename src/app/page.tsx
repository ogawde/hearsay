import Link from "next/link";
import { Gift, Headphones, Snowflake, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Snow, TreeLine } from "@/components/holiday";
import { sampleFixture } from "@/lib/cases";
import { witnessName } from "@/lib/verdict";

const STEPS = [
  ["Share it your way", "Each person tells the story on their own, so nobody can borrow anyone else's version."],
  ["Hear the differences", "Hearsay lines up the stories and plays back the exact moments where they split."],
  ["Settle it by the fire", "It asks the one question most likely to clear things up, then updates the family record."],
];

const CARDS = [
  { href: "/sample", icon: Headphones, time: "1 minute", title: "Listen to a story", body: "Mom, Dad and Uncle Mike remember one beach trip three different ways." },
  { href: "/join", icon: Gift, time: "2 minutes, solo", title: "Play the memory game", body: "Peek at a Christmas scene, describe it from memory, and see who agrees with you." },
  { href: "/new", icon: Users, time: "2 to 5 people", title: "Start a family story", body: "Record everyone at the table, upload their audio, or send them a private link." },
];

export default function Home() {
  const sample = sampleFixture().before;
  const teaser = sample.topics.find((t) => t.status === "disputed");

  return (
    <>
      <section className="dark relative overflow-hidden bg-background text-foreground">
        <Snow />
        <div className="relative mx-auto grid max-w-5xl items-center gap-10 px-5 pb-4 pt-10 md:grid-cols-[1.1fr_1fr] md:pt-14">
          <div>
            <p className="eyebrow flex items-center gap-2 text-brass">
              <Snowflake className="size-4" /> Family stories, settled for Christmas
            </p>
            <h1 className="mt-4 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
              Everyone was there. Nobody agrees.
            </h1>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">
              Gather the family and have everyone tell their side of that one story. Hearsay plays back the moments
              where you remember it differently and helps you settle it.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 bg-[#c8283a] px-6 text-base text-white hover:bg-[#ad1f30]">
                <Link href="/sample"><Headphones /> Hear a sample story</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
                <Link href="/join"><Gift /> Play the memory game</Link>
              </Button>
            </div>
          </div>
          {teaser && (
            <Link href="/sample" className="block rounded-2xl border bg-card p-6 shadow-xl transition hover:border-brass">
              <p className="eyebrow text-muted-foreground">Around the table · {teaser.title}</p>
              <ul className="mt-5 space-y-5 border-l-2 border-dashed border-brass/60 pl-5">
                {teaser.claims.map((c) => (
                  <li key={c.id} className="relative">
                    <span className="absolute -left-[28px] top-1 size-3.5 rounded-full bg-thread ring-2 ring-card" />
                    <p className="text-xs font-semibold text-brass">{witnessName(sample, c.witnessId)}</p>
                    <p className="font-display text-xl leading-snug">“{c.quote}”</p>
                  </li>
                ))}
              </ul>
            </Link>
          )}
        </div>
        <TreeLine />
      </section>

      <section className="mx-auto max-w-5xl px-5 py-8">
        <div className="grid gap-4 md:grid-cols-3">
          {CARDS.map((card) => (
            <Link key={card.href} href={card.href} className="rounded-2xl border bg-card p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-primary">
              <span className="flex size-11 items-center justify-center rounded-full bg-primary/10">
                <card.icon className="size-5 text-primary" />
              </span>
              <p className="eyebrow mt-4 text-agree">{card.time}</p>
              <h2 className="mt-1 font-display text-2xl font-medium">{card.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{card.body}</p>
            </Link>
          ))}
        </div>

        <ol className="mt-14 grid gap-8 md:grid-cols-3">
          {STEPS.map(([title, body], i) => (
            <li key={title}>
              <span className="font-display text-4xl text-primary">{i + 1}</span>
              <h3 className="mt-1 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
