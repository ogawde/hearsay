"use client";

import { useState } from "react";
import { Mic, Play, Search, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyLink } from "@/components/copy-link";
import { Recorder } from "@/components/recorder";
import type { CaseFile } from "@/lib/types";
import { witnessName } from "@/lib/verdict";
import type { Player } from "./use-player";

type Props = { file: CaseFile; player: Player; onAnswered?: () => void; onDemoAnswer?: () => void };

export function FollowUpPanel({ file, player, onAnswered, onDemoAnswer }: Props) {
  const [isAnswering, setIsAnswering] = useState(false);
  const open = file.followUps.find((q) => q.status === "open");
  const answered = file.followUps.filter((q) => q.status === "answered");
  if (!file.followUps.length) return null;
  const witness = file.witnesses.find((w) => w.id === open?.witnessId);
  const showRecorder = witness?.isVisitor || isAnswering;

  return (
    <section className="space-y-4 rounded-xl border-2 border-brass bg-card p-5">
      <p className="eyebrow flex items-center gap-2 text-muted-foreground">
        <Search className="size-3.5" /> One more question
      </p>
      {answered.map((q) => {
        const rec = file.recordings.find((r) => r.id === q.answerRecordingId);
        const isPlaying = !!rec && player.playing?.key === rec.id;
        return (
          <div key={q.id} className="space-y-2 text-sm">
            <p className="text-muted-foreground">
              Asked {q.witnessId === file.witnesses.find((w) => w.isVisitor)?.id ? "you" : witnessName(file, q.witnessId)}: “{q.question}”
            </p>
            {rec && (
              <div className="flex items-start gap-3">
                {rec.audioUrl && (
                  <Button
                    size="icon"
                    variant="secondary"
                    className="shrink-0 rounded-full"
                    aria-label={isPlaying ? "Stop answer" : "Play answer"}
                    onClick={() => player.toggleRecording(rec, q.topicId)}
                  >
                    {isPlaying ? <Square className="size-3 fill-current" /> : <Play className="size-3 fill-current" />}
                  </Button>
                )}
                <p className="font-display text-lg leading-snug">“{rec.transcript}”</p>
              </div>
            )}
            <p className="font-medium">{q.outcome}</p>
          </div>
        );
      })}
      {open && witness ? (
        <div className="space-y-3">
          <p className="text-sm font-semibold">Question for {witness.isVisitor ? "you" : witness.name}</p>
          <p className="font-display text-2xl leading-snug">“{open.question}”</p>
          <p className="text-sm text-muted-foreground">Why this question: {open.reason}</p>
          {file.kind === "sample" ? (
            onDemoAnswer && (
              <Button size="lg" className="h-11 px-5" onClick={onDemoAnswer}>
                <Play className="fill-current" /> Hear {witness.name}&apos;s answer
              </Button>
            )
          ) : showRecorder ? (
            <Recorder
              key={open.id}
              token={witness.token}
              submitLabel="Submit answer"
              onDone={() => {
                setIsAnswering(false);
                onAnswered?.();
              }}
            />
          ) : (
            <div className="flex flex-wrap gap-2">
              <CopyLink path={`/w/${witness.token}`} label={`Copy ${witness.name}'s link`} />
              <Button variant="ghost" onClick={() => setIsAnswering(true)}>
                <Mic /> Answer here
              </Button>
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No more questions. Back to the eggnog.</p>
      )}
    </section>
  );
}
