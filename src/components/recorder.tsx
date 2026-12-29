"use client";

import { useEffect, useRef, useState } from "react";
import { Keyboard, Loader2, Mic, RotateCcw, Send, Square, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ErrorNote } from "@/components/error-note";
import { api, errorText, postJson } from "@/lib/client";
import { LIMITS } from "@/lib/limits";

type Props = { token: string; onDone: () => void; submitLabel?: string; isCompact?: boolean };

export function RecordingNote() {
  return (
    <p className="text-xs text-muted-foreground">
      English works best. Up to 2 minutes. Audio goes to Deepgram and the text to Google Gemini, which may use it
      to improve its products, so keep it light. We delete it after {LIMITS.ttlHours} hours.
    </p>
  );
}

/** Records, uploads or types a statement and sends it for one witness. */
export function Recorder({ token, onDone, submitLabel = "Submit my story", isCompact }: Props) {
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [take, setTake] = useState<{ blob: Blob; url: string } | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isRecording) return;
    const started = Date.now();
    const timer = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000);
      setSeconds(s);
      if (s >= LIMITS.maxSeconds) recorder.current?.stop();
    }, 250);
    return () => clearInterval(timer);
  }, [isRecording]);

  useEffect(() => () => recorder.current?.stream.getTracks().forEach((t) => t.stop()), []);
  useEffect(() => () => void (take && URL.revokeObjectURL(take.url)), [take]);

  const keep = (blob: Blob) => setTake({ blob, url: URL.createObjectURL(blob) });

  async function start() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("This browser can't record audio. Upload a file or type instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setIsRecording(false);
        keep(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
      };
      recorder.current = rec;
      rec.start();
      setSeconds(0);
      setIsRecording(true);
    } catch {
      setError("We couldn't use your microphone. Allow access, upload a file, or type instead.");
    }
  }

  function pick(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.size > LIMITS.maxUploadBytes) return setError("That file is too large. Keep it under 15 MB.");
    keep(file);
  }

  async function send() {
    setIsSending(true);
    setError(null);
    try {
      const url = `/api/witness/${token}`;
      if (isTyping) await postJson(url, { text });
      else await api(url, { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: take!.blob });
      setTake(null);
      setText("");
      setIsTyping(false);
      onDone();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setIsSending(false);
    }
  }

  const submit = (disabled: boolean) => (
    <Button size="lg" className="h-11 px-5" disabled={disabled || isSending} onClick={send}>
      {isSending ? <Loader2 className="animate-spin" /> : <Send />}
      {isSending ? "Listening…" : submitLabel}
    </Button>
  );

  return (
    <div className="space-y-3">
      <ErrorNote message={error} />
      {isTyping ? (
        <div className="space-y-3">
          <Textarea
            aria-label="Your story"
            rows={5}
            maxLength={2000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write it the way you'd say it."
          />
          <div className="flex flex-wrap gap-2">
            {submit(text.trim().split(/\s+/).length < 3)}
            <Button variant="ghost" className="h-11" onClick={() => setIsTyping(false)}>
              <Mic /> Record instead
            </Button>
          </div>
        </div>
      ) : isRecording ? (
        <div className="flex items-center gap-4">
          <Button size="lg" className="h-12 px-5" onClick={() => recorder.current?.stop()}>
            <Square className="fill-current" /> Stop
          </Button>
          <span className="flex items-center gap-2 font-mono text-sm" role="timer">
            <span className="size-2.5 animate-pulse rounded-full bg-thread" />
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} / 2:00
          </span>
        </div>
      ) : take ? (
        <div className="space-y-3">
          <audio controls src={take.url} className="w-full" />
          <div className="flex flex-wrap gap-2">
            {submit(false)}
            <Button variant="ghost" className="h-11" disabled={isSending} onClick={() => setTake(null)}>
              <RotateCcw /> Start over
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button size="lg" variant={isCompact ? "outline" : "default"} className={isCompact ? "h-10 px-4" : "h-12 px-5"} onClick={start}>
            <Mic /> {isCompact ? "Record" : "Start recording"}
          </Button>
          <Button variant="outline" className={isCompact ? "h-10 px-4" : "h-12 px-4"} onClick={() => fileInput.current?.click()}>
            <Upload /> Upload audio
          </Button>
          <Button variant="ghost" className={isCompact ? "h-10 px-3" : "h-12 px-4"} onClick={() => { setError(null); setIsTyping(true); }}>
            <Keyboard /> Type instead
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="audio/*,video/webm,video/mp4"
            className="hidden"
            data-testid="audio-upload"
            onChange={(e) => pick(e.target.files?.[0])}
          />
        </div>
      )}
      {!isCompact && <RecordingNote />}
    </div>
  );
}
