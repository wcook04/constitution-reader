// Beside a topic's points: the exact words behind the chosen one, with where they stand in the
// constitution, then questions they answer, then the points linked to it. The other two tabs are the
// reading pane's own (read/Pane.tsx): those links drawn, each with its reason, and what the January
// version said.

import { useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import type { Passage } from "../api";
import { useCorpus } from "../corpus";
import { useGloss } from "../glossary/gloss";
import { Cite } from "../read/Cite";
import { Context, GraphDock, has, January, PaneClose, shownTab, Tabs, useKeptFocus } from "../read/Pane";
import { FADE, useEdges } from "../read/edges";
import { useHeight, useTypefaces } from "../read/room";
import { placeName } from "../read/where";
import { href, toTopic, type PaneView } from "../router";
import { useTall } from "../phone";
import { MAP, PANE, READING, TAB } from "../words";
import type { Hand } from "./hand";

const NAMES = { ...TAB, notes: MAP.tab };
/** Another point of the map, with its own links drawn. */
const toPoint = ({ id, topic_ids: [topic] }: Passage) => href({ view: "map", topic, sentence: `s${id}`, pane: "graph" });

interface Props {
  passage: Passage;
  view: PaneView;
  claim: string | null;
  ask: number | null;
  /** The linked point whose ring is pointed at, and one pointed at here. */
  at?: number;
  onPoint(hand: Hand | null, now?: boolean): void;
  onView(view: PaneView, ask?: number): void;
  onClaim(claim: string | null): void;
  /** In a narrow window it lies over the foot of the page, and can be put away. */
  onClose?(): void;
}

export function PointPane({ passage, view, claim, ask, at, onPoint, onView, onClaim, onClose }: Props) {
  const corpus = useCorpus();
  const tall = useTall();
  const shown = shownTab(passage, view);
  const aside = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  useKeptFocus(aside);
  useEdges(body, `${passage.id}:${shown}`);
  return (
    <aside ref={aside} className="pane pane--map" aria-label={MAP.words(passage.title)} data-view={shown}>
      <p className="visually-hidden" role="status">{READING.notesFor(placeName(corpus, passage.sentences[0]), NAMES[shown])}</p>
      <div className="pane__top">
        <Tabs shown={shown} has={has(passage)} names={NAMES} onView={(tab) => {
          if (tab === "notes" && body.current) body.current.scrollTop = 0;
          onView(tab);
        }} />
        {onClose && <PaneClose label={MAP.close} onClose={onClose} />}
      </div>
      <div ref={body} key={`${passage.id}:${shown}`} className="pane__body" id="notes" role="tabpanel" aria-labelledby={`notes-${shown}`}>
        {shown === "graph" ? <GraphDock home={passage} claim={claim} onClaim={onClaim} at={at} to={toPoint}
          onPoint={(point) => onPoint(point === null ? null : { topic: corpus.passages[point].topic_ids[0], point })} />
          : shown === "january" ? <January changes={passage.january!} at={ask} />
          : <Context passage={passage} line={null} ask={ask} onAsk={(next) => onView("notes", next)}
            lead={<Words passage={passage} />} linked={{ to: (node) => toTopic(node.topic_ids[0], `s${node.id}`), at, onPoint }} reasons={tall} />}
      </div>
    </aside>
  );
}

/** Long words are set a little smaller where the row under them (their place, the full text, the PDF, the copy)
    would otherwise stand in the fade at the foot of the pane. */
const SIZES = [1, 0.97, 0.94, 0.91, 0.88];
function useClearRow(figure: RefObject<HTMLElement | null>, passage: Passage) {
  const set = () => {
    const words = figure.current;
    const body = words?.closest<HTMLElement>(".pane__body");
    if (!words || !body) return;
    const clear = (size: number) => {
      words.style.setProperty("--size", String(size));
      const foot = words.getBoundingClientRect().bottom - body.getBoundingClientRect().top + body.scrollTop;
      const fade = body.scrollHeight > body.clientHeight ? FADE * parseFloat(getComputedStyle(document.documentElement).fontSize) : 0;
      return foot <= body.clientHeight - fade;
    };
    if (!SIZES.some(clear)) words.style.removeProperty("--size");
  };
  useLayoutEffect(set, [passage]);
  useHeight(figure, set);
  useTypefaces(set);
}

/** The passage exactly as Anthropic wrote it, each paragraph and each item of a list on its own line, and
    after it the list that it introduces. */
function Words({ passage }: { passage: Passage }) {
  const corpus = useCorpus();
  const { full } = corpus.editions;
  const gloss = useGloss();
  const id = passage.sentences[0];
  const own = full.marks.get(id)!.spans.length;
  const figure = useRef<HTMLElement>(null);
  useClearRow(figure, passage);
  const parts = useMemo(() => {
    const seen = new Set<string>();
    const spans = [id, ...(passage.then ?? []).map((n) => `s${n}`)].flatMap((each) => full.marks.get(each)!.spans);
    return spans.map(({ block, start, end }): { marker?: string; text: ReactNode; key: string } => {
      const { marker, segments } = full.blocks.get(block)!;
      const text = [...segments.map((segment) => segment.text).join("")].slice(start, end).join("");
      const key = `${block}:${start}`;
      return { key, marker, text: gloss(text, seen, key) };
    });
  }, [full, gloss, id, passage]);
  return (
    <figure ref={figure} className="words">
      <blockquote className="quote" cite={corpus.source.url}>
        {passage.lead && <p className="words__lead">{full.sentence(passage.lead)}</p>}
        {parts.map(({ key, marker, text }, index) => <p key={key} data-s={index < own ? id : undefined} data-marker={marker}>{text}</p>)}
      </blockquote>
      <figcaption>
        <span>{placeName(corpus, id)}</span>
        <a href={href({ view: "read", edition: "full", sentence: id, pane: "notes" })}>{PANE.whole}</a>
        <Cite edition={full} sentence={id} />
      </figcaption>
    </figure>
  );
}
