// Beside a topic's points: the exact words behind the chosen one, with where they stand in the
// constitution, then questions they answer, then the points linked to it. The other two tabs are the
// reading pane's own (read/Pane.tsx): those links drawn, each with its reason, and what the January
// version said.

import { useCallback, useMemo, useRef, type ReactNode } from "react";
import type { Passage } from "../api";
import { useCorpus } from "../corpus";
import { useGloss } from "../glossary/gloss";
import { Context, GraphDock, has, January, PaneClose, shownTab, Tabs, useKeptFocus } from "../read/Pane";
import { useEdges } from "../read/edges";
import { placeName } from "../read/where";
import { href, toTopic, type PaneView } from "../router";
import { useTall } from "../phone";
import { MAP, PANE, READING, TAB } from "../words";
import type { Hand } from "./hand";

const NAMES = { ...TAB, notes: MAP.tab };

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
  const nowhere = useCallback(() => undefined, []);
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
        {shown === "graph" ? <GraphDock edition={corpus.editions.full} home={passage} claim={claim} onClaim={onClaim} onPlaces={nowhere} />
          : shown === "january" ? <January changes={passage.january!} at={ask} />
          : <Context passage={passage} line={null} ask={ask} onAsk={(next) => onView("notes", next)}
            lead={<Words passage={passage} />} linked={{ to: (node) => toTopic(node.topic_ids[0], `s${node.id}`), at, onPoint }} reasons={tall} />}
      </div>
    </aside>
  );
}

/** The passage exactly as Anthropic wrote it, each paragraph and each item of a list on its own line, and
    after it the list that it introduces. */
function Words({ passage }: { passage: Passage }) {
  const corpus = useCorpus();
  const { full } = corpus.editions;
  const gloss = useGloss();
  const id = passage.sentences[0];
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
    <figure className="words">
      <blockquote className="quote" cite={corpus.source.url}>
        {passage.lead && <p className="words__lead">{full.sentence(passage.lead)}</p>}
        {parts.map(({ key, marker, text }) => <p key={key} data-marker={marker}>{text}</p>)}
      </blockquote>
      <figcaption>
        <span>{placeName(corpus, id)}</span>
        <a href={href({ view: "read", edition: "full", sentence: id, pane: "notes" })}>{PANE.whole}</a>
      </figcaption>
    </figure>
  );
}
