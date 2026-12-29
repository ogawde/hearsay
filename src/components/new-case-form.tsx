"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ErrorNote } from "@/components/error-note";
import { errorText, postJson } from "@/lib/client";
import { LIMITS } from "@/lib/limits";

export function NewCaseForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [names, setNames] = useState(["", ""]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filled = names.map((n) => n.trim()).filter(Boolean);
  const canSubmit = title.trim().length >= 2 && filled.length >= 2 && !isSaving;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      const { id } = await postJson<{ id: string }>("/api/cases", { kind: "custom", title, prompt, names: filled });
      router.push(`/case/${id}`);
    } catch (err) {
      setError(errorText(err));
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6 rounded-xl border bg-card p-6">
      <label className="block space-y-2">
        <span className="font-medium">What&apos;s the story?</span>
        <Input className="h-11" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="The year the tree fell over" />
      </label>
      <label className="block space-y-2">
        <span className="font-medium">What should everyone talk about? <span className="font-normal text-muted-foreground">(optional)</span></span>
        <Textarea maxLength={240} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Who knocked it over, how many ornaments broke, and who cleaned up?" />
      </label>
      <fieldset className="space-y-2">
        <legend className="mb-2 font-medium">Who&apos;s telling it?</legend>
        {names.map((name, i) => (
          <div key={i} className="flex gap-2">
            <Input
              className="h-11"
              maxLength={30}
              aria-label={`Person ${i + 1}`}
              placeholder={i === 0 ? "You" : `Person ${i + 1}`}
              value={name}
              onChange={(e) => setNames(names.map((n, j) => (j === i ? e.target.value : n)))}
            />
            {names.length > 2 && (
              <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={`Remove person ${i + 1}`} onClick={() => setNames(names.filter((_, j) => j !== i))}>
                <X />
              </Button>
            )}
          </div>
        ))}
        {names.length < LIMITS.maxWitnesses && (
          <Button type="button" variant="outline" onClick={() => setNames([...names, ""])}>
            <Plus /> Add a person
          </Button>
        )}
      </fieldset>
      <ErrorNote message={error} />
      <Button type="submit" size="lg" className="h-12 px-6 text-base" disabled={!canSubmit}>
        {isSaving && <Loader2 className="animate-spin" />} Start the story
      </Button>
    </form>
  );
}
