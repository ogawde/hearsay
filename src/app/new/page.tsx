import { NewCaseForm } from "@/components/new-case-form";

export default function NewCasePage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6 px-5 py-8 sm:py-12">
      <h1 className="font-display text-3xl font-semibold sm:text-5xl">Start a family story</h1>
      <p className="text-muted-foreground">Pick a story your family still argues about. No account needed.</p>
      <NewCaseForm />
    </div>
  );
}
