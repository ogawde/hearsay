"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CopyLink } from "@/components/copy-link";
import { Scene } from "@/components/scene";
import type { CaseFile, TopicStatus } from "@/lib/types";
import { EvidenceBoard } from "./evidence-board";
import { FollowUpPanel } from "./follow-up-panel";
import { TopicCard } from "./topic-card";
import { Transcripts } from "./transcripts";
import { usePlayer } from "./use-player";
import { Verdict } from "./verdict";

const GROUPS: { title: string; statuses: TopicStatus[] }[] = [
  { title: "Settled after a follow-up", statuses: ["settled"] },
  { title: "Disagreements", statuses: ["disputed", "unsure"] },
  { title: "Common ground", statuses: ["agreed"] },
  { title: "Only one person remembers", statuses: ["solo"] },
];

type Props = {
  file: CaseFile;
  isShared?: boolean;
  onAnswered?: () => void;
  /** The sample case after its follow-up was answered. */
  demoAfter?: CaseFile;
};

export function CaseView({ file: initial, isShared, onAnswered, demoAfter }: Props) {
  const [isAfter, setIsAfter] = useState(false);
  const file = isAfter && demoAfter ? demoAfter : initial;
  const player = usePlayer(file);
  const [selected, setSelected] = useState<string | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);

  const hasOpenQuestion = file.followUps.some((q) => q.status === "open");
  const hideTruth = file.kind === "scene" && hasOpenQuestion && !isRevealed;
  const topics = hideTruth ? file.topics.map((t) => ({ ...t, truth: undefined })) : file.topics;
  const topic =
    topics.find((t) => t.id === (player.playing?.topicId ?? selected)) ?? topics[0];

  function playDemoAnswer() {
    if (!demoAfter) return;
    setIsAfter(true);
    const q = demoAfter.followUps[0];
    const rec = demoAfter.recordings.find((r) => r.id === q?.answerRecordingId);
    setSelected(q.topicId);
    if (rec) player.toggleRecording(rec, q.topicId);
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <EvidenceBoard file={file} topic={topic} player={player} />

      {!isShared && (
        <FollowUpPanel file={file} player={player} onAnswered={onAnswered} onDemoAnswer={demoAfter ? playDemoAnswer : undefined} />
      )}

      {file.kind === "scene" &&
        (hideTruth ? (
          <Button variant="outline" onClick={() => setIsRevealed(true)}>
            Skip ahead and reveal the picture
          </Button>
        ) : (
          <section>
            <h2 className="mb-3 font-display text-2xl">{isShared ? "The original picture" : "The picture you saw"}</h2>
            <Scene />
          </section>
        ))}

      {GROUPS.map((group) => {
        const list = topics.filter((t) => group.statuses.includes(t.status));
        if (!list.length) return null;
        const grid = (
            <div className="grid items-start gap-3 md:grid-cols-2 md:gap-4">
              {list.map((t) => (
                <TopicCard
                  key={t.id}
                  file={file}
                  topic={t}
                  player={player}
                  isSelected={t.id === topic?.id}
                  onSelect={(showBoard) => {
                    if (player.playing && player.playing.topicId !== t.id) player.stop();
                    setSelected(t.id);
                    if (showBoard) document.getElementById("board")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                />
              ))}
            </div>
        );
        // Keep side details folded away so the page stays short on phones.
        if (group.statuses[0] === "solo" && list.length < topics.length) {
          return (
            <details key={group.title}>
              <summary className="mb-3 cursor-pointer py-1 font-display text-2xl">
                {group.title} ({list.length})
              </summary>
              {grid}
            </details>
          );
        }
        return (
          <section key={group.title}>
            <h2 className="mb-3 font-display text-2xl">{group.title}</h2>
            {grid}
          </section>
        );
      })}

      <Transcripts file={file} topic={topic} />

      <Verdict
        file={file}
        action={!isShared && file.kind !== "sample" && <CopyLink path={`/v/${file.shareId}`} label="Copy share link" />}
      />

      {file.log.length > 0 && (
        <section>
          <h2 className="eyebrow mb-2 text-muted-foreground">How Hearsay worked it out</h2>
          <ol className="space-y-1.5 border-l pl-4 text-sm text-muted-foreground">
            {file.log.map((entry, i) => <li key={i}>{entry.text}</li>)}
          </ol>
        </section>
      )}
    </div>
  );
}
