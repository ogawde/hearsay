"use client";

import type { SampleFixture } from "@/lib/cases";
import { CaseView } from "./case-view";

export function SampleCase({ fixture }: { fixture: SampleFixture }) {
  return <CaseView file={fixture.before} demoAfter={fixture.after ?? undefined} />;
}
