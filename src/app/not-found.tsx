import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl space-y-4 px-5 py-24 text-center">
      <h1 className="font-display text-4xl font-semibold">Story not found</h1>
      <p className="text-muted-foreground">The link may be wrong, or the story was deleted. Stories expire after 24 hours.</p>
      <Button asChild><Link href="/">Back home</Link></Button>
    </div>
  );
}
