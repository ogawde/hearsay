import type { CaseFile, Topic } from "@/lib/types";
import { witnessName } from "@/lib/verdict";

export function Transcripts({ file, topic }: { file: CaseFile; topic: Topic | undefined }) {
  return (
    <details className="rounded-xl border bg-card p-5">
      <summary className="cursor-pointer font-display text-lg">Full transcripts</summary>
      <div className="mt-4 space-y-5">
        {file.recordings.map((rec) => {
          const claim = topic?.claims.find((c) => c.recordingId === rec.id);
          const text = (a: number, b?: number) => rec.words.slice(a, b).map((w) => w.text).join(" ");
          return (
            <div key={rec.id}>
              <p className="eyebrow text-muted-foreground">
                {witnessName(file, rec.witnessId)}
                {rec.kind === "answer" && " · follow-up answer"}
              </p>
              <p className="mt-1 leading-relaxed">
                {claim ? (
                  <>
                    {text(0, claim.fromWord)}{" "}
                    <mark className="rounded bg-brass/30 px-0.5 text-foreground">{text(claim.fromWord, claim.toWord + 1)}</mark>{" "}
                    {text(claim.toWord + 1)}
                  </>
                ) : (
                  rec.transcript
                )}
              </p>
            </div>
          );
        })}
      </div>
    </details>
  );
}
