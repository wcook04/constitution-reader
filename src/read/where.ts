// Where words are in the constitution: "Safe dissent, page 31". Section names are Anthropic's own
// headings, and pages are those of its PDF.

import type { Corpus } from "../corpus";
import type { Marks } from "../api";
import { editionOf } from "../api";

/** "page 31", "pages 31 and 32" */
export const pagesOf = (mark: Pick<Marks, "page" | "to">): string =>
  mark.to && mark.to !== mark.page ? `pages ${mark.page} and ${mark.to}` : `page ${mark.page}`;

/** The section of the constitution the words are in, whichever text they were picked in. */
export function sectionTitle(corpus: Corpus, id: string): string {
  const { full } = corpus.editions;
  const there = editionOf(id) === "short" ? corpus.match(id) : id;
  return (there && full.sectionOf(there)?.title) || "";
}

/** Where a passage is, by the first of its sentences: "Safe dissent, pages 31 and 32". */
export function placeName(corpus: Corpus, id: string): string {
  const mark = corpus.editions[editionOf(id)].marks.get(id);
  return mark ? `${sectionTitle(corpus, id)}, ${pagesOf(mark)}` : "";
}

/** Where any one sentence of the full text is: "Safe dissent, page 32". */
export const sentencePlace = (corpus: Corpus, id: string): string =>
  `${sectionTitle(corpus, id)}, page ${corpus.editions.full.pageOf(id)}`;

/** The margin's form of the same: "p. 31", "pp. 31–32". */
export function pageMark(from: number, to = from): string {
  return to === from ? `p. ${from}` : `pp. ${from}–${to}`;
}

/** The pages that a passage of the full text is on, by the first of its sentences. */
export function pagesMark(corpus: Corpus, id: string): string {
  const { page, to } = corpus.editions.full.marks.get(id)!;
  return pageMark(page, to);
}
