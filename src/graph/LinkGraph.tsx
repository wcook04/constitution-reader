// The passages linked to one passage, drawn as a small tree in which each link reads as a sentence: the passage
// in hand, a branch with the word that joins the two ("but", "because"), the linked passage.
//
// One link is always open, at first the strongest. Its reason stands under its word, and its card has Anthropic's
// words from the linked passage. In both passages the words that show the link are marked. Pressing another
// card opens that one and folds the last. The drawing keeps its height as they change (fit.ts), so the card
// that is pressed grows from where it stands and nothing around the drawing moves.
//
// A branch is whole where the constitution itself makes the link, and dashed where this site does; under the
// open link's reason it says which. One line runs down from the passage in hand with a branch to each of the
// others, and it is amber as far as the open one. In a wide pane that passage stands at the left. In a narrow
// one (a laptop's notes, a phone) it stands on top.
//
// Where the passage in hand stands in the text beside the drawing, its words are marked there (inText.ts),
// and its card has its name alone.

import { useCallback, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import type { Passage, PassageLink, Quotation } from "../api";
import { useCorpus } from "../corpus";
import { usingKeys } from "../keys";
import { resting } from "../map/still";
import { useEdges } from "../read/edges";
import { useTypefaces } from "../read/room";
import { pagesMark } from "../read/where";
import { reducedMotion } from "../theme";
import { GRAPH } from "../words";
import { fitLinks, type Place } from "./fit";
import { useMarkInText } from "./inText";
import { cut, quoted, wordsOf, type Range, type Words } from "./quoting";
import "./link-graph.css";

export interface LinkGraphProps {
  /** The passage in hand. */
  home: Passage;
  open: PassageLink;
  /** It stands in the full text beside the drawing. */
  inText?: boolean;
  /** Under the notes the passage in hand has its name alone, and nothing is marked in the text. */
  under?: boolean;
  /** Where a linked passage is read. */
  to(passage: Passage): string;
  onOpen(passage: number): void;
  /** The linked passage whose ring is pointed at on the map, and the one whose card is pointed at here. */
  at?: number;
  onPoint?(passage: number | null): void;
}

/** Room left over and under an open link's row when it is brought into view, in pixels. */
const EDGE = 14;

/** A hyphenated word ("14-day") stays on one line, so a title never breaks after its hyphen. */
function unbroken(title: string): ReactNode {
  const parts = title.split(/(\S+-\S+)/);
  return parts.length === 1 ? title : parts.map((part, index) => (index % 2 ? <span key={index} className="links__word">{part}</span> : part));
}

/** Words of a passage, with those that show the open link marked. */
function Marked({ words, range, lit, on }: { words: Words; range: Range; lit: readonly Range[]; on: number }) {
  return cut(words.text, range, lit).map(({ text, marks }, index) =>
    marks.length ? <span key={index} className="lit" data-on={marks.includes(on) ? "" : undefined}>{text}</span> : text);
}

/** A passage on its card twice, the whole of it and the words each link quotes: the drawing shows the one it
    has room for (fit.ts). After either comes its page. */
function Said({ words, page, places, on }: { words: Words; page: string; places: readonly Quotation[]; on: number }) {
  const lit = places.map(([, , start, end]): Range => [start, end]);
  const mark = <> <span className="links__page">{page}</span></>;
  return (
    <blockquote className="links__said">
      <div className="links__all">
        {words.paragraphs.map(({ range, marker }, index) => (
          <p key={range[0]} data-marker={marker}><Marked words={words} range={range} lit={lit} on={on} />{index === words.paragraphs.length - 1 && mark}</p>
        ))}
      </div>
      <div className="links__quoted">
        {places.map(([start, end], index) => {
          const { range, before, after } = quoted(words, [start, end]);
          return <p key={index} data-on={index === on ? "" : undefined}>{before && "… "}<Marked words={words} range={range} lit={[lit[index]]} on={0} />{after && " …"}{mark}</p>;
        })}
      </div>
    </blockquote>
  );
}

export function LinkGraph({ home, open, inText = false, under = false, to, onOpen, at, onPoint }: LinkGraphProps) {
  const corpus = useCorpus();
  const { full } = corpus.editions;
  const box = useRef<HTMLDivElement>(null);
  const page = (id: string) => pagesMark(corpus, id);
  const area = (passage: Passage) => corpus.topic(passage.topic_ids[0]).area;
  const marked = useMarkInText(inText && !under ? home.sentences[0] : null, open.here) || under;

  // Which link is open, and where its row stands then (fit.ts).
  const on = home.links.indexOf(open);
  const latest = useRef(on);
  latest.current = on;
  const places = useRef<Place[]>([]);
  /** Gives the drawing and its first card the heights that the open link needs, and brings all of its row into view. */
  const settle = useCallback((behavior: ScrollBehavior) => {
    const node = box.current;
    const place = places.current[latest.current];
    if (!node || !place) return;
    const { style } = node.firstElementChild as HTMLElement;
    style.setProperty("--tall", `${place.tall}px`);
    style.setProperty("--home", `${place.home}px`);
    // The strongest link is open from the start, and the drawing then stands at its top.
    if (behavior === "instant" && latest.current === 0) return;
    const top = Math.min(Math.max(node.scrollTop, place.end + EDGE - node.clientHeight), Math.max(0, place.top - EDGE));
    if (Math.abs(top - node.scrollTop) > 1) node.scrollTo({ top, behavior });
  }, []);
  const fit = useCallback(() => {
    if (box.current) places.current = fitLinks(box.current);
    settle("instant");
  }, [settle]);
  // Before the drawing is first laid out there is nothing to settle.
  useLayoutEffect(() => settle(reducedMotion() || usingKeys() ? "instant" : "smooth"), [settle, on]);
  useLayoutEffect(() => {
    fit();
    const node = box.current;
    if (!node) return;
    let was = `${node.clientWidth} ${node.clientHeight}`;
    const sizes = new ResizeObserver(() => {
      const now = `${node.clientWidth} ${node.clientHeight}`;
      if (now === was) return;
      was = now;
      fit();
    });
    sizes.observe(node);
    return () => sizes.disconnect();
  }, [fit, home, marked]);
  useTypefaces(fit);
  useEdges(box, home.id);

  const words = useMemo(() => wordsOf(full, home.sentences[0]), [full, home]);
  const linked = useMemo(() => home.links.map((link) => {
    const passage = corpus.passages[link.to];
    return { link, passage, words: wordsOf(full, passage.sentences[0]) };
  }), [corpus, full, home]);

  return (
    <div ref={box} className="links">
      <div className="links__stage" data-many={home.links.length > 3 ? "" : undefined} onPointerLeave={() => onPoint?.(null)}>
        <article className="links__home" data-area={area(home)}>
          <h2>{unbroken(home.title)}</h2>
          {!marked && <Said words={words} page={page(home.sentences[0])} places={home.links.map(({ here }) => here)} on={on} />}
        </article>
        <ol className="links__rows">
          {linked.map(({ link, passage, words }, index) => {
            const id = `link-${home.id}-${passage.id}`;
            const isOpen = index === on;
            return (
              <li key={passage.id} className="link" data-area={area(passage)} data-open={isOpen ? "" : undefined} data-passed={index < on ? "" : undefined}
                data-ours={link.stated ? undefined : ""} data-at={at === passage.id ? "" : undefined}
                onPointerEnter={(event) => event.pointerType === "mouse" && !resting() && onPoint?.(passage.id)}>
                <div className="link__join">
                  <p className="link__line"><span className="link__word">{link.word}</span></p>
                  <div className="link__why" id={`${id}-why`}>
                    <p>{link.why}</p>
                    <p className="link__by">{link.stated ? GRAPH.stated : GRAPH.ours}</p>
                  </div>
                </div>
                <h3 className="link__title">
                  <button type="button" aria-expanded={isOpen} aria-controls={`${id}-why ${id}`} aria-disabled={isOpen || undefined} onClick={() => isOpen || onOpen(passage.id)}
                    onFocus={(event) => event.target.matches(":focus-visible") && onPoint?.(passage.id)} onBlur={() => onPoint?.(null)}>
                    {unbroken(passage.title)}
                  </button>
                </h3>
                <div className="link__body" id={id}>
                  <Said words={words} page={page(passage.sentences[0])} places={[link.there]} on={0} />
                  <p className="link__go"><a href={to(passage)} aria-label={`${GRAPH.go}: ${passage.title}`}>{GRAPH.go}</a></p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
