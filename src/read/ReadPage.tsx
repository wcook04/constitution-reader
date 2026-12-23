// One text beside its notes. Exactly one stretch of it is lit (a line of the short version, a passage
// of the full text), and the pane is about those words: the ones the reader selected ("Stay here"),
// else the ones on the reading line as the text scrolls ("Follow scrolling"). Pointing at others washes
// them and changes nothing else. The address holds only a selection.
//
// A link to a sentence opens the text there without selecting it: the pane is on those words and the
// address then drops them, so the pane follows as soon as you scroll. The place being read is kept
// with the history entry, so a reload or Back returns to it. Links to a question or to a linked
// passage keep the selection. On a phone, where the notes cover half the text, such a link lights the
// words and leaves the notes shut until they are pressed.
//
// In the code below a "sentence" is whichever of the two is selected, by the id of its first sentence. An
// address can also name one sentence inside a passage of the full text (a search result, a page mark on the
// map), and so can pressing a passage again: the passage is then the one in hand, and that sentence of it
// is marked (`exact`).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { barOver, cramped } from "../bar";
import { holdPlace } from "../rows/place";
import { phone, sideways, usePhone } from "../phone";
import { useLayer } from "../way/layers";
import { useCorpus } from "../corpus";
import { useGlossary } from "../glossary/gloss";
import { heightOf, mark, unmark } from "../graph/inText";
import { wordsOf } from "../graph/quoting";
import { acts, focusByKeys, moveFocus, tooSoon } from "../keys";
import { lostIn } from "../lost";
import { LostLine } from "../LostLine";
import { navigate, PANES, type PaneView, type Route } from "../router";
import { reducedMotion } from "../theme";
import { READING, SKIP_NOTES } from "../words";
import { Beside } from "./Beside";
import { Contents, Where } from "./Contents";
import { Essay, sentenceAt, type Pick } from "./Essay";
import { Pane, type PaneState } from "./Pane";
import { place, setPeer } from "./place";
import { setStop } from "./stops";
import "./read.css";

type ReadRoute = Extract<Route, { view: "read" }>;

/** Keep the sentence being followed with the current history entry, beside whatever else it holds. */
function keep(edition: string, sentence: string) {
  const state = (window.history.state ?? {}) as Record<string, unknown>;
  const was = state.reading as { edition: string; sentence: string } | undefined;
  if (was?.edition === edition && was.sentence === sentence) return;
  window.history.replaceState({ ...state, reading: { edition, sentence } }, "", window.location.href);
}

/** The sentence a reader was following in this text, kept with the current history entry. */
function keptPlace(edition: string): string | undefined {
  const kept = (window.history.state as { reading?: { edition: string; sentence: string } } | null)?.reading;
  return kept?.edition === edition ? kept.sentence : undefined;
}

/** Where the lit sentence's first line stood in the window, and whether it was selected, kept with the
 *  history entry, so Back puts it at the same height, as it was. */
interface Line {
  sentence: string;
  top: number;
  loose: boolean;
}

function keepLine(line: Line) {
  const state = (window.history.state ?? {}) as Record<string, unknown>;
  const was = state.line as Line | undefined;
  if (was?.sentence === line.sentence && was.top === line.top && was.loose === line.loose) return;
  window.history.replaceState({ ...state, line }, "", window.location.href);
}

function keptLine(sentence: string): Line | undefined {
  const line = (window.history.state as { line?: Line } | null)?.line;
  return line?.sentence === sentence ? line : undefined;
}

/** The top of the notes where they lie over the foot of the text (a narrow window), else undefined. */
function sheetTop(): number | undefined {
  const pane = document.querySelector<HTMLElement>(".read .pane");
  // A phone on its side has the notes beside the text.
  if (sideways()) return undefined;
  return pane && getComputedStyle(pane).position === "fixed" ? pane.getBoundingClientRect().top : undefined;
}

/** In a very short window the open notes cover the whole of it. */
const covered = () => (sheetTop() ?? Infinity) < window.innerHeight * 0.2;

/** The foot of the text's part of the window. Notes that cover it all leave the text the place it
 *  will have once they are closed. */
const essayBottom = () => (covered() ? window.innerHeight : sheetTop() ?? window.innerHeight);

export function ReadPage({ route }: { route: ReadRoute }) {
  const corpus = useCorpus();
  const edition = corpus.editions[route.edition];
  const other = corpus.other(route.edition);
  const column = useRef<HTMLDivElement>(null);
  const named = route.sentence ? (edition.unit(route.sentence) ?? null) : null;
  const exact = named && route.sentence !== named ? route.sentence! : null;
  /** Where that sentence stands in its passage. */
  const one = useMemo(() => (exact ? wordsOf(edition, named!).sentences[edition.marks.get(named!)!.sentences.indexOf(exact)] : null), [edition, named, exact]);
  /** A plain link to a sentence: it names no question or linked passage. */
  const plain = !!named && !route.claim && !route.ask;
  // Such a link opens on that sentence without selecting it. The address goes on naming it, so a reload
  // or Back returns there, until the reader moves on. On a phone the notes must be shut from the start.
  const [loose, setLoose] = useState<string | null>(null);
  const [text, setText] = useState<string | null>(null);
  if (text !== route.edition) {
    setText(route.edition);
    setLoose(plain && phone() ? named : null);
  }
  const pin = named !== loose ? named : null;
  const [follow, setFollow] = useState<string | null>(null);
  const [spot, setSpot] = useState<string | null>(null);
  const [contents, setContents] = useState(false);
  // The drawer takes the keyboard when it opens, and gives it back to the block that opened it.
  const openContents = useCallback(() => {
    setContents(true);
    if (focusByKeys()) requestAnimationFrame(() => document.querySelector<HTMLElement>(".contents__close")?.focus({ preventScroll: true }));
  }, []);
  const closeContents = useCallback(() => {
    const inside = focusByKeys() && !!document.activeElement?.closest(".contents");
    setContents(false);
    if (inside) document.querySelector<HTMLElement>(".read__where .where")?.focus({ preventScroll: true });
  }, []);
  // The pane put away. It comes back when a sentence is selected, by a click, a key or an address.
  const [away, putAway] = useState(place.alone);
  // On a phone the text has the window. The notes are out while a sentence is selected, and only then.
  const small = usePhone();
  const alone = small ? !pin : away;
  const setAlone = useCallback((on: boolean) => {
    place.alone = on;
    putAway(on);
  }, []);
  // The sentence a link (or a reload) opened on. While it is on the reading line the pane stays on
  // it, though a neighbour may share that line. Links to specific evidence stay pinned.
  const held = useRef<{ sentence: string; settled: number } | null>(null);
  // The sentence the page was opened on, by a link, a reload or Back, until one is selected here.
  const arrived = useRef<string | null>(null);
  const subject = pin ?? follow;
  const state: PaneState = pin ? "selected" : "following";

  const span = useCallback((sentence: string) => column.current?.querySelector<HTMLElement>(`.s[data-s="${CSS.escape(sentence)}"]`) ?? null, []);
  const readingLine = () => {
    const top = barOver();
    // On a phone the bottom part of the window belongs to Context.
    const bottom = essayBottom();
    return top + (bottom - top) * 0.3;
  };

  const inside = useRef({ named, one });
  inside.current = { named, one };
  /** How far the window should scroll to seat a sentence on the reading line, raised when that keeps
   *  the whole sentence clear of the bar and (on a phone) the pane. Where the address names one sentence of a
   *  passage and that would stand under the foot, it takes the passage's place. */
  const seat = (el: HTMLElement, lift = 8) => {
    const bar = barOver();
    const bottom = essayBottom();
    const floor = bottom - 12;
    let at = readingLine() - lift;
    const whole = el.getBoundingClientRect();
    const { named, one } = inside.current;
    const there = one && el.dataset.s === named ? heightOf(named!, one) : null;
    const { top, height } = there && at + there.bottom - whole.top > floor ? { top: there.top, height: there.bottom - there.top } : whole;
    if (at + height > floor) at = floor - height >= bar + 12 ? floor - height : bar + (height > bottom - bar ? 12 : (bottom - bar - height) / 2);
    return Math.max(0, window.scrollY + top - at);
  };

  /** Put a sentence on the reading line, at once. */
  const placeOn = useCallback(
    (sentence: string) => {
      const el = span(sentence);
      if (!el) return;
      const top = seat(el);
      if (Math.abs(top - window.scrollY) > 2) window.scrollTo({ top });
    },
    [span],
  );

  // The text puts the reader back itself (on the sentence the address names, or the one kept with
  // the history entry), so the browser's own scroll restoration is off for reading entries. It is
  // restored for whatever page comes next.
  useEffect(() => {
    window.history.scrollRestoration = "manual";
  });
  useEffect(() => () => {
    window.history.scrollRestoration = "auto";
  }, []);

  // Arriving in a text: at the selected sentence, else where this text was last read (in this
  // visit, or in this history entry before a reload), else its top.
  useLayoutEffect(() => {
    place.edition = route.edition;
    // An address whose sentence is not here opens at the top, where the page says so.
    const kept = route.sentence ? undefined : (place.last[route.edition] ?? keptPlace(route.edition));
    const target = named ?? kept;
    const el = target ? span(target) : null;
    // Back to an entry the reader left: the sentence goes back to the height it stood at, if all of it
    // fits there; it stays the sentence in hand, as it was.
    const was = named && el ? keptLine(named) : undefined;
    const bar = barOver();
    const back = el && was && was.top >= bar + 4 && was.top + el.getBoundingClientRect().height <= essayBottom() - 4 ? was : undefined;
    if (el) window.scrollTo({ top: back ? Math.max(0, window.scrollY + el.getBoundingClientRect().top - back.top) : seat(el) });
    else window.scrollTo({ top: 0 });
    arrived.current = plain ? named : null;
    if (named && back) {
      held.current = null;
      setLoose(phone() && back.loose ? named : null);
      setFollow(named);
      keep(route.edition, named);
    } else if (plain || (!named && kept && el)) {
      // For half a second the page is still settling (its typeface arrives, the browser may restore
      // an old scroll position, a scroll begun on the page before may still be running): the
      // sentence is put back on the line if it is moved.
      const sentence = (named ?? kept)!;
      held.current = { sentence, settled: performance.now() + 500 };
      setFollow(sentence);
      setLoose(plain ? sentence : null);
      keep(route.edition, sentence);
      void document.fonts?.ready.then(() => held.current?.sentence === sentence && placeOn(sentence));
    } else {
      held.current = null;
      setLoose(null);
      setFollow(window.scrollY < 24 ? edition.order[0] : sentenceAt(column.current!, readingLine()));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.edition]);

  // Where the sentence in hand stands is kept with this history entry once the page is still.
  useEffect(() => {
    if (!subject) return;
    let timer = 0;
    const note = () => {
      const rect = span(subject)?.getClientRects()[0];
      if (rect) keepLine({ sentence: subject, top: Math.round(rect.top), loose: subject === loose });
    };
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(note, 300);
    };
    later();
    window.addEventListener("scroll", later, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", later);
    };
  }, [subject, loose, span, route.edition]);

  // The sentence being followed is kept with this history entry, after the reading settles, so a
  // reload of an address that names no sentence returns to it. The address itself is unchanged.
  useEffect(() => {
    if (pin || !follow) return;
    const timer = window.setTimeout(() => keep(route.edition, follow), 400);
    return () => window.clearTimeout(timer);
  }, [pin, follow, route.edition]);

  // Once the reader moves on from the sentence a plain link named, the address stops naming it. Only
  // the reader's own scrolling counts (wheel, touch, keys, the scroll bar), not a scroll the page or
  // the browser makes by itself.
  const touched = useRef(0);
  useEffect(() => {
    const mark = () => (touched.current = performance.now());
    const events = ["wheel", "touchmove", "keydown", "pointerdown"] as const;
    for (const name of events) window.addEventListener(name, mark, { passive: true, capture: true });
    return () => {
      for (const name of events) window.removeEventListener(name, mark, { capture: true });
    };
  }, []);
  useEffect(() => {
    if (!loose || !follow || follow === loose) return;
    const drop = () => {
      if (performance.now() - touched.current > 1500) return false;
      setLoose(null);
      // Only while this text's address is still the one showing (a click away has not replaced it).
      const showing = window.location.hash.split("?")[0] === `#/read/${route.edition}/${route.sentence}`;
      if (named === loose && showing) navigate({ view: "read", edition: route.edition, pane: route.pane }, { replace: true });
      return true;
    };
    if (drop()) return;
    const later = () => drop() && window.removeEventListener("scroll", later);
    window.addEventListener("scroll", later, { passive: true });
    return () => window.removeEventListener("scroll", later);
  }, [loose, follow, named, route.sentence, route.edition, route.pane]);

  // Following the scroll: the sentence on the reading line.
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const root = column.current;
      if (!root) return;
      if (held.current) {
        if (performance.now() < held.current.settled) return placeOn(held.current.sentence);
        // Still on the reading line, give or take a line: the pane stays on it.
        const rects = span(held.current.sentence)?.getClientRects();
        const line = readingLine();
        if (rects?.length && rects[0].top <= line + 14 && rects[rects.length - 1].bottom >= line - 14) return;
        held.current = null;
      }
      const next = window.scrollY < 24 ? edition.order[0] : sentenceAt(root, readingLine());
      setFollow((was) => (was === next ? was : next));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [edition]);

  // The three states are written onto the sentence spans directly; the text itself never re-renders.
  const lit = useRef<Record<string, HTMLElement[]>>({});
  const light = useCallback((attr: string, sentence: string | readonly string[] | null) => {
    for (const el of lit.current[attr] ?? []) el.removeAttribute(attr);
    const root = column.current;
    const wanted = typeof sentence === "string" ? [sentence] : (sentence ?? []);
    lit.current[attr] = root ? wanted.flatMap((id) => [...root.querySelectorAll<HTMLElement>(`[data-s="${CSS.escape(id)}"], [data-band="${CSS.escape(id)}"]`)]) : [];
    for (const el of lit.current[attr]) el.setAttribute(attr, "");
  }, []);
  useEffect(() => light("data-pin", pin), [light, pin, edition]);
  // With the notes shut nothing is lit but the words that a link opened on.
  useEffect(() => light("data-follow", pin ? null : alone ? loose : follow), [light, follow, pin, alone, loose, edition]);
  useEffect(() => {
    // Where the notes would cover the text, a link to a sentence shows the sentence and leaves them shut.
    if (pin && !phone() && place.alone && !(cramped() && arrived.current === pin)) setAlone(false);
  }, [pin, setAlone]);

  // The text is one stop for Tab: the sentence in hand with its own links and terms (stops.ts). The
  // terms are marked once the glossary arrives, so the stop is written again then.
  const glossary = useGlossary();
  const stops = useRef<HTMLElement[]>([]);
  useEffect(() => {
    const at = subject ?? edition.order[0];
    stops.current = setStop(at ? span(at) : null, !!pin || (!!follow && !alone), stops.current);
  }, [subject, pin, follow, alone, edition, glossary, span]);
  // The one sentence that the address names is marked while its passage is in hand.
  const shown = subject === named ? one : null;
  useLayoutEffect(() => {
    if (!shown) return;
    mark("sentence", named!, [shown]);
    return () => unmark("sentence");
  }, [shown, named, glossary]);
  /** The focus goes with the sentence chosen by a key. A reader who has only used the pointer and the
   *  arrows sees the sentence light up as before, without a ring round it as well (read.css). */
  const focusSentence = useCallback((el: HTMLElement | null) => {
    if (el) moveFocus(el);
  }, []);
  // Enter on a sentence, and "Skip to the notes", move the focus to the open tab, once the notes are out.
  const entering = useRef<string | null>(null);
  const [, again] = useState(0);
  const enterNotes = useCallback((sentence = "") => {
    entering.current = sentence;
    again((n) => n + 1);
  }, []);
  useEffect(() => {
    if (entering.current === null || alone || (entering.current && entering.current !== pin)) return;
    const tab = document.querySelector<HTMLElement>(".pane [role=tab][aria-selected=true]:not(:disabled)");
    if (!tab) return;
    entering.current = null;
    tab.focus({ preventScroll: true });
  });

  // A selection made off screen (a step, a search result, a link) is brought to the reading line.
  const inView = useCallback((el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const top = barOver() + 24;
    return rect.top >= top && rect.bottom <= essayBottom() - 16;
  }, []);
  const bring = useCallback(
    (el: HTMLElement | null) => {
      if (!el || inView(el)) return;
      window.scrollTo({ top: seat(el, 0), behavior: reducedMotion() ? "auto" : "smooth" });
    },
    [inView],
  );
  // A sentence that was clicked is where the reader is looking: it stays there. Only on a phone, where
  // the notes come up over the foot of the window, is it raised, by no more than uncovers it.
  const clicked = useRef(false);
  const uncover = useCallback((el: HTMLElement) => {
    const floor = essayBottom();
    if (floor >= window.innerHeight) return;
    const bar = barOver();
    const rect = el.getBoundingClientRect();
    const by = Math.min(rect.bottom - (floor - 6), rect.top - (bar + 8));
    if (rect.bottom > floor && by > 0) window.scrollBy({ top: by, behavior: reducedMotion() ? "auto" : "smooth" });
  }, []);
  useEffect(() => {
    const el = pin ? span(pin) : null;
    if (!clicked.current) return bring(el);
    clicked.current = false;
    if (!el) return;
    // After the notes are drawn: they may have been put away until this click.
    const frame = requestAnimationFrame(() => uncover(el));
    return () => cancelAnimationFrame(frame);
  }, [pin, span, bring, uncover]);

  // Where the text switch lands, and where this text reopens.
  useEffect(() => {
    if (!subject) return;
    place.last[route.edition] = subject;
    // Straight after the text switch, pressing it again goes back to the sentence it was pressed at.
    const crossed = place.crossed;
    if (crossed && crossed.from === other) {
      crossed.landed ??= subject;
      if (crossed.landed === subject && corpus.editions[other].marks.has(crossed.left)) return setPeer(crossed.left, subject);
    }
    place.crossed = null;
    setPeer(corpus.near(subject), subject);
  }, [subject, route.edition, corpus, other]);
  useEffect(() => () => setPeer(null), []);
  // Leaving this text for the other one: what was in hand here is where the switch comes back to.
  const inHand = useRef(subject);
  inHand.current = subject;
  useEffect(() => {
    const from = route.edition;
    return () => {
      if (inHand.current && edition.marks.has(inHand.current)) place.crossed = { from, left: inHand.current, landed: null };
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.edition]);

  const select = useCallback(
    (sentence: string, view: PaneView = route.pane, replace = false) => {
      setLoose(null);
      arrived.current = null;
      navigate({ view: "read", edition: route.edition, sentence, pane: view }, { replace });
    },
    [route.edition, route.pane],
  );
  const onPick = useCallback(
    (pick: Pick) => {
      // Pressed again, the passage in hand gives the one sentence that was pressed, and then all of it again.
      const again = pick.sentence === pin;
      const next = !again ? pick.sentence : pick.enter ? route.sentence! : pick.at && pick.at !== route.sentence ? pick.at : pick.sentence;
      clicked.current = !again;
      const show = () => select(next);
      // The text is set again, narrower, beside the notes: the sentence pressed keeps its height.
      if (sideways() && !pin) holdPlace(span(pick.sentence), show);
      else show();
      if (pick.enter) enterNotes(pick.sentence);
    },
    [select, pin, route.sentence, enterNotes, span],
  );
  const release = useCallback(() => {
    setLoose(null);
    navigate({ view: "read", edition: route.edition, pane: route.pane });
  }, [route.edition, route.pane]);
  const step = useCallback(
    (by: 1 | -1) => {
      const from = pin ?? follow;
      const at = from ? (edition.position.get(from) ?? -1) : -1;
      const next = edition.order[Math.min(edition.order.length - 1, Math.max(0, at + by))];
      if (!next || next === pin) return;
      select(next, route.pane, !!pin);
      focusSentence(span(next));
    },
    [pin, follow, edition, select, route.pane, focusSentence, span],
  );
  // The other text's sentence takes the focus when a key crossed over.
  const crossing = useRef<string | null>(null);
  useEffect(() => {
    if (crossing.current !== route.edition || !subject || !edition.marks.has(subject)) return;
    crossing.current = null;
    focusSentence(span(subject));
  }, [route.edition, edition, subject, span, focusSentence]);
  /** Put the notes away. The focus goes back to the sentence, which is where the reader will be. */
  const closeNotes = useCallback((back = true) => {
    const keys = focusByKeys();
    if (phone()) {
      const here = pin && span(pin);
      const shown = here && here.getBoundingClientRect().bottom > 0 && here.getBoundingClientRect().top < window.innerHeight;
      if (sideways() && shown) holdPlace(here, release);
      else release();
      return;
    }
    if (pin) release();
    setAlone(true);
    if (back && keys && follow) focusSentence(span(follow));
  }, [pin, release, setAlone, follow, span, focusSentence]);
  useLayer(small && !!pin, () => closeNotes(false));
  useLayer(contents, closeContents, { modal: true });
  // Notes that cover the window close when the focus leaves them for something underneath.
  useEffect(() => {
    if (alone) return;
    const left = (event: FocusEvent) => {
      const at = event.target as Element;
      if (!place.alone && at.closest(".read__column, .contents, .topbar") && covered()) closeNotes(false);
    };
    document.addEventListener("focusin", left);
    return () => document.removeEventListener("focusin", left);
  }, [alone, closeNotes]);
  /** The words in hand as the address is to name them: by the one sentence it names already, or by the passage. */
  const inAddress = subject === named ? route.sentence : subject ?? undefined;
  const setView = useCallback(
    (view: PaneView, ask?: number) => {
      // The URL of an opened answer is also its share link. Changing tab replaces the entry.
      setLoose(null);
      navigate({ view: "read", edition: route.edition, sentence: inAddress, pane: view, claim: route.claim, ask }, { replace: !!pin });
    },
    [pin, inAddress, route.edition, route.claim],
  );
  const setClaim = useCallback(
    (claim: string | null) => {
      setLoose(null);
      navigate({ ...route, pane: "graph", sentence: inAddress, claim: claim ?? undefined }, { replace: !!pin });
    },
    [pin, inAddress, route],
  );

  // A topic in the contents column is a way through the text: selecting it fades the others and goes
  // to its first passage, and each further click goes to its next one, and so on round.
  const stepTopic = useCallback(
    (topic: string, back: boolean) => {
      const here = edition.order.filter((sid) => edition.marks.get(sid)!.topic_ids.includes(topic));
      const from = spot === topic ? (pin ?? follow) : null;
      setSpot(topic);
      const at = from ? (edition.position.get(from) ?? -1) : back ? Infinity : -1;
      const next = back ? [...here].reverse().find((sid) => edition.position.get(sid)! < at) : here.find((sid) => edition.position.get(sid)! > at);
      const to = next ?? (back ? here[here.length - 1] : here[0]);
      if (to) select(to);
    },
    [edition, spot, pin, follow, select],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!acts(event)) return;
      const away = route.pane === "graph" && !!route.claim;
      const onSentence = !!(event.target as HTMLElement).dataset?.s;
      const on = event.key === "ArrowRight" || event.key === "j" || (onSentence && event.key === "ArrowDown");
      const back = event.key === "ArrowLeft" || event.key === "k" || (onSentence && event.key === "ArrowUp");
      if (on || back) {
        if (!tooSoon(event)) step(on ? 1 : -1);
      } else if (event.key === "Escape") {
        // One thing at a time: a definition, the contents drawer, the linked passage, then the answer opened in the
        // pane, then the pane itself if the keyboard is in it, then the selection.
        if (document.querySelector(".term-tip")) return;
        if (contents) {
          closeContents();
          return event.preventDefault();
        }
        const inNotes = focusByKeys() && !!document.activeElement?.closest(".pane");
        const inText = !!document.activeElement?.closest(".s[data-s]");
        if (away) setClaim(null);
        else if (route.ask) setView(route.pane);
        else if (inNotes && subject) {
          if (covered()) setAlone(true);
          bring(span(subject));
          focusSentence(span(subject));
        } else if (pin) {
          release();
          if (inText && follow) focusSentence(span(follow));
        } else if (spot) setSpot(null);
        else return;
      } else if (event.key >= "1" && event.key <= String(PANES.length)) {
        setView(PANES[Number(event.key) - 1]);
      } else if (event.key === "e" && !event.repeat) {
        crossing.current = other;
        navigate({ view: "read", edition: other, sentence: place.peer ?? undefined, pane: place.peer ? route.pane : "notes" });
      } else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, release, setView, setClaim, bring, span, focusSentence, setAlone, contents, closeContents, subject, pin, follow, other, route.pane, route.claim, route.ask, spot]);

  // The top bar takes the block as its last row where the contents are a drawer. The bar's height,
  // which the pane, the drawer and the reading line work from, is then measured, not assumed.
  const [bar, setBar] = useState<HTMLElement | null>(null);
  const [skips, setSkips] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    setSkips(document.getElementById("skips"));
    const header = document.querySelector<HTMLElement>(".topbar");
    setBar(header);
    if (!header) return;
    const root = document.documentElement;
    const fit = () => {
      const row = header.querySelector<HTMLElement>(".read__where");
      // On a phone the rest of the bar goes up with the page (styles/phone.css), and this row stays.
      if (phone()) root.style.removeProperty("--topbar-h");
      else if (row && getComputedStyle(row).display !== "none") root.style.setProperty("--topbar-h", `${header.offsetHeight}px`);
      else root.style.removeProperty("--topbar-h");
    };
    const sizes = new ResizeObserver(fit);
    sizes.observe(header);
    window.addEventListener("resize", fit);
    fit();
    return () => {
      sizes.disconnect();
      window.removeEventListener("resize", fit);
      root.style.removeProperty("--topbar-h");
    };
  }, []);

  const lost = lostIn(route, { sentence: (id) => !!edition.unit(id), claim: (id) => id in corpus.passages });
  // What the pane last said to a screen reader; null until the page has settled (Pane.tsx).
  const said = useRef<string | null>(null);

  return (
    <div className="read" data-contents={contents ? "open" : undefined} data-alone={alone ? "" : undefined}>
      {spot && <style>{`.essay .s:not([data-topics~="${spot}"], [data-pin], [data-follow]) { color: var(--ink-3); background: none; } .essay .rail i:not([data-tone="${spot}"]) { opacity: 0.22; }`}</style>}
      <Contents edition={edition} subject={subject} spot={spot} onSpot={setSpot} onTopic={stepTopic} open={contents} onOpen={openContents} onClose={closeContents} />
      {skips && !alone && createPortal(
        <a className="skip-link" href="#notes" onClick={(event) => {
          event.preventDefault();
          enterNotes();
        }}>{SKIP_NOTES}</a>,
        skips,
      )}
      <div className="read__column" ref={column}>
        <LostLine kind={lost} />
        {/* Where the contents are a drawer: the part and topic of the sentence in hand, which opens it.
            It is a row of the site's top bar, so the text scrolls beneath the bar alone. */}
        {bar && createPortal(
          <div className="read__where">
            <Where edition={edition} subject={subject} spot={spot} expanded={contents} controls="contents-list" onPress={openContents} brief={small} />
          </div>,
          bar,
        )}
        <Essay edition={edition} onPick={onPick} />
      </div>
      {/* After the text, which it finds its place in once the text is on the page. */}
      {subject && (pin || !alone) && <Beside edition={edition} sentence={subject} exact={subject === named ? exact : null} selected={!!pin} span={span} />}
      {alone && !small && (
        <button type="button" className="pane-open" onClick={() => {
          setAlone(false);
          if (focusByKeys()) enterNotes();
        }}>{READING.open}</button>
      )}
      {!alone && <Pane
        said={said}
        onClose={() => closeNotes()}
        edition={edition}
        sentence={subject}
        exact={subject === named ? exact : null}
        state={state}
        view={route.pane}
        claim={route.claim ?? null}
        ask={route.ask ?? null}
        onAuto={release}
        onReturn={() => subject && placeOn(subject)}
        onStay={() => inAddress && select(inAddress)}
        onView={setView}
        onClaim={setClaim}
      />}
    </div>
  );
}
