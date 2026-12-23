// The pane beside the text is about the words lit in it, always. Its tabs each answer one question
// about them and take the pane's whole height:
//   Notes            beside the short version, the whole passage the line was cut from, with the line's
//                    words bright; beside the full text, what the passage says in short; then questions it
//                    answers, and what it is linked to
//   Graph            the passages of the constitution linked to it, drawn, and why each is
//   January version  what the earlier constitution said on the same point, quoted beside this one
// Only the tabs the words have something for are there. The tab chosen stays while the words change.
//
// At the foot is one quiet bar: the section and page of the words in hand (the way back to them) and
// what the notes follow, the Library reader's two states (reader/page/ModeSwitch.tsx): the words on the
// reading line as the text scrolls, or the words that were selected.

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { Change, Edition, EditionId, Passage, Quoted } from "../api";
import { useCorpus } from "../corpus";
import { Glossed, useGloss } from "../glossary/gloss";
import { LinkGraph, type LinkGraphProps } from "../graph/LinkGraph";
import { openLink } from "../graph/links";
import { focusByKeys, moveFocus, nextTab, tooSoon, usingKeys } from "../keys";
import { useNarrow, usePhone, useSideways } from "../phone";
import { href, PANES, TO_CHANGES, type PaneView } from "../router";
import { useThumb } from "../thumb";
import { CHANGES, GRAPH, PANE, READING, TAB } from "../words";
import { Cite } from "./Cite";
import { useEdges } from "./edges";
import { OutGlyph } from "./glyphs";
import { Linked, type LinkedProps } from "./Linked";
import { useHeight, useTypefaces } from "./room";
import { Pages, useSources } from "./sources";
import { pageMark, placeName, sentencePlace } from "./where";

export type PaneState = "following" | "selected";

interface Props {
  edition: Edition;
  sentence: string | null;
  /** The one sentence of that passage which the address names. */
  exact: string | null;
  state: PaneState;
  /** The tab the reader chose. A tab the words have nothing for falls back to the notes. */
  view: PaneView;
  /** The passage whose link is open in the Graph tab, where that is not the first. */
  claim: string | null;
  /** A question to open, counted from one: the address named it. */
  ask: number | null;
  /** What the status line was last about, kept while the pane is put away; null until the page has settled. */
  said: RefObject<string | null>;
  /** Put the pane away and read the text alone. */
  onClose(): void;
  onAuto(): void;
  onStay(): void;
  onReturn(): void;
  onView(view: PaneView, ask?: number): void;
  onClaim(claim: string | null): void;
}

/** A question: a line that opens to its answer. */
function Fold({ label, open, onToggle, children, ...marks }: { label: ReactNode; open: boolean; onToggle(): void; children: ReactNode } & ReturnType<ReturnType<typeof useSources>>) {
  return (
    <article className="ask" data-open={open ? "" : undefined}>
      <button type="button" className="ask__q" aria-expanded={open} onClick={onToggle}>
        <span className="ask__mark" aria-hidden="true" />
        <span className="ask__text">{label}</span>
      </button>
      {open && <div className="ask__a" {...marks}>{children}</div>}
    </article>
  );
}

/** Whether a line of the short version is already the whole of its passage. */
function isWhole({ short, full }: Record<EditionId, Edition>, passage: Passage, line: string): boolean {
  const kept = short.marks.get(line)?.kept ?? [];
  return passage.sentences.length === 1 && kept.length === 1 && kept[0][1] - kept[0][0] === [...full.text(passage.sentences[0])].length;
}

/**
 * The passage a line of the short version was cut from, exactly as it stands in the full text. The
 * words of the line are bright and the rest are quieter.
 */
function Whole({ passage, line }: { passage: Passage; line: string }) {
  const { short, full } = useCorpus().editions;
  const source = `s${line.slice(1)}`;
  const kept = short.marks.get(line)?.kept ?? [];
  const parts = passage.sentences.flatMap((sid, index) => {
    const chars = [...full.sentence(sid)];
    const out: ReactNode[] = index ? [" "] : [];
    let at = 0;
    if (sid === source)
      for (const [from, to] of kept) {
        out.push(chars.slice(at, from).join(""), <mark key={`${sid}:${from}`}>{chars.slice(from, to).join("")}</mark>);
        at = to;
      }
    out.push(chars.slice(at).join(""));
    return out;
  });
  return (
    <figure className="whole">
      <blockquote className="quote" data-s={passage.sentences[0]}>{parts}</blockquote>
      <figcaption>
        <a className="whole__open" href={href({ view: "read", edition: "full", sentence: passage.sentences[0], pane: "notes" })}>{PANE.whole}</a>
      </figcaption>
    </figure>
  );
}

/** What the passage says that its name doesn't. Each line begins with the word that joins it to the name, so that
    they read as one sentence. */
function Lines({ passage }: { passage: Passage }) {
  const gloss = useGloss();
  const marks = useSources(passage);
  const seen = new Set<string>();
  return passage.lines.length > 0 && (
    <ul className="lines">
      {passage.lines.map(({ word, text, from }, index) => (
        <li key={index} {...marks(from)}><span className="goes-on">{word}</span> {gloss(text, seen, `l${index}`)}</li>
      ))}
    </ul>
  );
}

/**
 * What a reader needs beside the words, under the passage's name: beside a line of the short version
 * the whole passage it was cut from, and beside the full text what the passage says in short; then the
 * questions it answers, each opening to its answer and the pages it comes from.
 *
 * The pane is not left half empty. With no question named in the address, the questions open one after
 * another while all of it still fits, and then the reasons for the links (`reasons`: beside the text, and
 * on the map in a tall window); this writes nothing to the address. A question named in the address opens alone.
 *
 * On the map, `lead` (the passage's exact words) stands in the place of its name and what it says.
 */
export function Context({ passage, line, ask, onAsk, lead, foot, linked, reasons = false }: {
  passage: Passage; line: string | null; ask: number | null; onAsk(index?: number): void; lead?: ReactNode; foot?: ReactNode;
  linked: Omit<LinkedProps, "passage" | "reasons">; reasons?: boolean;
}) {
  const id = `${passage.id}${line ?? ""}`;
  const context = useRef<HTMLDivElement>(null);
  const { editions } = useCorpus();
  const { questions } = passage;
  const marks = useSources(passage);
  // Opened to use the room: how many questions from the first (one more is the reasons for the links),
  // and any of them closed again.
  // An address that names a question turns this off for the passage.
  const start = (named: boolean) => ({ id, named, count: 0, done: false, closed: [] as number[] });
  const [fill, setFill] = useState(() => start(ask !== null));
  const room = fill.id === id ? fill : start(ask !== null);
  if (room !== fill) setFill(room);
  const filled = (index: number) => !room.named && index < room.count && !room.closed.includes(index);
  const most = questions.length + (reasons ? 1 : 0);
  useLayoutEffect(() => {
    if (room.named || room.done) return;
    const body = context.current?.closest<HTMLElement>(".pane__body");
    if (!body || !body.clientHeight) return;
    // Opened, measured, and closed again before it is drawn where the whole of it doesn't fit above the
    // foot. The notes are measured themselves: the pane's scrollHeight is never less than its height.
    const over = context.current!.offsetHeight > body.clientHeight;
    if (room.count > 0 && over) return setFill({ ...room, count: room.count - 1, done: true });
    if (!over && room.count < most) setFill({ ...room, count: room.count + 1 });
    else setFill({ ...room, done: true });
  });
  // A pane that grows (a larger window) may have room for more, and a typeface that arrives late may need more.
  const again = () => setFill((was) => (was.named ? was : { ...was, count: 0, done: false, closed: [] }));
  useHeight(context, again);
  useTypefaces(again);
  useEffect(() => {
    if (!ask) return;
    const question = context.current?.querySelector<HTMLElement>(".ask[data-open]");
    const body = question?.closest<HTMLElement>(".pane__body");
    if (!question || !body) return;
    const place = () => {
      const answer = question.getBoundingClientRect();
      const frame = body.getBoundingClientRect();
      if (answer.top < frame.top || answer.height > frame.height - 20) body.scrollTop += answer.top - frame.top;
      else if (answer.bottom > frame.bottom) body.scrollTop += answer.bottom - frame.bottom + 12;
    };
    place();
    // The pane can change height after the answer opens (a window resized, the phone's bars): the
    // answer is put back in view when that happens. Your own scrolling does not change the height.
    const observer = new ResizeObserver(place);
    observer.observe(body);
    return () => observer.disconnect();
  }, [ask, id]);
  return (
    <div className="view context" ref={context}>
      {lead ?? (
        <>
          <h2 className="context__title">{passage.title}</h2>
          {line && !isWhole(editions, passage, line) ? <Whole passage={passage} line={line} /> : <Lines passage={passage} />}
        </>
      )}
      {questions.length > 0 && (
        <section className="asks" aria-label="Questions this passage answers">
          {questions.map((item, index) => (
            <Fold key={item.q} label={item.q} open={ask === index + 1 || filled(index)} onToggle={() => {
              // A question opened to use the room closes where it is; any other opens by the address.
              if (filled(index) && ask !== index + 1) return setFill({ ...room, done: true, closed: [...room.closed, index] });
              onAsk(ask === index + 1 ? undefined : index + 1);
            }} {...marks(item.from)}>
              <p><Glossed text={item.a} /> <Pages passage={passage} from={item.from} to={linked.to} /></p>
            </Fold>
          ))}
        </section>
      )}
      <Linked passage={passage} {...linked} reasons={reasons && !room.named && room.count === most} />
      {foot}
    </div>
  );
}

/** What Anthropic's own list of changes says about one of them. The words that name the list open it. */
function Listed({ says, list }: { says: string; list: string }) {
  const [before, after] = says.split(CHANGES.named);
  return <p className="compare__says">{before}<a className="out" href={list} target="_blank" rel="noopener">{CHANGES.named}<OutGlyph /></a>{after}</p>;
}

/** The two versions' words on one point, January first, each with its page. A passage can have more than
    one change, and `at` is the one to start at. */
export function January({ changes, at }: { changes: readonly Change[]; at?: number | null }) {
  const { source, manifest } = useCorpus();
  const first = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const row = first.current;
    const body = row?.closest(".pane__body");
    if (row && body) body.scrollTop += row.getBoundingClientRect().top - body.getBoundingClientRect().top - parseFloat(getComputedStyle(body).paddingTop);
  }, [at]);
  const side = (name: string, quotes: readonly Quoted[], none: string, now: boolean) => (
    <div className="compare__side" data-now={now ? "" : undefined}>
      <p className="compare__who">{name}</p>
      {quotes.length
        ? quotes.map((quote, index) => (
          <blockquote key={index} className="quote">{quote.text} <span className="quote__page">{pageMark(...quote.pages)}</span></blockquote>
        ))
        : <p className="compare__none">{none}</p>}
    </div>
  );
  return (
    <div className="view compare">
      {changes.map((change, index) => (
        <article key={change.title} ref={index > 0 && index + 1 === at ? first : undefined} className="compare__row">
          <h2 className="compare__title">{change.title}</h2>
          <p className="compare__says">{change.text}</p>
          {change.listed && <Listed says={change.listed} list={source.changes} />}
          <div className="compare__pair">
            {side(PANE.then, change.then, PANE.before, false)}
            {side(PANE.now, change.now, PANE.after, true)}
          </div>
          {change.more && <p className="compare__note">{change.more}</p>}
        </article>
      ))}
      <p className="compare__more">
        <a href={TO_CHANGES}>{CHANGES.every(manifest.counts.changes)}</a>
        <a className="out" href={source.january} target="_blank" rel="noopener">{PANE.earlier}<OutGlyph /></a>
      </p>
    </div>
  );
}

/** The Graph tab: the passages linked to this one, drawn (graph/LinkGraph.tsx). `claim` is the one whose link
    is open, where that is not the first. */
export function GraphDock({ home, claim, onClaim, ...drawing }: {
  home: Passage; claim: string | null; onClaim(claim: string | null): void;
} & Pick<LinkGraphProps, "to" | "inText" | "at" | "onPoint">) {
  const open = openLink(home, claim);
  return open && (
    <section className="dock" aria-label={GRAPH.label}>
      <LinkGraph key={home.id} {...drawing} home={home} open={open} onOpen={(passage) => onClaim(passage === home.links[0].to ? null : String(passage))} />
    </section>
  );
}

/** The tabs that have something for a passage, and the one that shows: a tab with nothing falls back to the notes. */
export const has = (passage: Passage | undefined): Record<PaneView, boolean> => ({ notes: true, graph: !!passage?.links.length, january: !!passage?.january?.length });
export const shownTab = (passage: Passage | undefined, view: PaneView): PaneView => (has(passage)[view] ? view : "notes");

/**
 * One stop for Tab; the arrows, Home and End go from tab to tab. After a click on a tab the arrows
 * still go from sentence to sentence, as they do everywhere else for the pointer.
 */
export function Tabs({ shown, has, names = TAB, disabled = false, onView }: { shown: PaneView; has: Record<PaneView, boolean>; names?: Record<PaneView, string>; disabled?: boolean; onView(view: PaneView): void }) {
  const open = PANES.filter((tab) => has[tab]);
  const row = useThumb<HTMLDivElement>(`[aria-selected="true"]`, `${shown}:${open.length}`);
  return (
    <div ref={row} className="tabs" role="tablist" aria-label="What to show for these words" onKeyDown={(event) => {
      if (!focusByKeys() || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const next = open[nextTab(event.key, open.indexOf(shown), open.length) ?? -1];
      if (!next || disabled) return;
      event.preventDefault();
      if (tooSoon(event)) return;
      if (next !== shown) onView(next);
      event.currentTarget.querySelector<HTMLElement>(`[data-tab="${next}"]`)?.focus({ preventScroll: true });
    }}>
      {open.map((tab) => (
        <button key={tab} type="button" role="tab" id={`notes-${tab}`} aria-controls="notes" tabIndex={shown === tab ? 0 : -1} className="tabs__tab" data-tab={tab}
          aria-selected={shown === tab} disabled={disabled} aria-keyshortcuts={String(PANES.indexOf(tab) + 1)} onClick={() => onView(tab)}>
          {names[tab]}
        </button>
      ))}
    </div>
  );
}

export function PaneClose({ label, onClose }: { label: string; onClose(): void }) {
  return (
    <button type="button" className="pane__close" aria-label={label} title={label} onClick={onClose}>
      <svg viewBox="0 0 12 12" width="13" height="13" aria-hidden="true">
        <path d="M2 2l8 8M10 2l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </button>
  );
}

export function Pane(props: Props) {
  const { edition, sentence, exact, state, view, claim } = props;
  const corpus = useCorpus();
  const marks = sentence ? edition.marks.get(sentence) : undefined;
  const passage = marks && corpus.passages[marks.passage];
  const have = has(passage);
  const shown = shownTab(passage, view);
  // In a narrow window the pane lies over the text.
  const narrow = useNarrow();
  const over = !useSideways() && narrow;
  const small = usePhone();
  const location = !sentence ? "" : exact ? sentencePlace(corpus, exact) : placeName(corpus, sentence);

  // A linked passage is read in the text in hand where that has a line of it.
  const to = (pane: PaneView) => ({ id }: Passage) => {
    const line = edition.id === "short" ? corpus.editions.full.marks.get(`s${id}`)?.short[0] : undefined;
    return href({ view: "read", edition: line ? "short" : "full", sentence: line ?? `s${id}`, pane });
  };
  let body: ReactNode;
  if (!passage || !sentence) body = <p className="view view--empty">{PANE.empty}</p>;
  else if (shown === "graph") body = <GraphDock home={passage} claim={claim} to={to("graph")} inText={edition.id === "full" && !over} onClaim={props.onClaim} />;
  else if (shown === "january") body = <January changes={passage.january!} at={props.ask} />;
  else body = <Context passage={passage} line={edition.id === "short" ? sentence : null} ask={props.ask} onAsk={(ask) => props.onView("notes", ask)} linked={{ to: to("notes") }} reasons
    // A narrow window has no margin for these beside the text, and a phone's notes have no bar that names the place.
    foot={narrow && <p className="context__place">{small && <span>{location}</span>}<Cite edition={edition} sentence={sentence} exact={exact} /></p>} />;

  const paneBody = useRef<HTMLDivElement>(null);
  useEdges(paneBody, `${sentence}:${shown}`);
  const aside = useRef<HTMLElement>(null);
  useKeptFocus(aside);
  const pinned = state === "selected";
  // Said once when the reader changes the words in hand, the tab or the text, and never while the notes
  // follow the scrolling.
  const now = [edition.id, pinned ? sentence : "", view].join(" ");
  const saying = sentence ? READING.notesFor(location, TAB[shown]) : "";
  const latest = useRef(saying);
  latest.current = saying;
  const [spoken, setSpoken] = useState("");
  const { said } = props;
  useEffect(() => {
    if (said.current === now) return;
    // A moment, for the address and the selection to agree.
    const timer = window.setTimeout(() => {
      const first = said.current === null;
      said.current = now;
      if (!first) setSpoken(latest.current);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [now, said]);
  return (
    <aside ref={aside} className="pane" aria-label="Notes on the words in hand" data-state={state} data-view={shown}>
      <div className="pane__top">
      <p className="visually-hidden" role="status">{spoken}</p>
      <Tabs shown={shown} has={have} disabled={!sentence} onView={(tab) => {
        if (tab === "notes" && paneBody.current) paneBody.current.scrollTop = 0;
        props.onView(tab);
      }} />
        <PaneClose label={READING.close} onClose={props.onClose} />
      </div>
      {/* New words start at the top. A linked answer then positions itself. */}
      <div ref={paneBody} key={`${sentence}:${shown}`} className="pane__body" id="notes" role="tabpanel" aria-labelledby={`notes-${shown}`}>
        {body}
      </div>
      {/* One quiet bar at the foot, the same on every tab: where the words are in the constitution, which
          is the way back to them, then what the notes follow. */}
      <div className="pane__bar">
        {location && (
          <button type="button" className="pane__place textlink" title={READING.returnTo} aria-label={location} onClick={props.onReturn}>
            {/* The section and the page where there is room for them, else the page. */}
            <span className="pane__fits" aria-hidden="true">
              <span>{location.slice(location.lastIndexOf(", ") + 2).replace("p", "P")}</span>
              <span>{location}</span>
            </span>
          </button>
        )}
        <div className="mode-switch" role="group" aria-label={READING.mode}>
          <button type="button" className="mode-switch__side" aria-pressed={!pinned} title={READING.autoTip}
            aria-keyshortcuts={pinned ? "Escape" : undefined} onClick={pinned ? props.onAuto : undefined}>
            {READING.auto}
          </button>
          <button type="button" className="mode-switch__side" aria-pressed={pinned} title={READING.manualTip}
            disabled={!pinned && !sentence} onClick={pinned ? undefined : props.onStay}>
            {READING.manual}
          </button>
        </div>
      </div>
      <Level pane={aside} essay={edition.id} />
    </aside>
  );
}

/**
 * The pane's words are drawn again when the tab or the sentence changes. Where the keyboard was on one
 * of them, the focus goes to the open tab and is not lost to the top of the page.
 */
export function useKeptFocus(pane: RefObject<HTMLElement | null>) {
  const on = useRef<Element | null>(null);
  useEffect(() => {
    const at = (event: FocusEvent) => (on.current = event.target instanceof Element && pane.current?.contains(event.target) ? event.target : null);
    // Left for nothing in particular (a click on the page): there is nothing to keep.
    const left = () => window.setTimeout(() => {
      const el = on.current;
      if (el && el !== document.activeElement && el.isConnected && !el.closest("[inert]")) on.current = null;
    });
    document.addEventListener("focusin", at);
    document.addEventListener("focusout", left);
    return () => {
      document.removeEventListener("focusin", at);
      document.removeEventListener("focusout", left);
    };
  }, [pane]);
  useLayoutEffect(() => {
    const el = on.current;
    if (!el || (el.isConnected && !el.closest("[inert]")) || (document.activeElement && document.activeElement !== document.body)) return;
    on.current = null;
    const tab = pane.current?.querySelector<HTMLElement>("[role=tab][aria-selected=true]:not(:disabled)");
    if (tab && usingKeys()) moveFocus(tab);
  });
}

/**
 * A short amber mark on the pane's left edge at the height of the sentence in hand, so the eye goes
 * across from the lit sentence to the notes on it. It follows the sentence's lines as the page
 * scrolls or reflows, covers only the part of them in view, and is not drawn when the sentence is
 * off screen or the pane is not beside the text (a phone).
 */
function Level({ pane, essay: shown }: { pane: RefObject<HTMLElement | null>; essay: string }) {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const box = pane.current;
    const line = mark.current;
    const essay = document.querySelector<HTMLElement>(".essay");
    if (!box || !line || !essay) return;
    let frame = 0;
    const place = () => {
      frame = 0;
      const lit = essay.querySelector<HTMLElement>(".s[data-pin], .s[data-follow]");
      const edge = box.getBoundingClientRect();
      const rects = lit ? [...lit.getClientRects()] : [];
      const top = Math.min(...rects.map((r) => r.top));
      const bottom = Math.max(...rects.map((r) => r.bottom));
      const right = Math.max(...rects.map((r) => r.right));
      const from = Math.max(top, edge.top);
      const to = Math.min(bottom, edge.bottom);
      // No mark beside a passage taller than most of the pane: it would only be a second rule.
      if (!rects.length || right > edge.left || to - from < 4 || bottom - top > edge.height * 0.6) {
        line.hidden = true;
        return;
      }
      line.hidden = false;
      line.style.top = `${from - edge.top}px`;
      line.style.height = `${to - from}px`;
    };
    const soon = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    const lights = new MutationObserver(soon);
    lights.observe(essay, { subtree: true, attributes: true, attributeFilter: ["data-pin", "data-follow"] });
    const sizes = new ResizeObserver(soon);
    sizes.observe(essay);
    sizes.observe(box);
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    soon();
    return () => {
      cancelAnimationFrame(frame);
      lights.disconnect();
      sizes.disconnect();
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, [pane, shown]);
  return <span ref={mark} className="pane__level" aria-hidden="true" hidden />;
}
