"use client";

import { Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CaseFile, Topic } from "@/lib/types";
import type { Player } from "./use-player";

/** Stacked waveforms joined by a red thread for the selected dispute. */
export function EvidenceBoard({ file, topic, player }: { file: CaseFile; topic: Topic | undefined; player: Player }) {
  const statements = file.recordings.filter((r) => r.kind === "statement");
  const active = topic?.claims.find((c) => c.id === player.playing?.claimId);
  const nameOf = (id: string) => file.witnesses.find((w) => w.id === id)?.name;

  const rows = statements.map((statement) => {
    const claim = topic?.claims.find((c) => c.witnessId === statement.witnessId);
    // A changed answer replaces the original statement on the board.
    const rec = file.recordings.find((r) => r.id === claim?.recordingId) ?? statement;
    const mid = claim && rec.duration ? ((claim.start + claim.end) / 2 / rec.duration) * 100 : null;
    return { rec, claim, mid };
  });
  const pinned = rows.flatMap((r, i) => (r.mid === null ? [] : [{ x: r.mid, y: i + 0.5 }]));
  const isConflict = topic?.status === "disputed" || topic?.status === "unsure";
  const reelLength = file.reel?.segments.at(-1)?.end ?? 0;

  return (
    <section id="board" className="dark scroll-mt-4 rounded-xl bg-background p-4 text-foreground shadow-lg sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow text-brass">Side by side</p>
          <h2 className="mt-1 font-display text-2xl">{topic?.title ?? "The recordings"}</h2>
        </div>
        {file.reel && (
          <Button size="lg" className="h-12 w-full px-6 text-base sm:w-auto" onClick={player.toggleReel}>
            {player.playing?.isReel ? <Square className="fill-current" /> : <Play className="fill-current" />}
            {player.playing?.isReel ? "Stop" : `Play the highlights · ${Math.round(reelLength)}s`}
          </Button>
        )}
      </div>

      <div className="mt-6 flex gap-3 sm:gap-5">
        <div className="w-20 shrink-0 sm:w-28">
          {rows.map(({ rec, claim }) => (
            claim && topic && rec.audioUrl ? (
              <button
                key={rec.id}
                onClick={() => player.toggleClip(topic.id, claim)}
                className={`flex h-16 w-full items-center text-left text-sm font-medium hover:text-brass ${claim.id === active?.id ? "text-brass" : ""}`}
              >
                <span className="line-clamp-2 break-words">{nameOf(rec.witnessId)}</span>
              </button>
            ) : (
              <div key={rec.id} className="flex h-16 items-center text-sm font-medium">
                <span className="line-clamp-2 break-words">{nameOf(rec.witnessId)}</span>
              </div>
            )
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          {rows.map(({ rec, claim }) => (
            <div key={rec.id} className="relative flex h-16 items-center">
              {rec.audioUrl ? (
                <>
                  <div className="flex h-12 w-full items-center gap-px" aria-hidden>
                    {rec.peaks.map((p, i) => {
                      const t = ((i + 0.5) / rec.peaks.length) * rec.duration;
                      const inClaim = claim && t >= claim.start && t <= claim.end;
                      return (
                        <span
                          key={i}
                          className={`min-w-0 flex-1 rounded-full ${inClaim ? "bg-brass" : "bg-foreground/25"}`}
                          style={{ height: `${Math.max(6, p * 100)}%` }}
                        />
                      );
                    })}
                  </div>
                  {claim && topic && (
                    <button
                      aria-label={`Play ${nameOf(rec.witnessId)}: ${claim.quote}`}
                      onClick={() => player.toggleClip(topic.id, claim)}
                      className="absolute inset-y-1 z-10 rounded border border-brass/60 before:absolute before:inset-y-0 before:left-1/2 before:w-full before:min-w-11 before:-translate-x-1/2 hover:bg-brass/10"
                      style={{
                        left: `${(claim.start / rec.duration) * 100}%`,
                        width: `${((claim.end - claim.start) / rec.duration) * 100}%`,
                      }}
                    />
                  )}
                  {claim && claim.id === active?.id && player.playing?.at != null && (
                    <span
                      className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-foreground"
                      style={{ left: `${(player.playing.at / rec.duration) * 100}%` }}
                    />
                  )}
                </>
              ) : (
                <p className="truncate text-sm italic text-muted-foreground">{claim ? `“${claim.quote}”` : "Typed version"}</p>
              )}
            </div>
          ))}
          {pinned.length > 1 && (
            <svg
              className="pointer-events-none absolute inset-0 z-20 size-full overflow-visible"
              viewBox={`0 0 100 ${rows.length}`}
              preserveAspectRatio="none"
              aria-hidden
            >
              {pinned.slice(1).map((p, i) => {
                const a = pinned[i];
                return (
                  <path
                    key={i}
                    d={`M${a.x} ${a.y} Q${(a.x + p.x) / 2 + 4} ${(a.y + p.y) / 2 + 0.25} ${p.x} ${p.y}`}
                    fill="none"
                    stroke={isConflict ? "var(--thread)" : "var(--agree)"}
                    strokeWidth="2.5"
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
            </svg>
          )}
          {pinned.map((p, i) => (
            <span
              key={i}
              className={`pointer-events-none absolute z-20 size-3 -translate-1/2 rounded-full ring-2 ring-background ${isConflict ? "bg-thread" : "bg-agree"}`}
              style={{ left: `${p.x}%`, top: `${(p.y / rows.length) * 100}%` }}
            />
          ))}
        </div>
      </div>

      <div className="mt-5 min-h-20 border-t pt-4" aria-live="polite">
        {player.hasFailed ? (
          <p className="text-destructive">The audio couldn&apos;t play. Try again.</p>
        ) : active ? (
          <>
            <p className="eyebrow text-brass">{nameOf(active.witnessId)}</p>
            <p className="mt-1 font-display text-xl leading-snug sm:text-2xl">“{active.quote}”</p>
          </>
        ) : player.playing?.isReel ? (
          <>
            <p className="eyebrow text-muted-foreground">Your host</p>
            <p className="mt-1 font-display text-xl italic leading-snug sm:text-2xl">{topic?.narration}</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {topic
              ? `${topic.resolution ?? topic.summary}${pinned.length ? " Tap a highlighted section or a name to hear it." : ""}`
              : "No disagreements were found in these stories."}
          </p>
        )}
      </div>
    </section>
  );
}
