// The text, in the constitution's own words. In the full text every character is Anthropic's, in
// order. In the short version every line is one of its sentences, whole or with words dropped where
// an ellipsis stands. Each thing a reader can select (a line of the short version, a passage of the
// full text) is one span, or one in each block it runs through. The marks around the text are drawn
// outside the words and are never part of them: the PDF's page on the left, with a band in the
// area's colour, and on the right the other text's name beside words that are in both.
//
// Selection and following are written onto the spans as attributes by ReadPage, outside React,
// after the Library reader's reader/page/statements.ts: scrolling must not re-render a hundred
// thousand characters of prose. The one place Tab stops in the text is written the same way
// (stops.ts), so every sentence, link and word here starts outside the tab order.

import { Fragment, memo, useLayoutEffect, useRef, type MouseEvent, type ReactNode } from "react";
import type { Block, Edition, Section, Segment } from "../api";
import { useCorpus } from "../corpus";
import { useGloss } from "../glossary/gloss";
import { focusByKeys } from "../keys";
import { touch } from "../phone";
import { href } from "../router";
import { READING, thousands } from "../words";
import { pageMark } from "./where";

export interface Pick {
  sentence: string;
  /** Picked with the Enter key, which also moves the focus into the notes. */
  enter?: boolean;
}

interface Props {
  edition: Edition;
  onPick(pick: Pick): void;
}

interface Piece {
  text: string;
  unit: string | null;
  segment: Segment;
}

/** What can be selected in a block, with where it stands there. */
function unitsIn(block: Block, edition: Edition) {
  const ids = [...new Set(block.sentence_ids.map((sid) => edition.unit(sid)!))];
  return ids.map((id) => ({ id, ...edition.marks.get(id)!.spans.find((span) => span.block === block.id)! }));
}

/** Cut a block's text wherever a selectable stretch or a change of style begins or ends. Offsets are Unicode code points. */
function pieces(block: Block, units: { id: string; start: number; end: number }[]): Piece[] {
  const chars = [...block.segments.map((segment) => segment.text).join("")];
  let at = 0;
  const styles = block.segments.map((segment) => {
    const start = at;
    at += [...segment.text].length;
    return { start, end: at, segment };
  });
  const cuts = [...new Set([0, chars.length, ...styles.flatMap((s) => [s.start, s.end]), ...units.flatMap((u) => [u.start, u.end])])].sort((a, b) => a - b);
  const out: Piece[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]];
    if (a === b) continue;
    out.push({
      text: chars.slice(a, b).join(""),
      unit: units.find((u) => u.start <= a && b <= u.end)?.id ?? null,
      segment: styles.find((s) => s.start <= a && b <= s.end)!.segment,
    });
  }
  return out;
}

function BlockView({ block, edition, page }: { block: Block; edition: Edition; page?: string }) {
  const corpus = useCorpus();
  const other = corpus.other(edition.id);
  const units = unitsIn(block, edition);
  const parts = pieces(block, units);
  const children: ReactNode[] = [];
  // An explained word is marked where it first occurs in the paragraph.
  const gloss = useGloss(-1);
  const seen = new Set<string>();
  const inline = ({ text, segment }: Piece, key: string): ReactNode => {
    let words: ReactNode = gloss(text, seen, key);
    if (segment.em) words = <em>{words}</em>;
    if (segment.strong) words = <strong>{words}</strong>;
    if (segment.href) return <a key={key} className="cite" href={segment.href} target="_blank" rel="noopener" data-ref="" tabIndex={-1}>{words}</a>;
    return <Fragment key={key}>{words}</Fragment>;
  };
  for (let i = 0; i < parts.length; ) {
    const unit = parts[i].unit;
    let j = i;
    while (j < parts.length && parts[j].unit === unit) j++;
    const run = parts.slice(i, j).map((piece, k) => inline(piece, `${unit ?? "x"}:${i + k}`));
    if (unit) {
      const row = edition.marks.get(unit)!;
      children.push(
        <span key={unit} className="s" data-s={unit} data-tone={row.topic_ids[0]} data-topics={row.topic_ids.join(" ")} tabIndex={-1}>
          {run}
        </span>,
      );
    } else children.push(<Fragment key={`gap:${i}`}>{run}</Fragment>);
    i = j;
  }
  // The other text's name stands beside the words' first line, so it is in the first block they are in.
  const paired = units.flatMap(({ id }) => {
    const there = edition.marks.get(id)!.spans[0].block === block.id ? corpus.match(id) : null;
    return there ? [{ id, there }] : [];
  });
  return (
    <div className={`blk blk--${block.kind}`} id={block.id} data-block={block.id} data-depth={block.depth ?? undefined}>
      {page && <span className="blk__n" aria-hidden="true">{page}</span>}
      <span className="rail" aria-hidden="true">
        {units.map(({ id, start, end }) => (
          <i key={id} data-band={id} data-tone={edition.marks.get(id)!.topic_ids[0]} style={{ flexGrow: end - start }} />
        ))}
      </span>
      {block.kind === "list_item" && <span className="blk__marker">{block.marker}</span>}
      <p className="blk__text">{children}</p>
      {paired.length > 0 && (
        <span className="signs" aria-hidden="true">
          {paired.map(({ id, there }) => (
            <a key={id} className="sign" data-sign={id} href={href({ view: "read", edition: other, sentence: there, pane: "notes" })} title={READING.crossTip[other]} tabIndex={-1}>
              {READING.crossTo[other]}
            </a>
          ))}
        </span>
      )}
    </div>
  );
}

/** Measure both margins together on reflow. Changing the selection needs no layout reads. */
function placeMargins(root: HTMLElement) {
  const lines: [HTMLElement, number, number][] = [];
  const starts = new Map<string, DOMRect>();
  const moves: [HTMLElement, number][] = [];
  for (const block of root.querySelectorAll<HTMLElement>(".blk")) {
    const top = block.getBoundingClientRect().top;
    for (const span of block.querySelectorAll<HTMLElement>(".s[data-s]")) {
      const rects = span.getClientRects();
      if (!rects.length) continue;
      if (!starts.has(span.dataset.s!)) starts.set(span.dataset.s!, rects[0]);
      lines.push([span, rects[0].top - top, rects[rects.length - 1].bottom - rects[0].top]);
    }
    // Only the sign of the words in hand shows, so each stands on its own words' first line.
    for (const sign of block.querySelectorAll<HTMLElement>(".sign")) {
      const rect = starts.get(sign.dataset.sign!);
      if (rect) moves.push([sign, rect.top - top]);
    }
  }
  for (const [span, y, height] of lines) {
    span.style.setProperty("--mark-top", `${y.toFixed(1)}px`);
    span.style.setProperty("--mark-height", `${height.toFixed(1)}px`);
  }
  for (const [sign, y] of moves) {
    sign.style.top = `${y.toFixed(1)}px`;
    sign.dataset.placed = "";
  }
}

/** Whose text this is and when it was published, the original, and what is printed here. */
function TitleBlock({ edition }: { edition: Edition }) {
  const { source, editions } = useCorpus();
  return (
    <header className="essay__head">
      <h1 className="essay__title">{source.title}</h1>
      <p className="essay__byline">
        <span><b>{source.author}</b>, {source.date}</span>
        <a className="out" href={source.url} target="_blank" rel="noopener">{READING.original}</a>
      </p>
      <p className="essay__how">
        {edition.id === "short" ? READING.short(thousands(edition.words), thousands(editions.full.words)) : READING.full(thousands(edition.words))}{" "}
        <span className="essay__credit">{READING.credit[edition.id]}</span>
        <span className="essay__prompt">{touch() ? READING.phoneStart : READING.mobileStart}</span>
      </p>
    </header>
  );
}

/** Anthropic's own headings are in the serif, as its text is. The short version's are this site's, in the sans. */
function Headings({ section, before }: { section: Section; before?: Section }) {
  if (section.heads.length)
    return (
      <>
        {section.heads.map(({ level, text }) => {
          const Tag = (["h2", "h3", "h4"] as const)[level - 1];
          return <Tag key={text} className={`essay__h essay__h--${level}`}>{text}</Tag>;
        })}
      </>
    );
  // The full text's opening has no heading of its own to show.
  if (section.blocks[0].id.startsWith("p")) return <h2 className="visually-hidden">{section.title}</h2>;
  return (
    <>
      {before?.part !== section.part && <h2 className="essay__group">{section.part_title}</h2>}
      <h3 className="essay__part">{section.title}</h3>
    </>
  );
}

/** The PDF page a paragraph begins on: beside each one in the short version, whose lines come from all over
 *  the constitution, and in the full text wherever a new page begins. */
function pageMarks(edition: Edition): Map<string, string> {
  const out = new Map<string, string>();
  let last = 0;
  for (const section of edition.sections)
    for (const block of section.blocks) {
      const { page } = edition.marks.get(edition.unit(block.sentence_ids[0])!)!;
      if (edition.id === "short" || page !== last) out.set(block.id, pageMark(page));
      last = page;
    }
  return out;
}

export const Essay = memo(function Essay({ edition, onPick }: Props) {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = root.current!;
    placeMargins(el);
    const observer = new ResizeObserver(() => placeMargins(el));
    observer.observe(el);
    const fonts = document.fonts;
    const again = () => placeMargins(el);
    fonts?.ready.then(again);
    fonts?.addEventListener("loadingdone", again);
    return () => {
      observer.disconnect();
      fonts?.removeEventListener("loadingdone", again);
    };
  }, [edition]);

  const pick = (event: MouseEvent) => {
    const target = event.target as HTMLElement;
    // A link in the text, or the other text's name beside it, goes where it says.
    if (target.closest("a") || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const sentence = target.closest<HTMLElement>("[data-band]")?.dataset.band ?? target.closest<HTMLElement>("[data-s]")?.dataset.s;
    if (!sentence) return;
    // Selecting words to copy is not a click on the sentence.
    if (!window.getSelection()?.isCollapsed) return;
    onPick({ sentence });
  };
  const pages = pageMarks(edition);
  return (
    <div
      className="essay"
      data-edition={edition.id}
      ref={root}
      onClick={pick}
      onKeyDown={(event) => {
        const sentence = (event.target as HTMLElement).dataset?.s;
        if (sentence && (event.key === "Enter" || (event.key === " " && focusByKeys()))) {
          event.preventDefault();
          onPick({ sentence, enter: event.key === "Enter" });
        }
      }}
    >
      <TitleBlock edition={edition} />
      {edition.sections.map((section, index) => (
        <section key={section.id} className="essay__section" id={`section-${section.id}`} data-section={section.id}>
          <Headings section={section} before={edition.sections[index - 1]} />
          {section.blocks.map((block) => (
            <BlockView key={block.id} block={block} edition={edition} page={pages.get(block.id)} />
          ))}
        </section>
      ))}
    </div>
  );
});

/** The words on the reading line `y` (a viewport coordinate), or the nearest above it. */
export function sentenceAt(root: HTMLElement, y: number): string | null {
  const blocks = [...root.querySelectorAll<HTMLElement>(".blk")];
  let lo = 0;
  let hi = blocks.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (blocks[mid].getBoundingClientRect().top <= y) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  if (found < 0) return blocks[0]?.querySelector<HTMLElement>(".s")?.dataset.s ?? null;
  let last: string | null = null;
  for (const span of blocks[found].querySelectorAll<HTMLElement>(".s")) {
    const rects = span.getClientRects();
    if (!rects.length) continue;
    if (rects[0].top > y && last) break;
    last = span.dataset.s!;
    if (rects[rects.length - 1].bottom >= y) break;
  }
  return last;
}
