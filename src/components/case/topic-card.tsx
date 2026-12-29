"use client";

import { AudioLines, Play, Square, Type } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { CaseFile, Topic } from "@/lib/types";
import { splitLabel, STATUS_LABEL, witnessName } from "@/lib/verdict";
import type { Player } from "./use-player";

type Props = { file: CaseFile; topic: Topic; player: Player; isSelected: boolean; onSelect: (showBoard?: boolean) => void };

export function TopicCard({ file, topic, player, isSelected, onSelect }: Props) {
  const isConflict = topic.status === "disputed" || topic.status === "unsure";
  return (
    <article className={`rounded-xl border bg-card p-4 transition sm:p-5 ${isSelected ? "border-primary ring-1 ring-primary" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => onSelect(true)}
          title="Show on the board"
          className="-my-2 mr-auto flex items-center gap-1.5 py-2 text-left font-display text-xl font-medium hover:underline"
        >
          {topic.title}
          <AudioLines className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </button>
        {isConflict && <span className="font-mono text-xs text-muted-foreground">{splitLabel(topic)}</span>}
        <Badge variant={topic.status === "disputed" ? "default" : "secondary"}>{STATUS_LABEL[topic.status]}</Badge>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{topic.resolution && "At first: "}{topic.summary}</p>

      <ul className={`mt-3 space-y-1 border-l-2 pl-2 sm:pl-4 ${isConflict ? "border-thread" : "border-agree"}`}>
        {topic.claims.map((c) => {
          const hasAudio = !!file.recordings.find((r) => r.id === c.recordingId)?.audioUrl;
          const isActive = player.playing?.claimId === c.id;
          const body = (
            <>
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary">
                  {!hasAudio ? <Type className="size-3.5" /> : isActive ? <Square className="size-3 fill-current" /> : <Play className="size-3 fill-current" />}
                </span>
                <span>
                  <span className="block text-xs font-semibold">
                    {witnessName(file, c.witnessId)} <span className="font-normal text-muted-foreground">· {c.position}</span>
                  </span>
                  <span className="font-display text-[1.05rem] leading-snug">“{c.quote}”</span>
                </span>
            </>
          );
          return (
            <li key={c.id}>
              {hasAudio ? (
                <button
                  onClick={() => {
                    onSelect();
                    player.toggleClip(topic.id, c);
                  }}
                  className={`flex w-full gap-3 rounded-lg p-2 text-left transition hover:bg-muted ${isActive ? "bg-muted" : ""}`}
                >
                  {body}
                </button>
              ) : (
                <div className="flex gap-3 p-2">{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      {topic.resolution && (
        <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm">
          <strong>After the follow-up:</strong> {topic.resolution}
        </p>
      )}
      {topic.truth && (
        <p className="mt-3 rounded-lg border border-dashed border-brass px-3 py-2 text-sm">
          <strong>What really happened:</strong> {topic.truth}
        </p>
      )}
    </article>
  );
}
