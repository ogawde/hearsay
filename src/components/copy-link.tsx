"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CopyLink({ path, label }: { path: string; label: string }) {
  const [isCopied, setIsCopied] = useState(false);

  async function copy() {
    const url = window.location.origin + path;
    try {
      await navigator.clipboard.writeText(url);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  return (
    <Button variant="outline" className="h-10" onClick={copy}>
      {isCopied ? <Check /> : <Link2 />}
      {isCopied ? "Copied" : label}
    </Button>
  );
}
