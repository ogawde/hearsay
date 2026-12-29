"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Working } from "@/components/case/live-case";
import { ErrorNote } from "@/components/error-note";
import { Recorder } from "@/components/recorder";
import type { WitnessView } from "@/lib/cases";
import { api, errorText } from "@/lib/client";

export function WitnessDesk({ token, initial }: { token: string; initial: WitnessView }) {
  const [view, setView] = useState(initial);
  const [isRedoing, setIsRedoing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setView(await api<WitnessView>(`/api/witness/${token}`));
      setError(null);
    } catch (err) {
      setError(errorText(err));
    }
  }, [token]);

  useEffect(() => {
    const timer = setInterval(refresh, view.status === "processing" ? 2000 : 8000);
    return () => clearInterval(timer);
  }, [view.status, refresh]);

  const done = () => {
    setIsRedoing(false);
    refresh();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-5 py-8 sm:py-12">
      <header>
        <p className="eyebrow text-primary">Your turn · {view.name}</p>
        <h1 className="mt-1 font-display text-4xl font-semibold">{view.title}</h1>
      </header>
      <ErrorNote message={error ?? view.error} />

      <div className="space-y-5 rounded-xl border bg-card p-6">
        {view.status === "processing" ? (
          <Working stage={view.stage} />
        ) : view.question ? (
          <>
            <p className="eyebrow text-muted-foreground">Hearsay has a follow-up</p>
            <p className="font-display text-2xl">“{view.question.question}”</p>
            <Recorder key={view.question.id} token={token} onDone={done} submitLabel="Submit answer" />
          </>
        ) : view.canRecord && (!view.statement || isRedoing) ? (
          <>
            <p className="font-display text-2xl">{view.prompt || "Tell us what happened, in your own words."}</p>
            <p className="text-sm text-muted-foreground">
              Be specific about who, where, when and what went wrong. Don&apos;t check with the others first.
            </p>
            <Recorder token={token} onDone={done} />
          </>
        ) : (
          <>
            <p className="font-display text-2xl">
              {view.lastOutcome ? "Your answer is saved." : view.statement ? "Your story is saved." : "This story has already been compared."}
            </p>
            {view.lastOutcome && <p>{view.lastOutcome}</p>}
            {view.statement && <p className="text-sm text-muted-foreground">“{view.statement}”</p>}
            <p className="text-sm">Keep this link. Hearsay may come back with a question.</p>
            {view.resultPath && (
              <Button asChild className="h-11 px-5"><Link href={view.resultPath}>See how the stories compare</Link></Button>
            )}
            {view.canRecord && (
              <Button variant="outline" onClick={() => setIsRedoing(true)}>Record again</Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
