export type Word = { text: string; start: number; end: number };

export type Recording = {
  id: string;
  witnessId: string;
  kind: "statement" | "answer";
  /** Null when the witness typed instead of speaking. */
  audioUrl: string | null;
  duration: number;
  peaks: number[];
  words: Word[];
  transcript: string;
};

export type Witness = {
  id: string;
  name: string;
  token: string;
  /** Pre-recorded character in a demo case. */
  isScripted?: boolean;
  isVisitor?: boolean;
};

export type Claim = {
  id: string;
  witnessId: string;
  recordingId: string;
  quote: string;
  position: string;
  side: number;
  start: number;
  end: number;
  fromWord: number;
  toWord: number;
};

export type TopicStatus = "disputed" | "unsure" | "agreed" | "solo" | "settled";

export type Topic = {
  id: string;
  title: string;
  status: TopicStatus;
  summary: string;
  narration: string;
  narrationUrl: string | null;
  claims: Claim[];
  /** What the scene actually showed, for the join-in case. */
  truth?: string;
  resolution?: string;
};

export type FollowUp = {
  id: string;
  witnessId: string;
  topicId: string;
  question: string;
  reason: string;
  status: "open" | "answered";
  answerRecordingId?: string;
  outcome?: string;
};

export type ReelSegment = {
  start: number;
  end: number;
  topicId: string;
  claimId: string | null;
};

export type LogEntry = { at: number; text: string };

export type CaseFile = {
  id: string;
  shareId: string;
  audioDir: string;
  kind: "sample" | "scene" | "custom";
  title: string;
  prompt: string;
  createdAt: number;
  expiresAt: number | null;
  status: "collecting" | "processing" | "ready" | "failed";
  stage: string;
  error: string | null;
  witnesses: Witness[];
  recordings: Recording[];
  topics: Topic[];
  followUps: FollowUp[];
  reel: { audioUrl: string; segments: ReelSegment[] } | null;
  rejectedQuotes: number;
  log: LogEntry[];
};
