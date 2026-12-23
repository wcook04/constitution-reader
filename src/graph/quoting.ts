// Anthropic's words on a card of the drawing: a whole passage in its paragraphs, or only the words a link
// quotes, with "…" where some are left out. Either is cut into pieces wherever the words that decide a link
// begin or end, so that they can be marked. Every place is counted in Unicode code points.

import type { Edition } from "../api";

export type Range = readonly [start: number, end: number];

export interface Piece {
  text: string;
  /** Which of the marks cover it, by their number. */
  marks: number[];
}

/** A stretch of a text, cut wherever a mark begins or ends in it. */
export function cut(text: readonly string[], [from, to]: Range, marks: readonly Range[]): Piece[] {
  const ends = [...new Set([from, to, ...marks.flat().filter((at) => at > from && at < to)])].sort((a, b) => a - b);
  return ends.slice(1).map((end, index) => ({
    text: text.slice(ends[index], end).join(""),
    marks: marks.flatMap(([start, stop], nth) => (start <= ends[index] && stop >= end ? [nth] : [])),
  }));
}

export interface Words {
  text: string[];
  /** Its paragraphs and list items, each with the mark it has in the constitution. */
  paragraphs: { range: Range; marker?: string }[];
  sentences: Range[];
}

/** Where each of these lengths stands when they are joined by one space. */
function laid(lengths: readonly number[]): Range[] {
  let at = 0;
  return lengths.map((length) => {
    const range: Range = [at, at + length];
    at += length + 1;
    return range;
  });
}

/** The exact words of a passage of the full text. */
export function wordsOf(full: Edition, id: string): Words {
  const { spans, sentences } = full.marks.get(id)!;
  const paragraphs = laid(spans.map(({ start, end }) => end - start));
  return {
    text: [...full.text(id)],
    paragraphs: spans.map(({ block }, index) => ({ range: paragraphs[index], marker: full.blocks.get(block)!.marker })),
    sentences: laid(sentences.map((sentence) => [...full.sentence(sentence)].length)),
  };
}

export interface Quote {
  range: Range;
  /** Whether words of the sentence are left out before it, and after it. */
  before: boolean;
  after: boolean;
}

/** The words a link quotes. A comma or a semicolon they end in goes, as the sentence is cut there. */
export function quoted({ text, sentences }: Words, [start, end]: Range): Quote {
  const after = !sentences.some(([, stop]) => stop === end);
  let to = end;
  while (after && /[\s,;:]/.test(text[to - 1])) to -= 1;
  return { range: [start, to], before: !sentences.some(([from]) => from === start), after };
}
