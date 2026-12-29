"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ErrorNote } from "@/components/error-note";
import { Recorder } from "@/components/recorder";
import { Scene } from "@/components/scene";
import { SCENE_SCRIPT } from "@/content/scripts";
import { api, errorText, postJson } from "@/lib/client";
import type { CaseFile } from "@/lib/types";

const LOOK_SECONDS = 15;

export function JoinFlow() {
  const router = useRouter();
  const [step, setStep] = useState<"intro" | "look" | "tell">("intro");
  const [left, setLeft] = useState(LOOK_SECONDS);
  const [file, setFile] = useState<CaseFile | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (step !== "look") return;
    const end = Date.now() + LOOK_SECONDS * 1000;
    const timer = setInterval(() => {
      const remaining = Math.max(0, (end - Date.now()) / 1000);
      setLeft(remaining);
      if (remaining === 0) setStep("tell");
    }, 200);
    return () => clearInterval(timer);
  }, [step]);

  async function start() {
    setIsStarting(true);
    setError(null);
    try {
      const { id } = await postJson<{ id: string }>("/api/cases", { kind: "scene" });
      setFile(await api<CaseFile>(`/api/cases/${id}`));
      setStep("look");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setIsStarting(false);
    }
  }

  if (step === "intro") {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-3xl font-semibold sm:text-5xl">Who took the cookies?</h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          You get {LOOK_SECONDS} seconds to look at a Christmas scene. Then you describe it from memory, and Hearsay
          compares your story with two other guests who don&apos;t entirely agree.
        </p>
        <ErrorNote message={error} />
        <Button size="lg" className="h-12 px-6 text-base" disabled={isStarting} onClick={start}>
          {isStarting ? <Loader2 className="animate-spin" /> : <Eye />} Show me the scene
        </Button>
      </div>
    );
  }

  if (step === "look") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-display text-2xl">Look closely. {Math.ceil(left)}s</h1>
          <Button variant="outline" onClick={() => setStep("tell")}>I&apos;ve seen enough</Button>
        </div>
        <Progress value={(left / LOOK_SECONDS) * 100} aria-label="Time left" />
        <Scene />
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="font-display text-4xl font-semibold">What did you see?</h1>
      <p className="text-lg text-muted-foreground">{SCENE_SCRIPT.prompt}</p>
      <div className="rounded-xl border bg-card p-6">
        <Recorder token={file!.witnesses.find((w) => w.isVisitor)!.token} onDone={() => router.push(`/case/${file!.id}`)} />
      </div>
    </div>
  );
}
