import type { CaseFile, Topic, TopicStatus } from "./types";

export const STATUS_LABEL: Record<TopicStatus, string> = {
  disputed: "Split",
  unsure: "Maybe",
  agreed: "Agreed",
  settled: "Settled",
  solo: "One person",
};

export const witnessName = (file: CaseFile, id: string) => file.witnesses.find((w) => w.id === id)?.name ?? "Someone";

/** Describes the split on a topic, such as "2 against 1". */
export function splitLabel(topic: Topic) {
  const counts = new Map<number, number>();
  for (const c of topic.claims) counts.set(c.side, (counts.get(c.side) ?? 0) + 1);
  const sizes = [...counts.values()].sort((a, b) => b - a);
  if (sizes.length < 2) return "All agree";
  if (sizes.every((s) => s === 1)) return sizes.length === 2 ? "1 vs. 1" : `${sizes.length} versions`;
  return sizes.join(" vs. ");
}

export function tally(file: CaseFile) {
  const count = (...s: TopicStatus[]) => file.topics.filter((t) => s.includes(t.status)).length;
  return {
    open: count("disputed", "unsure"),
    agreed: count("agreed"),
    settled: count("settled"),
    solo: count("solo"),
  };
}
