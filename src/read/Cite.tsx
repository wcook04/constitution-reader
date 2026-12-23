// After the place of some words of the constitution: Anthropic's PDF, opened at their page, and a button that
// copies them with that place and a link that opens them here.

import { useEffect, useState } from "react";
import type { Edition } from "../api";
import { useCorpus } from "../corpus";
import { wordsOf } from "../graph/quoting";
import { href } from "../router";
import { CITE } from "../words";
import { OutGlyph } from "./glyphs";
import { pagesOf } from "./where";

/** Some words as they are printed, each paragraph and each item of a list on its own line: a line of the short
    version, a passage of the full text, or one sentence (`exact`) of a passage. An item copied alone has no bullet. */
export function printed(edition: Edition, sentence: string, exact?: string | null): string {
  const { text, paragraphs, sentences } = wordsOf(edition, sentence);
  const [from, to] = exact ? sentences[edition.marks.get(sentence)!.sentences.indexOf(exact)] : [0, text.length];
  const lines = paragraphs.filter(({ range: [start, end] }) => start < to && end > from);
  return lines.map(({ range: [start, end], marker }) => {
    const words = text.slice(Math.max(from, start), Math.min(to, end)).join("").trim();
    return marker && lines.length > 1 ? `${marker} ${words}` : words;
  }).join("\n");
}

export function Cite({ edition, sentence, exact = null }: { edition: Edition; sentence: string; exact?: string | null }) {
  const { source } = useCorpus();
  const id = exact ?? sentence;
  // What was copied last, so that other words begin with the plain name again.
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const mark = edition.marks.get(sentence)!;
  const page = exact ? edition.pageOf(exact) : mark.page;
  const copy = async () => {
    const link = new URL(href({ view: "read", edition: edition.id, sentence: id, pane: "notes" }), window.location.href);
    link.search = "";
    await navigator.clipboard.writeText(`“${printed(edition, sentence, exact)}”\n${source.title}, ${source.author}, ${source.date}, ${pagesOf(exact ? { page } : mark)}\n${link}`);
    setCopied(id);
  };
  return (
    <span className="cite-these">
      <a className="out" href={`${source.pdf}#page=${page}`} target="_blank" rel="noopener" aria-label={CITE.pdfTip(page)} title={CITE.pdfTip(page)}>{CITE.pdf}<OutGlyph /></a>
      {"clipboard" in navigator && (
        <button type="button" className="textlink cite-these__copy" data-done={copied === id ? "" : undefined} aria-label={CITE.copyTip} title={CITE.copyTip} onClick={() => void copy().catch(() => undefined)}>
          <span>{CITE.copy}</span>
          <span>{CITE.copied}</span>
        </button>
      )}
      <span className="visually-hidden" role="status">{copied === id ? CITE.copied : ""}</span>
    </span>
  );
}
