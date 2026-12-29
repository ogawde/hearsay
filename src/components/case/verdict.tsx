import { Gift } from "lucide-react";
import type { CaseFile } from "@/lib/types";
import { splitLabel, tally } from "@/lib/verdict";

export function Verdict({ file, action }: { file: CaseFile; action?: React.ReactNode }) {
  const t = tally(file);
  const open = file.topics.filter((x) => x.status === "disputed" || x.status === "unsure");
  const closed = file.topics.filter((x) => x.status === "agreed" || x.status === "settled");
  return (
    <section className="rounded-xl border-2 border-agree/40 bg-card p-6 sm:p-8">
      <p className="eyebrow flex items-center gap-2 text-primary">
        <Gift className="size-4" /> The family record
      </p>
      <h2 className="mt-2 font-display text-3xl">
        {!file.topics.length
          ? "We couldn't find anything to compare."
          : t.open === 0
          ? "For once, everybody agrees."
          : `${t.open} ${t.open === 1 ? "thing" : "things"} still up for debate.`}
      </h2>
      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <div>
          <h3 className="font-semibold text-agree">Agreed ({closed.length})</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {closed.map((x) => <li key={x.id}>{x.title}{x.status === "settled" && " (settled after a follow-up)"}</li>)}
            {!closed.length && <li className="text-muted-foreground">Nothing yet.</li>}
          </ul>
        </div>
        <div>
          <h3 className="font-semibold text-thread">Save for next Christmas ({open.length})</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {open.map((x) => (
              <li key={x.id}>
                {x.title} <span className="text-muted-foreground">· {splitLabel(x)}</span>
              </li>
            ))}
            {!open.length && <li className="text-muted-foreground">Nothing. Remarkable.</li>}
          </ul>
        </div>
      </div>
      <p className="mt-5 text-xs text-muted-foreground">
        Nobody&apos;s on the naughty list. Memories just differ. Every quote was checked against the original transcript.
      </p>
      {action && <div className="mt-4">{action}</div>}
    </section>
  );
}
