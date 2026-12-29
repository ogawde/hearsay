import type { Word } from "./types";

const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/**
 * Finds a model-proposed quote in the real transcript.
 * Accepts an exact match, or a close one of the same length, and returns word indexes.
 */
export function locateQuote(words: Word[], quote: string) {
  const target = quote.split(/\s+/).map(clean).filter(Boolean);
  if (target.length < 2) return null;

  const index: { norm: string; at: number }[] = [];
  words.forEach((w, at) => {
    const norm = clean(w.text);
    if (norm) index.push({ norm, at });
  });
  if (target.length > index.length) return null;

  let best = { score: 0, from: 0 };
  for (let i = 0; i + target.length <= index.length; i++) {
    let score = 0;
    for (let j = 0; j < target.length; j++) if (index[i + j].norm === target[j]) score++;
    if (score > best.score) best = { score, from: i };
    if (score === target.length) break;
  }
  const ratio = best.score / target.length;
  if (ratio < 1 && (target.length < 6 || ratio < 0.85)) return null;
  return { fromWord: index[best.from].at, toWord: index[best.from + target.length - 1].at };
}
