// The card for a topic, for a dot or a ring on the map, or for a change since January, under the pointer
// or the keyboard focus. A topic's has its line on the map and what selecting it does there. A dot's or a
// ring's has its point, where that stands, and how it bears on the point that is shown, if the two are
// linked. A change's says what changed, and where each version has it. One card for the whole site, after the definition card (glossary/TermTip.tsx). Beside the contents column it opens to
// the right of the list, so the list stays readable; elsewhere it opens above the name, the dot or the ring.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { barFoot } from "./bar";
import { useCorpus } from "./corpus";
import { resting } from "./map/still";
import { pageMark } from "./read/where";
import { PANE } from "./words";

const EDGE = 8;
const GAP = 8;
const NAMED = "[data-topic-tip], .topic[data-tone], [data-point-tip], [data-change-tip]";

export function TopicTip() {
  const corpus = useCorpus();
  const [at, setAt] = useState<HTMLElement | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const timer = useRef(0);

  useEffect(() => {
    const named = (target: EventTarget | null) => {
      const el = target instanceof Element ? target.closest<HTMLElement>(NAMED) : null;
      return el && !el.closest(".topic-tip") ? el : null;
    };
    const show = (el: HTMLElement, wait: number) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setAt(el), wait);
    };
    const hide = (wait: number) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setAt(null), wait);
    };
    const over = (event: PointerEvent) => {
      const el = resting() ? null : named(event.target);
      // With a card already open, the next name answers at once.
      if (el) show(el, card.current ? 0 : 220);
    };
    const out = (event: PointerEvent) => named(event.target) && hide(120);
    const focus = (event: FocusEvent) => {
      const el = named(event.target);
      if (el && el.matches(":focus-visible")) show(el, 0);
    };
    const blur = (event: FocusEvent) => named(event.target) && hide(0);
    const key = (event: KeyboardEvent) => event.key === "Escape" && hide(0);
    const away = () => hide(0);
    // A scroll closes an open card. It does not cancel one about to open: the pointer may have just arrived.
    const scrolled = () => setAt(null);
    document.addEventListener("pointerover", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", blur);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", scrolled, true);
    window.addEventListener("hashchange", away);
    return () => {
      window.clearTimeout(timer.current);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", blur);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", scrolled, true);
      window.removeEventListener("hashchange", away);
    };
  }, []);

  useLayoutEffect(() => {
    const node = card.current;
    if (!node || !at) return;
    if (!at.isConnected) return setAt(null);
    const name = at.getBoundingClientRect();
    const top = barFoot() + EDGE;
    const within = (value: number, low: number, high: number) => Math.max(low, Math.min(value, Math.max(low, high)));
    const beside = at.closest(".contents") && name.right + GAP + node.offsetWidth <= window.innerWidth - EDGE;
    const above = name.top - GAP - node.offsetHeight;
    const x = beside ? name.right + GAP : within(name.left - 10, EDGE, window.innerWidth - node.offsetWidth - EDGE);
    const y = beside ? within(name.top - 8, top, window.innerHeight - node.offsetHeight - EDGE) : above >= top ? above : within(name.bottom + GAP, top, window.innerHeight - node.offsetHeight - EDGE);
    node.style.left = `${Math.round(x)}px`;
    node.style.top = `${Math.round(y)}px`;
  }, [at]);

  if (!at) return null;
  const { topicTip, tone, topicDoes, pointTip, pointBears, changeTip } = at.dataset;
  if (changeTip) {
    const [changed, nth] = changeTip.split(".");
    const { text, then, now } = corpus.passages[changed].january![Number(nth)];
    const places = ([[PANE.then, then], [PANE.now, now]] as const).filter(([, quotes]) => quotes.length)
      .map(([version, quotes]) => `${version}, ${[...new Set(quotes.map(({ pages }) => pageMark(...pages)))].join(" and ")}`);
    return (
      <div ref={card} className="term-tip topic-tip" role="tooltip">
        <p className="term-tip__text">{text}</p>
        <p className="topic-tip__does">{places.join("; ")}</p>
      </div>
    );
  }
  const passage = pointTip ? corpus.passages[pointTip] : undefined;
  const id = passage?.topic_ids[0] ?? topicTip ?? tone ?? "";
  const topic = corpus.manifest.topics[id];
  if (!topic) return null;
  const page = passage && pageMark(corpus.editions.full.pageOf(passage.sentences[0]));
  // A dot stands in the row of its own topic.
  const name = page && at.closest(".dots") ? <p className="term-tip__label">{page}</p> : (
    <p className="term-tip__label topic" data-tone={id}>
      <span className="topic__dot" />
      {topic.label}{page && `, ${page}`}
    </p>
  );
  return (
    <div ref={card} className="term-tip topic-tip" role="tooltip" data-point={passage ? "" : undefined}>
      {passage ? (
        <>
          {pointBears && <p className="topic-tip__bears">{pointBears}</p>}
          <p className="topic-tip__point">{passage.title}</p>
          {name}
        </>
      ) : (
        <>
          {name}
          <p className="term-tip__text">{topic.says}</p>
          {topicDoes && <p className="topic-tip__does">{topicDoes}</p>}
        </>
      )}
    </div>
  );
}
