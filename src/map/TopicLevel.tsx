// One topic, opened: its points in words, one to a line, and beside them Anthropic's exact words for the
// chosen one. The first main point is chosen until the reader presses another. Where a topic has more
// points than the page has lines, only the chosen main point has the points under it in words; the
// others keep theirs as dots until they are pressed.
//
// In a narrow window the page scrolls, so every point is in words, and none is chosen until one is
// pressed: its words then come up over the foot of the page.
//
// A topic of a few points has room for more: some of Anthropic's own words under each.
//
// A dot with a ring is a point linked to the chosen one, wherever it stands: among these points, after
// the name of another topic of the area, or after the name of another area. Pointed at, a dot without
// its words beside it has a card with them, and with how a linked point bears on the chosen one
// (TopicTip.tsx). The sheet has the linked points in words (PointPane), and each answers when the other
// is pointed at.

import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import type { Area, PassageLink } from "../api";
import { useCorpus } from "../corpus";
import { acts, focusByKeys, moveFocus, tooSoon } from "../keys";
import { useNarrow, usePhone, useTall } from "../phone";
import { pagesMark } from "../read/where";
import { navigate, PANES, toArea, toTopic } from "../router";
import { useEscape } from "../rows/place";
import { useThumb } from "../thumb";
import { useLayer } from "../way/layers";
import { MAP } from "../words";
import { Dots, tail } from "./dots";
import { Others, PageLinks, Path, useUp } from "./Frame";
import { useHand } from "./hand";
import type { MapRoute } from "./MapPage";
import { PointPane } from "./PointPane";
import { useWheel } from "./wheel";

/** As many points as the page has lines for, and a tall window. */
const LINES = 13;
const TALL_LINES = 23;
/** The room for them where the area's other topics have their lines under them, and the height of a point
    there, in the map's own unit. */
const ROOM = 18.4;
const TALL_ROOM = 33;
const POINT = 2.06;
/** Beside the height of a point: the least gap between two main points, and a quotation of so many characters. */
const GAP = 0.25;
const quotation = (length: number) => (length ? 0.16 + 0.74 * Math.ceil(length / 76) : 0);
const NONE: PassageLink[] = [];
/** A line never starts with one of Anthropic's dashes. */
const held = (text: string) => text.replace(/\s?—/g, "\u2060$&");
const STEP: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, j: 1, ArrowUp: -1, ArrowLeft: -1, k: -1 };

export function TopicLevel({ area, id, route }: { area: Area; id: string; route: MapRoute }) {
  const corpus = useCorpus();
  const { label, says, from, groups } = corpus.topic(id);
  const order = useMemo(() => groups.flat(), [groups]);
  const narrow = useNarrow();
  const tall = useTall();
  const chosen = route.sentence ? Number(route.sentence.slice(1)) : narrow ? null : order[0];
  const passage = chosen === null ? null : corpus.passages[chosen];

  /** The points that the keys step through and the tabs opened are one entry of the browser's history, as in the text: Back leaves them together. */
  const inPlace = { replace: !!route.sentence };

  const small = usePhone();
  const up = useUp(toArea(area.id));
  const close = narrow && passage ? () => navigate({ view: "map", topic: id, pane: "notes" }) : undefined;
  // In the drawing Escape first folds the link that was opened there.
  useEscape(() => (route.claim ? navigate({ ...route, claim: undefined }, { replace: true }) : (close ?? up)()));
  useLayer(small && !!close, () => close?.());
  useWheel(() => undefined, up);
  const keys = useRef<(event: KeyboardEvent) => void>(() => undefined);
  keys.current = (event) => {
    if (event.defaultPrevented || event.shiftKey) return;
    const here = event.target instanceof Element && event.target.closest(".points");
    // On one of the points the arrows go from point to point, though it is a link.
    if (!acts(event) && !(here && focusByKeys() && event.key.startsWith("Arrow"))) return;
    const tab = PANES[Number(event.key) - 1];
    if (tab && passage) return navigate({ view: "map", topic: id, sentence: `s${chosen}`, pane: tab }, inPlace);
    const next = order[(chosen === null ? -1 : order.indexOf(chosen)) + (STEP[event.key] ?? 0)];
    if (!STEP[event.key] || next === undefined) return;
    event.preventDefault();
    if (tooSoon(event)) return;
    navigate({ view: "map", topic: id, sentence: `s${next}`, pane: route.pane }, inPlace);
    if (here) requestAnimationFrame(() => {
      const link = document.querySelector<HTMLElement>(`.points a[aria-current="true"]`);
      if (link) moveFocus(link);
    });
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => keys.current(event);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const [hand, pointAt] = useHand();
  const [near, nearTo] = useHand();
  const lit = hand?.point ?? near?.point;
  // A point pressed low on a narrow page would be under its own words, or under the graph, which is taller.
  useEffect(() => {
    if (narrow && chosen !== null) document.querySelector(".point[aria-current]")?.scrollIntoView({ block: "nearest" });
  }, [narrow, chosen, route.pane]);

  const list = useThumb<HTMLOListElement>(".point[aria-current]", `${chosen}`);

  const links = passage?.links ?? NONE;
  /** Each linked point, and the word that joins it to the chosen one: "because", "but". */
  const ringed = useMemo(() => new Map(links.map(({ to, word }) => [to, word])), [links]);
  /** The points linked to the chosen one that stand in a topic, or in any of an area's topics. */
  const rings = (topics: readonly string[]) => {
    const there = links.filter(({ to }) => topics.includes(corpus.passages[to].topic_ids[0]));
    return there.length > 0 && (
      <span className="rings" onPointerLeave={() => pointAt(null)} onBlur={() => pointAt(null)}>
        {there.map(({ to }) => {
          const { title, topic_ids: [topic] } = corpus.passages[to];
          const bears = ringed.get(to);
          return (
            <a key={to} className="ring" data-at={lit === to ? "" : undefined} data-point-tip={to} data-point-bears={bears} href={toTopic(topic, `s${to}`)} aria-label={`${bears}: ${title}`}
              onPointerEnter={() => pointAt({ topic, point: to })} onFocus={() => pointAt({ topic, point: to }, true)} />
          );
        })}
      </span>
    );
  };
  const after = (other: Area) => rings(other.topics);
  const siblings = area.topics.filter((other) => other !== id);

  const every = narrow || order.length <= (tall ? TALL_LINES : LINES);
  const inWords = (open: number) => (every ? order.length : groups.length - 1 + open);
  const points = inWords(Math.max(...groups.map((group) => group.length)));
  const shown = inWords((groups.find((group) => group.includes(chosen ?? order[0])) ?? groups[0]).length);
  const lines = order.reduce((sum, each) => sum + quotation(corpus.passages[each].quote?.length ?? 0), points);
  const longest = Math.max(...order.map((each) => corpus.passages[each].title.length));
  const roomy = (lines + (groups.length - 1) * GAP) * POINT <= (tall ? TALL_ROOM : ROOM);
  const point = (each: number, main = false) => (
    <a className="point" data-main={main ? "" : undefined} data-bead={main ? undefined : each} data-choice="" data-ringed={ringed.has(each) ? "" : undefined}
      data-at={lit === each ? "" : undefined} aria-current={each === chosen ? "true" : undefined} href={toTopic(id, `s${each}`)}>
      <span>{corpus.passages[each].title}</span>
      <span className="folio">{pagesMark(corpus, `s${each}`)}</span>
      {corpus.passages[each].quote && <q>{held(corpus.passages[each].quote)}</q>}
    </a>
  );
  return (
    <div className="map" data-level="topic" data-tall={tall ? "" : undefined}>
      <Path area={area}>{!passage ? MAP.press : links.length ? MAP.inTopic : MAP.alone}</Path>
      <Others open={area} row="top" after={after} />
      <section className="opened" data-area={area.id} data-turn={`area-${area.id}`}>
        <div className="points" data-roomy={roomy ? "" : undefined} style={{ "--tail": `calc(${tail(every ? [[0]] : groups, true)} * var(--u))`, "--lines": lines, "--shown": lines - points + shown, "--groups": groups.length, "--longest": longest } as CSSProperties}>
          <header className="opened__head">
            <h1 data-topic={id} data-turn={`topic-${id}`}>{label}</h1>
            <p className="opened__says">{says} <PageLinks from={from} /></p>
          </header>
          <ol ref={list} className="points__all" onPointerLeave={() => pointAt(null)}>
            {groups.map((group) => {
              const open = every || group.includes(chosen!);
              const [main, ...under] = group;
              return (
                <li key={main}>
                  <div className="points__row">
                    <Dots choice cards topic={id} groups={[open ? [main] : group]} at={open ? undefined : hand?.point} ringed={ringed}
                      onPoint={open ? undefined : (nearest, now) => pointAt({ topic: id, point: nearest }, now)} />
                    {point(main, true)}
                  </div>
                  {open && under.length > 0 && <ul>{under.map((each) => <li key={each} className="points__row">{point(each)}</li>)}</ul>}
                </li>
              );
            })}
          </ol>
          <nav className="siblings" aria-labelledby="siblings">
            <p id="siblings">{MAP.siblings(area.name)}</p>
            {siblings.map((other) => (
              <div key={other} className="sibling">
                <a className="sibling__name" data-topic={other} href={toTopic(other)}>{corpus.topic(other).label}</a>
                {rings([other])}
                {roomy && <p>{corpus.topic(other).says}</p>}
              </div>
            ))}
          </nav>
        </div>
        {passage && <PointPane passage={passage} view={route.pane} claim={route.claim ?? null} ask={route.ask ?? null} at={hand?.point} onPoint={nearTo} onClose={close}
          onView={(view, ask) => navigate({ view: "map", topic: id, sentence: `s${chosen}`, pane: view, ask }, inPlace)}
          onClaim={(claim) => navigate({ view: "map", topic: id, sentence: `s${chosen}`, pane: "graph", claim: claim ?? undefined }, { replace: true })} />}
      </section>
      <Others open={area} row="bottom" after={after} />
    </div>
  );
}
