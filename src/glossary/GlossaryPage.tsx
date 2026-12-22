// Every word the site explains, on one page.
//
// A word's row gives the definition the page shows over the text and, in a wide window, the place of
// the constitution's own sentence on it. Selecting the row adds the rest of the explanation and that
// sentence, whole, with a link to its place in the full text. The address holds the open word.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Word } from "../api";
import { useCorpus } from "../corpus";
import { landOn } from "../kept";
import { sentencePlace } from "../read/where";
import { href, navigate, type Route } from "../router";
import { closeRow, holdPlace, useEscape } from "../rows/place";
import { GLOSSARY, PAGE_NAME, PANE } from "../words";
import { useGlossary } from "./gloss";
import "./glossary.css";

/** The constitution's sentence on a word, with the word or its meaning bright. */
function Use({ use }: { use: Word["use"] }) {
  const corpus = useCorpus();
  const chars = [...use.text];
  const parts: ReactNode[] = [];
  let at = 0;
  for (const [from, to] of use.lit) {
    parts.push(chars.slice(at, from).join(""), <mark key={from}>{chars.slice(from, to).join("")}</mark>);
    at = to;
  }
  parts.push(chars.slice(at).join(""));
  return (
    <figure className="whole gl__use">
      <blockquote className="quote">{parts}</blockquote>
      <figcaption>
        {sentencePlace(corpus, use.sentence)}
        <a className="whole__open" href={href({ view: "read", edition: "full", sentence: use.sentence, pane: "notes" })}>{PANE.whole}</a>
      </figcaption>
    </figure>
  );
}

function Term({ id, entry, open, onToggle }: { id: string; entry: Word; open: boolean; onToggle(): void }) {
  const corpus = useCorpus();
  return (
    <li className="gl__row" data-open={open ? "" : undefined} id={`term-${id}`}>
      <button type="button" className="gl__head" aria-expanded={open} onClick={onToggle}>
        <span className="gl__label">{entry.label}</span>
        <span className="gl__def">{entry.definition}</span>
        {!open && <span className="gl__at">{sentencePlace(corpus, entry.use.sentence)}</span>}
      </button>
      {open && entry.more && <p className="gl__more">{entry.more}</p>}
      {open && <Use use={entry.use} />}
    </li>
  );
}

export function GlossaryPage({ route }: { route: Route }) {
  const glossary = useGlossary();
  const wanted = route.view === "glossary" ? route.term : undefined;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(wanted ?? null);
  // A linked word is brought into view once. A row opened by hand stays where it is.
  const settled = useRef<string>(undefined);
  useEffect(() => {
    if (settled.current === wanted) return;
    setOpen(wanted ?? null);
    setQuery("");
  }, [wanted]);
  useEffect(() => {
    if (!glossary || !wanted || open !== wanted || settled.current === wanted) return;
    settled.current = wanted;
    const row = document.getElementById(`term-${wanted}`);
    row?.scrollIntoView({ block: "center", behavior: "instant" });
    landOn(row);
  }, [glossary, wanted, open]);

  const entries = useMemo(
    () => Object.entries(glossary ?? {}).sort(([, a], [, b]) => a.label.localeCompare(b.label, "en", { sensitivity: "base" })),
    [glossary],
  );
  const shown = useMemo(() => {
    const words = query.trim().toLowerCase();
    return entries.filter(
      ([, entry]) => !words || entry.label.toLowerCase().includes(words) || entry.forms.some((form) => form.toLowerCase().includes(words)) || entry.definition.toLowerCase().includes(words),
    );
  }, [entries, query]);

  const show = (id: string | null) => {
    settled.current = id ?? undefined;
    setOpen(id);
    navigate({ view: "glossary", term: id ?? undefined }, { replace: true });
  };
  const toggle = (id: string) => () =>
    open === id ? closeRow(`term-${id}`, () => show(null)) : holdPlace(document.getElementById(`term-${id}`), () => show(id));
  useEscape(open ? toggle(open) : null, 1);

  if (!glossary) return <p className="app-state">Loading</p>;

  return (
    <div className="page glp">
      <h1 className="page__title">{PAGE_NAME.glossary}</h1>
      <p className="page__lede">{GLOSSARY.lede}</p>
      <input className="glp__find" type="search" aria-label={GLOSSARY.find} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={GLOSSARY.hint} />
      {shown.length === 0 && <p className="glp__empty">{GLOSSARY.empty}</p>}
      <ul className="gl">
        {shown.map(([id, entry]) => (
          <Term key={id} id={id} entry={entry} open={open === id} onToggle={toggle(id)} />
        ))}
      </ul>
    </div>
  );
}
