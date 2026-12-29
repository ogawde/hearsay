"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyLink } from "@/components/copy-link";
import { ErrorNote } from "@/components/error-note";
import { Recorder, RecordingNote } from "@/components/recorder";
import { api, errorText } from "@/lib/client";
import type { CaseFile } from "@/lib/types";
import { CaseView } from "./case-view";

export function Working({ stage }: { stage: string }) {
  return (
    <div role="status" className="flex items-center gap-4 rounded-xl border bg-card p-6">
      <Loader2 className="size-7 shrink-0 animate-spin text-primary" />
      <div>
        <p className="font-display text-xl">{stage || "Working"}…</p>
        <p className="text-sm text-muted-foreground">This usually takes under a minute.</p>
      </div>
    </div>
  );
}

export function LiveCase({ initial }: { initial: CaseFile }) {
  const router = useRouter();
  const [file, setFile] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [recordingFor, setRecordingFor] = useState<string | null>(null);
  const url = `/api/cases/${file.id}`;

  const refresh = useCallback(async () => {
    try {
      setFile(await api<CaseFile>(url));
      setError(null);
    } catch (err) {
      setError(errorText(err));
    }
  }, [url]);

  const shouldPoll = file.status === "processing" || file.status === "collecting" || file.followUps.some((q) => q.status === "open");
  useEffect(() => {
    if (!shouldPoll) return;
    const timer = setInterval(refresh, file.status === "processing" ? 2000 : 6000);
    return () => clearInterval(timer);
  }, [shouldPoll, file.status, refresh]);

  async function investigate() {
    setError(null);
    try {
      setFile(await api<CaseFile>(url, { method: "POST" }));
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function remove() {
    if (!window.confirm("Delete this story and all its recordings now?")) return;
    try {
      await api(url, { method: "DELETE" });
      router.push("/");
    } catch (err) {
      setError(errorText(err));
    }
  }

  const count = file.recordings.filter((r) => r.kind === "statement").length;
  const isCollecting = file.status === "collecting" || file.status === "failed";

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-5 sm:py-10">
      <header>
        <p className="eyebrow text-primary">{file.kind === "scene" ? "Memory game" : "Family story"}</p>
        <h1 className="mt-1 font-display text-3xl font-semibold sm:text-5xl">{file.title}</h1>
      </header>
      <ErrorNote message={error ?? file.error} />
      {file.status === "processing" && <Working stage={file.stage} />}

      {isCollecting && file.kind === "scene" && (
        count > 2 ? (
          <Button onClick={investigate}>Try again</Button>
        ) : (
          <Recorder token={file.witnesses.find((w) => w.isVisitor)!.token} onDone={refresh} />
        )
      )}

      {isCollecting && file.kind === "custom" && (
        <section className="space-y-4">
          <p className="text-muted-foreground">
            Record each person here, upload their audio, or send them a private link. People with a link can&apos;t
            hear the others. Keep this page&apos;s address to yourself, since it controls the story.
          </p>
          {file.witnesses.map((w) => {
            const rec = file.recordings.find((r) => r.witnessId === w.id);
            return (
              <div key={w.id} className="space-y-3 rounded-xl border bg-card p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="mr-auto flex items-center gap-2 font-display text-xl">
                    {w.name}
                    {rec && <Check className="size-5 text-agree" aria-label="Story received" />}
                  </h2>
                  <CopyLink path={`/w/${w.token}`} label="Copy their link" />
                  {rec && (
                    <Button variant="ghost" onClick={() => setRecordingFor(recordingFor === w.id ? null : w.id)}>
                      <RotateCcw /> {recordingFor === w.id ? "Cancel" : "Replace"}
                    </Button>
                  )}
                </div>
                {rec && <p className="line-clamp-2 text-sm text-muted-foreground">“{rec.transcript}”</p>}
                {(!rec || recordingFor === w.id) && (
                  <Recorder
                    isCompact
                    token={w.token}
                    onDone={() => {
                      setRecordingFor(null);
                      refresh();
                    }}
                  />
                )}
              </div>
            );
          })}
          <RecordingNote />
          <Button size="lg" className="h-12 px-6 text-base" disabled={count < 2} onClick={investigate}>
            <Sparkles /> {count < 2 ? `Need ${2 - count} more ${count ? "version" : "versions"}` : "Compare the stories"}
          </Button>
        </section>
      )}

      {file.status === "ready" && <CaseView file={file} onAnswered={refresh} />}

      {file.status !== "processing" && (
        <Button variant="ghost" className="h-10 text-muted-foreground" onClick={remove}>
          <Trash2 /> Delete this story now
        </Button>
      )}
    </div>
  );
}
