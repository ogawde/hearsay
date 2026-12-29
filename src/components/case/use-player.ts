"use client";

import { useEffect, useRef, useState } from "react";
import type { CaseFile, Claim, Recording } from "@/lib/types";

export type Playing = {
  key: string;
  isReel: boolean;
  topicId: string | null;
  claimId: string | null;
  /** Position inside the witness recording. */
  at: number | null;
};

/** One shared audio element for the reel and for single clips. */
export function usePlayer(file: CaseFile) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const frame = useRef<ReturnType<typeof setInterval>>(undefined);
  const session = useRef(0);
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(
    () => () => {
      clearInterval(frame.current);
      audio.current?.pause();
    },
    [],
  );

  function stop() {
    session.current++;
    clearInterval(frame.current);
    const el = audio.current;
    if (el) {
      // Pausing fires one more timeupdate, so detach handlers first.
      el.ontimeupdate = null;
      el.onended = null;
      el.pause();
    }
    setPlaying(null);
  }

  function play(url: string, from: number, tick: (t: number) => Playing | null) {
    stop();
    const id = session.current;
    setHasFailed(false);
    const el = (audio.current ??= new Audio());
    if (el.getAttribute("src") !== url) el.src = url;
    el.currentTime = from;
    el.onended = stop;
    setPlaying(tick(from));
    // Timers keep clips ending on time even when the tab is in the background.
    const loop = () => {
      if (id !== session.current || el.paused) return;
      const next = tick(el.currentTime);
      if (!next) return stop();
      setPlaying(next);
    };
    el.play()
      .then(() => {
        if (id !== session.current) return;
        if (from && el.currentTime < from - 0.5) el.currentTime = from;
        el.ontimeupdate = loop;
        frame.current = setInterval(loop, 60);
      })
      .catch((err: Error) => {
        if (id !== session.current || err.name === "AbortError") return;
        stop();
        setHasFailed(true);
      });
  }

  function toggleReel() {
    const reel = file.reel;
    if (!reel) return;
    if (playing?.isReel) return stop();
    const claims = new Map(file.topics.flatMap((t) => t.claims.map((c) => [c.id, c] as const)));
    play(reel.audioUrl, 0, (t) => {
      const seg = reel.segments.find((s) => t < s.end) ?? reel.segments[reel.segments.length - 1];
      const claim = seg.claimId ? claims.get(seg.claimId) : undefined;
      return {
        key: "reel",
        isReel: true,
        topicId: seg.topicId,
        claimId: seg.claimId,
        at: claim ? Math.min(claim.end, claim.start + t - seg.start) : null,
      };
    });
  }

  function toggleClip(topicId: string, claim: Claim) {
    if (playing?.key === claim.id) return stop();
    const url = file.recordings.find((r) => r.id === claim.recordingId)?.audioUrl;
    if (!url) return;
    play(url, claim.start, (t) =>
      t >= claim.end ? null : { key: claim.id, isReel: false, topicId, claimId: claim.id, at: t },
    );
  }

  /** Plays a whole recording, such as a follow-up answer. */
  function toggleRecording(rec: Recording, topicId: string | null = null) {
    if (playing?.key === rec.id) return stop();
    if (!rec.audioUrl) return;
    play(rec.audioUrl, 0, () => ({ key: rec.id, isReel: false, topicId, claimId: null, at: null }));
  }

  return { playing, toggleReel, toggleClip, toggleRecording, stop, hasFailed };
}

export type Player = ReturnType<typeof usePlayer>;
