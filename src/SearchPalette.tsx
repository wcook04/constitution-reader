// Search the whole constitution. A result is a passage: its name, its topic and page, and the
// sentence of it that fits best, with the words looked for marked. It opens in the full text, which
// has every passage. The order comes from ranking.js. When only words are looked for, the passages that
// have them come before those that are on the subject.

import { useEffect, useMemo, useRef, useState } from "react";
import { useCorpus, useSearchRows } from "./corpus";
import { stayInside } from "./keys";
import { akin, createConstitutionSearch, searchWord, type RankedRow } from "./ranking.js";
import { pageMark } from "./read/where";
import { navigate } from "./router";
import { useLayer } from "./way/layers";
import { SEARCH } from "./words";

const folded = new Map<string, string>();
/** A word without its capitals and accents. */
const fold = (word: string) => {
  let plain = folded.get(word);
  if (plain === undefined) folded.set(word, (plain = word.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")));
  return plain;
};
const term = /[\p{L}\p{N}]+/gu;
const splitTerms = new RegExp(`(${term.source})`, "gu");
export const words = (text: string) => (text.match(term) ?? []).map(fold);

// Words so common that marking them hides the ones the reader is looking for. Most passages name Claude.
const COMMON = new Set("a an and any are as at be but by can claude could did do does for from had has have how i if in is it its me my not of on or our should so that the their them they this to us was we were what when where which who whose why will with would you your".split(" "));

/** The words of a search worth marking: all but the common ones, unless it has no others. */
export function worthMarking(tokens: string[]): string[] {
  const rare = tokens.filter((token) => !COMMON.has(token));
  return rare.length ? rare : tokens;
}

/** A word that a term begins ("top", "tops"), or the same word with another ending ("whistleblowing", "whistleblow"). */
const same = (word: string, token: string) => !!word && (word.startsWith(token) || searchWord(word) === searchWord(token));

/** Which words of a text to mark: those that are the same as a term. Only where there are none does it
 *  mark two words that make the term up ("shut down" for "shutdown"), or else words with another ending
 *  ("political" for "politics"), or else the words that contain it ("bioweapons" for "weapons"). */
export function marked(parts: string[], tokens: string[]): boolean[] {
  const plain = parts.map((word, i) => (i % 2 === 1 ? fold(word) : ""));
  const out = parts.map(() => false);
  for (const token of worthMarking(tokens)) {
    // The words are every other part; the spaces and commas between them are the rest.
    const pair = (i: number) => parts[i + 1] === " " && !!plain[i] && token.length > plain[i].length && (plain[i] + plain[i + 2]).startsWith(token);
    if (!plain.some((word) => same(word, token)) && plain.some((_, i) => pair(i))) {
      plain.forEach((_, i) => {
        if (pair(i)) out[i] = out[i + 1] = out[i + 2] = true;
      });
      continue;
    }
    const like = [same, akin, (word: string) => token.length > 3 && word.includes(token)].find((test) => plain.some((word) => word && test(word, token)));
    if (like) plain.forEach((word, i) => { if (word && like(word, token)) out[i] = true; });
  }
  return out;
}

/** The part of a sentence around the words looked for, whole when it is short enough. */
export function excerpt(text: string, tokens: string[]) {
  const parts = text.split(splitTerms);
  const matches = marked(parts, tokens);
  const first = matches.indexOf(true);
  const whole = parts.length <= 84;
  const start = whole ? 0 : Math.max(0, first - 16);
  const end = whole ? parts.length : Math.min(parts.length, start + 76);
  return (
    <>
      {start > 0 && "…"}
      {parts.slice(start, end).map((part, i) => (matches[start + i] ? <mark key={i}>{part}</mark> : part))}
      {end < parts.length && "…"}
    </>
  );
}

/** How many of the words looked for a text has. */
const has = (text: string, tokens: string[]) => {
  const parts = text.split(splitTerms);
  return tokens.filter((token) => marked(parts, [token]).includes(true)).length;
};

/** Which results have the words, all of them where any result does, and which are only on the subject. A
 *  passage that has just those words as another name ("jailbreaks") counts too. A question's results are
 *  not told apart: the passage that answers it best may have none of its words. A word that most passages
 *  have says nothing about one of them, so it does not count unless the search has no other. */
export function sorted<T extends RankedRow>(hits: T[], rows: { text: string }[], tokens: string[]): { exact: T[]; related: T[] } {
  if (tokens.length > 2 && tokens.some((token) => COMMON.has(token))) return { exact: hits, related: [] };
  const wanted = worthMarking(tokens);
  const telling = wanted.filter((token) => rows.filter((row) => has(row.text, [token])).length < rows.length / 3);
  const looked = telling.length ? telling : wanted;
  const counts = new Map(hits.map((hit) => [hit, has(`${hit.title} ${hit.text}`, looked)]));
  const enough = hits.some((hit) => counts.get(hit) === looked.length) ? looked.length : 1;
  const asked = tokens.join(" ");
  const found = (hit: T) => counts.get(hit)! >= enough || hit.terms.some((name) => words(name).join(" ") === asked);
  return { exact: hits.filter(found), related: hits.filter((hit) => !found(hit)) };
}

/** The most results to list: of passages with the words, and of those on the subject. */
const MOST = { exact: 40, related: 8 };

/** The sentence of a result to print: the one the ranking chose, unless another has more of the words, or
 *  as many where the chosen one is only a heading or the line before a list. */
function lineOf(hit: RankedRow, tokens: string[]) {
  const wanted = worthMarking(tokens);
  const worth = ({ text }: { text: string }) => 2 * has(text, wanted) + Number(text.split(" ").length > 4 && !text.endsWith(":"));
  const chosen = hit.sentences.find((each) => each.n === hit.n) ?? hit.sentences[0];
  return hit.sentences.reduce((best, each) => (worth(each) > worth(best) ? each : best), chosen);
}

export function SearchPalette({ onClose }: { onClose(): void }) {
  const corpus = useCorpus();
  const rows = useSearchRows(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  useEffect(() => { dialog.current?.showModal(); }, []);
  useLayer(true, onClose, { modal: true });
  const find = useMemo(() => rows && createConstitutionSearch(rows.map((row): RankedRow => ({
    n: row.sentences[0].id,
    pid: String(row.id),
    title: row.title,
    text: row.sentences.map((sentence) => sentence.text).join(" "),
    terms: row.terms,
    support: row.support,
    sentences: row.sentences.map(({ id, text }) => ({ n: id, text })),
  }))), [rows]);
  const plain = useMemo(() => (rows ?? []).map((row) => ({ text: row.sentences.map((sentence) => sentence.text).join(" ") })), [rows]);
  const tokens = useMemo(() => words(query), [query]);
  const { exact, related } = useMemo(() => sorted(find && rows && tokens.length ? find(query) : [], plain, tokens), [find, rows, plain, query, tokens]);
  const hits = useMemo(() => [...exact.slice(0, MOST.exact), ...related.slice(0, MOST.related)], [exact, related]);
  const active = hits[at] ? `result-${at}` : undefined;
  useEffect(() => {
    if (active) document.getElementById(active)?.scrollIntoView({ block: "nearest" });
  }, [active, query]);
  const open = (i: number) => {
    const hit = hits[i];
    if (!hit) return;
    onClose();
    navigate({ view: "read", edition: "full", sentence: lineOf(hit, tokens).n, pane: "notes" });
  };
  return (
    <dialog ref={dialog} className="sheet search" onClose={onClose} onClick={(event) => event.target === dialog.current && onClose()} onKeyDown={(event) => stayInside(event, dialog.current)} aria-label={SEARCH.prompt}>
      <div className="search__top">
        <input
          className="search__field" type="text" inputMode="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} role="combobox" aria-autocomplete="list"
          aria-expanded={!!hits.length} aria-controls={hits.length ? "search-results" : undefined} aria-activedescendant={active}
          placeholder={SEARCH.prompt} aria-label={SEARCH.prompt}
          autoFocus value={query}
          onChange={(event) => { setAt(0); setQuery(event.target.value); }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && hits.length) setAt((n) => Math.min(hits.length - 1, n + 1));
            else if (event.key === "ArrowUp") setAt((n) => Math.max(0, n - 1));
            else if (event.key === "Enter") open(at);
            else return;
            event.preventDefault();
          }}
        />
        <button type="button" className="control search__close" onClick={onClose}>{SEARCH.close}</button>
      </div>
      {!hits.length ? (
        <p className="search__note" role="status">{!tokens.length ? SEARCH.help : rows ? SEARCH.empty : SEARCH.loading}</p>
      ) : (
        <ul className="search__list" id="search-results" role="listbox" aria-label={SEARCH.matches}>
          {hits.map((hit, i) => {
            const passage = corpus.passages[hit.pid];
            const sentence = lineOf(hit, tokens);
            const topic = passage.topic_ids[0];
            return (
              <li key={hit.pid} role="presentation">
                {related.length > 0 && i === Math.min(exact.length, MOST.exact) && <p className="search__related">{exact.length ? SEARCH.related : SEARCH.onlyRelated}</p>}
                <button type="button" id={`result-${i}`} className="search__hit" role="option" tabIndex={-1} aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => open(i)}>
                  <span className="search__head">
                    <span className="search__title">{excerpt(passage.title, tokens)}</span>
                    <span className="search__where topic" data-tone={topic}><span className="topic__dot" />{corpus.topic(topic).label}, {pageMark(corpus.editions.full.pageOf(sentence.n))}</span>
                  </span>
                  <span className="search__text" data-quoted="">{excerpt(sentence.text, tokens)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </dialog>
  );
}
