// The sentences that a note comes from. While a line or an answer is pointed at, those of its sentences that
// are printed beside it are marked there: in the full text, in the passage quoted above it, or on the map in
// Anthropic's words. After an answer stand the pages it comes from.

import { useEffect, type PointerEvent } from "react";
import type { Passage } from "../api";
import { useCorpus } from "../corpus";
import { mark, unmark } from "../graph/inText";
import { wordsOf } from "../graph/quoting";
import { pageMark } from "./where";

/** What a note needs to mark its sentences while it is pointed at. A passage of one sentence is marked by
    nothing: it is all lit already. */
export function useSources(passage: Passage) {
  const { full } = useCorpus().editions;
  const { sentences } = passage;
  useEffect(() => () => unmark("note"), [passage]);
  return (from: readonly string[]) => {
    const own = sentences.flatMap((sentence, index) => (from.includes(sentence) ? [index] : []));
    if (!own.length || own.length === sentences.length) return {};
    return {
      onPointerEnter: (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const { sentences: places } = wordsOf(full, sentences[0]);
        mark("note", sentences[0], own.map((index) => places[index]));
      },
      onPointerLeave: () => unmark("note"),
    };
  };
}

/** The pages of Anthropic's PDF that an answer comes from. Where they are another passage's, they lead there. */
export function Pages({ passage, from, to }: { passage: Passage; from: readonly string[]; to(passage: Passage): string }) {
  const { editions: { full }, passages } = useCorpus();
  const groups = new Map<string, { at: Passage; pages: number[] }>();
  for (const sentence of from) {
    const at = passages[full.marks.get(full.unit(sentence)!)!.passage];
    const group = groups.get(String(at.id)) ?? { at, pages: [] };
    group.pages.push(full.pageOf(sentence));
    groups.set(String(at.id), group);
  }
  const all = [...groups.values()].map(({ at, pages }) => ({ at, page: pageMark(Math.min(...pages), Math.max(...pages)) }));
  // One mark for a page: the link to another passage before the plain mark of this one.
  const shown = all.filter(({ at, page }, index) => !all.some((other, nth) => other.page === page && (at === passage ? nth !== index : other.at !== passage && nth < index)));
  return (
    <span className="ask__pages">
      {shown.map(({ at, page }, index) => (
        <span key={at.id}>{index > 0 && ", "}{at === passage ? page : <a href={to(at)} title={at.title} aria-label={`${page}: ${at.title}`}>{page}</a>}</span>
      ))}
    </span>
  );
}
