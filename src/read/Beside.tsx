// In the margin on the right, on the line where the words in hand begin: the other text's name, where it has them
// too, and once they are selected what can be done with them (Cite.tsx). It is drawn into the paragraph that they
// begin in and stands on their first line, where Essay.tsx keeps it as the text is set again. The margin has no
// room for it in a narrow window (read.css): the notes then end with those of Cite.tsx.

import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Edition } from "../api";
import { useCorpus } from "../corpus";
import { href } from "../router";
import { READING } from "../words";
import { Cite } from "./Cite";

export function Beside({ edition, sentence, exact, selected, span }: {
  edition: Edition;
  sentence: string;
  exact: string | null;
  selected: boolean;
  /** Where the words begin in the text. */
  span(sentence: string): HTMLElement | null;
}) {
  const corpus = useCorpus();
  const other = corpus.other(edition.id);
  const there = corpus.match(sentence);
  const [first, setFirst] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => setFirst(span(sentence)), [span, sentence, edition]);
  const block = first?.dataset.s === sentence ? first.closest(".blk") : null;
  return block && (there || selected) && createPortal(
    <span className="beside" data-beside={sentence} style={{ top: first!.style.getPropertyValue("--mark-top") }}>
      {there && <a href={href({ view: "read", edition: other, sentence: there, pane: "notes" })} title={READING.crossTip[other]}>{READING.crossTo[other]}</a>}
      {selected && <Cite edition={edition} sentence={sentence} exact={exact} />}
    </span>,
    block,
  );
}
