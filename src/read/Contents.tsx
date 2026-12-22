// The left column: where you are, then the rest when you reach for it. After the Library reader's
// outline (reader/page/Outline.tsx): contents, then the map's topics in their areas' colours, sticky, with its own scroll.
//
// At rest the column holds one small block at its top: the section the words in hand belong to, and
// under it their topic in its area's colour. The block is a button. The whole contents and the topics
// fade in under it, without moving it or the text, when you reach for them: while you scroll yourself (after about 250px in one gesture; a scroll the page
// makes, to a link or a selected sentence, does not count), while the pointer or the keyboard is in
// the column, and after a press of the block until Escape, a press elsewhere or a choice from the
// list. Hidden, the list is hidden from the keyboard and screen readers too. The button beside the
// block settles it: one press keeps the list open, the next keeps it shut, so it no longer comes
// and goes, and the choice is remembered (after the Library reader's QuietColumn).
//
// Where the column is a drawer (a narrower window, a phone) the same block stands at the top of the
// text and opens the drawer.

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import type { Edition, Section } from "../api";
import { focusByKeys } from "../keys";
import { useCorpus } from "../corpus";
import { READING } from "../words";
import { reducedMotion } from "../theme";
import { pageMark } from "./where";

interface Props {
  edition: Edition;
  /** The words in hand: their section and topic make the block. */
  subject: string | null;
  spot: string | null;
  onSpot(topic: string | null): void;
  /** Go to the topic's next passage here (the one before it with `back`). */
  onTopic(topic: string, back: boolean): void;
  /** The drawer, where the column is one. */
  open: boolean;
  onOpen(): void;
  onClose(): void;
}

const KEEP_KEY = "constitution-contents";

/** The contents column: kept open, kept shut, or (nothing chosen) coming and going with the reader. */
type ContentsKeep = "open" | "shut" | null;

function readKeep(): ContentsKeep {
  try {
    const value = localStorage.getItem(KEEP_KEY);
    return value === "open" || value === "shut" ? value : null;
  } catch {
    return null;
  }
}

function storeKeep(keep: ContentsKeep): void {
  try {
    if (keep) localStorage.setItem(KEEP_KEY, keep);
    else localStorage.removeItem(KEEP_KEY);
  } catch {
    // Private windows may refuse storage; the choice then lasts for the visit.
  }
}

/** How far one deliberate scroll travels before the list appears, and how long it stays after scrolling stops. */
const TRAVEL = 250;
const LINGER = 1200;
/** Input events closer together than this are one gesture. */
const GESTURE = 260;
const SCROLL_KEYS = new Set(["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"]);

/** Wide enough for the column beside the text (read.css turns it into a drawer below 87.4em). */
const COLUMN = "(min-width: 87.41em)";
function useColumn(): boolean {
  return useSyncExternalStore(
    (change) => {
      const query = window.matchMedia(COLUMN);
      query.addEventListener("change", change);
      return () => query.removeEventListener("change", change);
    },
    () => window.matchMedia(COLUMN).matches,
  );
}

/** Go to a section. From the keyboard, the focus goes with it to its first sentence. */
const go = (id: string) => {
  const at = document.getElementById(id);
  if (!at) return;
  at.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
  if (focusByKeys()) at.querySelector<HTMLElement>(".s[data-s]")?.focus({ preventScroll: true });
};

/** The section the words in hand are in, and their topic. */
export function useWhere(edition: Edition, subject: string | null, spot: string | null) {
  const corpus = useCorpus();
  const marks = subject ? edition.marks.get(subject) : undefined;
  if (!subject || !marks) return null;
  const topic = spot && marks.topic_ids.includes(spot) ? spot : marks.topic_ids[0];
  const part = edition.sectionOf(subject)?.title ?? "";
  const label = topic ? corpus.topic(topic).label : undefined;
  // A section can have its topic's own name ("Safe dissent"). The name is then said once.
  return { part, topic, topicLabel: label?.toLowerCase() === part.toLowerCase() ? undefined : label };
}

/** The block: the section, then the topic in its area's colour. A button that reveals or opens the rest.
    `brief` is for a phone's bar, too narrow for a section's name: the one word that says what it opens,
    over the page being read. */
export function Where({ edition, subject, spot, expanded, controls, onPress, className, brief }: { edition: Edition; subject: string | null; spot: string | null; expanded: boolean; controls: string; onPress(): void; className?: string; brief?: boolean }) {
  const where = useWhere(edition, subject, spot);
  return (
    <button type="button" className={`where ${className ?? ""}`} aria-expanded={expanded} aria-controls={controls} onClick={onPress} title={READING.whereTip}
      style={where?.topic ? ({ "--here": `var(--tone-${where.topic})` } as CSSProperties) : undefined}>
      <span className="where__name">{where && !brief ? where.part : READING.contents}</span>
      {brief && subject && <span className="where__page">{pageMark(edition.pageOf(subject))}</span>}
      {!brief && where?.topicLabel && (
        <span className="where__topic" data-tone={where.topic}>
          <span className="topic__dot" />
          <span>{where.topicLabel}</span>
        </span>
      )}
    </button>
  );
}

/** The sections under the part of the document (or the group of the short version) they stand in. */
function partsOf(edition: Edition) {
  const parts: { id: string; title: string; sections: Section[] }[] = [];
  for (const section of edition.sections) {
    const last = parts[parts.length - 1];
    if (last?.id === section.part) last.sections.push(section);
    else parts.push({ id: section.part, title: section.part_title, sections: [section] });
  }
  return parts;
}

export function Contents({ edition, subject, spot, onSpot, onTopic, open, onOpen, onClose }: Props) {
  const corpus = useCorpus();
  const column = useColumn();
  const current = subject ? edition.sectionOf(subject) : null;
  const parts = useMemo(() => partsOf(edition), [edition]);
  const counts = useMemo(() => {
    const tally = new Map<string, number>();
    for (const row of edition.marks.values()) for (const topic of row.topic_ids) tally.set(topic, (tally.get(topic) ?? 0) + 1);
    return tally;
  }, [edition]);
  const nav = useRef<HTMLElement>(null);

  // Why the list is showing: a deliberate scroll, the pointer or focus in the column, a press of the block.
  const [scrolled, setScrolled] = useState(false);
  const [inside, setInside] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [keep, setKeep] = useState<ContentsKeep>(readKeep);
  // Coming and going with the reader; kept open, it simply stays.
  const passing = column && keep !== "open" && (pressed || (keep !== "shut" && (scrolled || inside || focused)));
  const revealed = column && (keep === "open" || passing);
  const settle = (next: ContentsKeep) => {
    setKeep(next);
    storeKeep(next);
    setPressed(false);
    setScrolled(false);
    setInside(false);
    setFocused(false);
  };

  // A deliberate scroll: wheel, touch or keys moving the text at least TRAVEL pixels in one gesture.
  useEffect(() => {
    if (!column) return;
    let gesture = 0;
    let from = window.scrollY;
    let quiet = 0;
    const input = (event: Event) => {
      if (event instanceof KeyboardEvent && !SCROLL_KEYS.has(event.key)) return;
      if (event.target instanceof Element && event.target.closest(".contents, .pane, .lg, input, textarea, [contenteditable]")) return;
      const now = performance.now();
      if (now - gesture > GESTURE) from = window.scrollY;
      gesture = now;
    };
    const scroll = () => {
      if (performance.now() - gesture > GESTURE) return;
      gesture = performance.now();
      if (Math.abs(window.scrollY - from) >= TRAVEL) setScrolled(true);
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => setScrolled(false), LINGER);
    };
    window.addEventListener("wheel", input, { passive: true });
    window.addEventListener("touchmove", input, { passive: true });
    window.addEventListener("keydown", input);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", input);
      window.removeEventListener("touchmove", input);
      window.removeEventListener("keydown", input);
      window.removeEventListener("scroll", scroll);
      window.clearTimeout(quiet);
    };
  }, [column]);

  // Opened by a press, the list stays until Escape or a press outside the column.
  useEffect(() => {
    if (!pressed) return;
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setPressed(false);
    };
    const away = (event: PointerEvent) => {
      if (!nav.current?.contains(event.target as Node)) setPressed(false);
    };
    window.addEventListener("keydown", key, true);
    document.addEventListener("pointerdown", away, true);
    return () => {
      window.removeEventListener("keydown", key, true);
      document.removeEventListener("pointerdown", away, true);
    };
  }, [pressed]);

  // A choice from the list ends a press and closes the drawer.
  const chosen = useCallback(() => {
    setPressed(false);
    onClose();
  }, [onClose]);

  // Which of a topic's passages here the one in hand is, counted from one.
  const nth = (id: string) => (subject && edition.marks.get(subject)?.topic_ids.includes(id) ? edition.order.filter((sid) => edition.marks.get(sid)!.topic_ids.includes(id)).indexOf(subject) + 1 : 0);
  const now = subject ? (edition.marks.get(subject)?.topic_ids ?? []) : [];
  const topicRow = (id: string) => (
    <button key={id} type="button" className="topics__row" data-tone={id} data-now={now.includes(id) ? "" : undefined} aria-pressed={spot === id} onClick={(event) => onTopic(id, event.shiftKey)} data-topic-tip={id} data-topic-does={READING.topicDoes(counts.get(id)!, edition.id)}>
      <span className="topic__dot" />
      <span className="topics__label">{corpus.topic(id).label}</span>
      {spot === id && <span className="count">{nth(id) ? `${nth(id)} of ${counts.get(id)}` : counts.get(id)}</span>}
    </button>
  );
  const hidden = column && !revealed;
  const jump = (id: string) => (event: MouseEvent) => {
    event.preventDefault();
    go(`section-${id}`);
    chosen();
  };

  return (
    <nav
      ref={nav}
      className="contents"
      aria-label="Contents and topics"
      data-open={open ? "" : undefined}
      data-reveal={revealed ? "" : undefined}
      data-passing={passing ? "" : undefined}
      onPointerEnter={(event) => event.pointerType === "mouse" && setInside(true)}
      onPointerLeave={() => setInside(false)}
      onFocus={(event) => event.target.matches(":focus-visible") && setFocused(true)}
      onBlur={(event) => {
        if (nav.current?.contains(event.relatedTarget as Node)) return;
        setFocused(false);
        // The drawer lies over the text: it closes when the keyboard goes on to something else.
        if (open && event.relatedTarget) onClose();
      }}
    >
      <div className="contents__scroll">
        <button type="button" className="control contents__close" onClick={onClose}>
          Close
        </button>
        <div className="contents__hold">
          <Where className="contents__where" edition={edition} subject={subject} spot={spot} expanded={column ? !!revealed : open} controls="contents-list"
            onPress={() => (!column ? onOpen() : keep === "open" ? settle("shut") : setPressed(!pressed))} />
          {column && (
            <button type="button" className="column-keep" aria-pressed={keep === "open"} aria-label={READING.keepOpen}
              title={keep === "open" ? READING.keepShut : READING.keepOpen} onClick={() => settle(keep === "open" ? "shut" : "open")}>
              <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                <rect x="2" y="3.75" width="16" height="12.5" rx="2.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path className="column-keep__bar" d="M6 7.25v5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
        <div className="contents__list" id="contents-list" aria-hidden={hidden || undefined} inert={hidden || undefined}>
          <ol className="toc">
            {parts.map((part) => {
              // A part with one section of its own name is that section.
              const [first, ...more] = part.sections;
              const items = first.title === part.title ? more : part.sections;
              return (
                <li key={part.id} className="toc__section" data-current={current && (items.length ? current === first && first.title === part.title : current === first) ? "" : undefined}>
                  <a className="toc__title" href={`#section-${first.id}`} onClick={jump(first.id)}>{part.title}</a>
                  {items.length > 0 && (
                    <ol className="toc__items">
                      {items.map((section) => (
                        <li key={section.id} data-current={current === section ? "" : undefined}>
                          <a href={`#section-${section.id}`} onClick={jump(section.id)}>{section.title}</a>
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              );
            })}
          </ol>
          <h2 className="contents__h">
            {READING.topics}
            {spot && (
              <button type="button" className="textlink topics__clear" onClick={() => onSpot(null)}>
                {READING.allTopics}
              </button>
            )}
          </h2>
          <div className="topics">
            {/* The list keeps its order while you read: the topic of the words in hand is marked
                where they stand, so nothing moves as the text scrolls. */}
            {corpus.areas.map((group) => {
              const shown = group.topics.filter((id) => counts.get(id));
              if (!shown.length) return null;
              return (
                <div key={group.id} className="topics__family" role="group" aria-label={group.name}>
                  {shown.map((id) => topicRow(id))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
