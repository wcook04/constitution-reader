// Some of a passage's words marked where the passage is printed: the words that show the open link of the
// drawing (graph/LinkGraph.tsx), the sentences that a note comes from (read/sources.tsx), and the one sentence that
// the address names (read/ReadPage.tsx). The browser paints them (`::highlight(words)`, link-graph.css), so nothing
// in the text is drawn again. One of the three is marked at a time, so a mark always says one thing. A browser
// without such marks gets the words of a link on the passage's card instead, and the other two not at all.

import { useLayoutEffect } from "react";
import type { Quotation } from "../api";
import { useGlossary } from "../glossary/gloss";

type Kind = "note" | "link" | "sentence";
/** Which is marked where there are several: what is pointed at, then the open link, then the address's sentence. */
const FIRST: readonly Kind[] = ["note", "link", "sentence"];
const can = typeof CSS !== "undefined" && "highlights" in CSS && typeof Highlight === "function";
const marks = new Map<Kind, Highlight>();

function paint() {
  const shown = FIRST.find((kind) => marks.has(kind));
  if (shown) CSS.highlights.set("words", marks.get(shown)!);
  else CSS.highlights.delete("words");
}

/** Where a passage's words are printed, by its first sentence: in the full text, a stretch for each paragraph they
    run through, or quoted in the notes. */
const partsOf = (sentence: string) => [...document.querySelectorAll<HTMLElement>(`:is(.essay .s, .quote, .words p)[data-s="${CSS.escape(sentence)}"]`)];

/** The pieces of text in these parts, each with the place in the passage where it begins. Places are counted in
    Unicode code points, and where the passage runs on into another paragraph one space joins the two. */
function* textIn(parts: readonly HTMLElement[]): Generator<{ node: Text; at: number }> {
  let at = 0;
  for (const part of parts) {
    const walk = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) {
      yield { node, at };
      at += [...node.data].length;
    }
    at += 1;
  }
}

/** The ranges that cover some characters of a passage. */
function rangesIn(parts: readonly HTMLElement[], from: number, to: number): Range[] {
  const ranges: Range[] = [];
  for (const { node, at } of textIn(parts)) {
    const chars = [...node.data];
    const start = Math.max(from - at, 0);
    const end = Math.min(to - at, chars.length);
    if (start >= end) continue;
    const range = document.createRange();
    range.setStart(node, chars.slice(0, start).join("").length);
    range.setEnd(node, chars.slice(0, end).join("").length);
    ranges.push(range);
  }
  return ranges;
}

/** Marks some characters of a passage, by its first sentence, wherever its words are printed. */
export function mark(kind: Kind, sentence: string, ranges: readonly (readonly [from: number, to: number])[]): void {
  if (!can) return;
  const parts = partsOf(sentence);
  marks.set(kind, new Highlight(...ranges.flatMap(([from, to]) => rangesIn(parts, from, to))));
  paint();
}

export function unmark(kind: Kind): void {
  if (marks.delete(kind)) paint();
}

/** The top and the foot, in the window, of some characters of a passage. */
export function heightOf(sentence: string, [from, to]: readonly [from: number, to: number]): { top: number; bottom: number } | null {
  const boxes = rangesIn(partsOf(sentence), from, to).map((range) => range.getBoundingClientRect());
  return boxes.length ? { top: Math.min(...boxes.map((box) => box.top)), bottom: Math.max(...boxes.map((box) => box.bottom)) } : null;
}

/** The place in a passage of the character at a point of the window. */
export function characterAt(sentence: string, x: number, y: number): number | null {
  const caret = document.caretPositionFromPoint?.(x, y);
  const range = caret ? null : document.caretRangeFromPoint?.(x, y);
  const node = caret?.offsetNode ?? range?.startContainer;
  const offset = caret?.offset ?? range?.startOffset ?? 0;
  for (const each of textIn(partsOf(sentence))) if (each.node === node) return each.at + [...each.node.data.slice(0, offset)].length;
  return null;
}

/** Marks the words that decide a link in the passage as it stands in the text. Says whether it could. */
export function useMarkInText(sentence: string | null, [, , from, to]: Quotation): boolean {
  // The text is set again when the explained words arrive.
  const glossary = useGlossary();
  useLayoutEffect(() => {
    if (!can || !sentence) return;
    mark("link", sentence, [[from, to]]);
    return () => unmark("link");
  }, [sentence, from, to, glossary]);
  return can && !!sentence;
}
