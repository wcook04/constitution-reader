// One area, opened. It takes the middle of the screen, and each other area says in one sentence how it
// bears on it, beside a line that joins the two. Its topics stand side by side, each with its line and
// its points in words. Where a topic has more points than there is room for, only its main points are in
// words, each behind the row of dots it had on the whole map: the larger dot is the point itself, and the
// small ones are the points under it. Pointed at, a small dot has a card with its words (TopicTip.tsx).
// A tall window has all of them in words, as long as they fit.

import { useState, type CSSProperties } from "react";
import type { Area } from "../api";
import { useCorpus } from "../corpus";
import { TO_MAP, toTopic } from "../router";
import { useTall, useTouch } from "../phone";
import { useEscape } from "../rows/place";
import { MAP } from "../words";
import { Dots, tail } from "./dots";
import { useFit } from "./fit";
import { Others, PageLink, Path, useUp } from "./Frame";
import { areasOf, useHand, useLit, useRipple, type Hand, type Point } from "./hand";
import { useWheel } from "./wheel";
import { Says } from "./Whole";

/** A topic with this many points or fewer has them all in words. */
const FEW = 8;

export function AreaLevel({ area }: { area: Area }) {
  const corpus = useCorpus();
  const [hand, point] = useHand();
  const lit = useLit(hand);
  const linked = lit && areasOf(corpus, lit);
  const up = useUp(TO_MAP);
  useEscape(() => up());
  useWheel((under) => {
    const topic = under.closest(".column")?.querySelector<HTMLElement>("[data-topic]")?.dataset.topic;
    return topic && toTopic(topic);
  }, up);
  const tall = useTall();
  // The fullest topic goes back to its dots first.
  const counts = area.topics.map((id) => corpus.topic(id).groups.flat().length);
  const [most, setMost] = useState(Infinity);
  const inWords = tall ? Math.max(FEW, ...counts.filter((count) => count <= most)) : FEW;
  const box = useFit({ tall, holds: inWords, over: () => inWords > FEW && setMost(inWords - 1), resized: () => setMost(Infinity) });
  useRipple(box, hand);
  // A finger can't point at a dot without pressing it.
  const touch = useTouch();
  return (
    <div className="map" data-level="area">
      <Path>{touch || counts.every((count) => count <= inWords) ? MAP.inWords : MAP.inArea}</Path>
      <Others open={area} row="top" linked={linked} says />
      <section className="opened" data-area={area.id} data-turn={`area-${area.id}`}>
        <header className="opened__head">
          <h1 data-area={area.id} data-turn={`name-${area.id}`}>{area.name}</h1>
          <p className="opened__says"><Says area={area} /> <PageLink sentence={area.from[0]} /></p>
        </header>
        <div ref={box} className="opened__topics" onPointerLeave={() => point(null)} onBlur={() => point(null)}>
          {area.topics.map((id) => <TopicColumn key={id} id={id} inWords={inWords} hand={hand?.topic === id ? hand : null} lit={lit} point={point} />)}
        </div>
      </section>
      <Others open={area} row="bottom" linked={linked} says />
    </div>
  );
}

function TopicColumn({ id, inWords, hand, lit, point }: { id: string; inWords: number; hand: Hand | null; lit: ReadonlySet<number> | null; point: Point }) {
  const corpus = useCorpus();
  const { label, says, from, groups } = corpus.topic(id);
  const every = groups.flat().length <= inWords;
  const dim = (ids: readonly number[]) => (lit && !ids.some((each) => lit.has(each)) ? "" : undefined);
  const words = (each: number, under = false) => (
    <a className="mains__point" data-under={under ? "" : undefined} href={toTopic(id, `s${each}`)}
      onPointerEnter={(event) => event.pointerType === "mouse" && point({ topic: id, point: each })}
      onFocus={(event) => event.target.matches(":focus-visible") && point({ topic: id, point: each }, true)}>
      {corpus.passages[each].title}
    </a>
  );
  return (
    <section className="column" style={{ "--tail": `calc(${every ? tail([[0]]) : tail(groups)} * var(--u))` } as CSSProperties}>
      <h2 className="topic__name" data-topic={id} data-turn={`topic-${id}`}><a href={toTopic(id)}>{label}</a></h2>
      <p className="topic__says">{says} <PageLink sentence={from[0]} /></p>
      <ol className="mains">
        {groups.map((group) => {
          const [main, ...under] = group;
          return (
            <li key={main}>
              <div className="mains__row" data-dim={dim(every ? [main] : group)}>
                <Dots cards topic={id} groups={[every ? [main] : group]} at={every ? undefined : hand?.point} lit={every ? null : lit} onPoint={(nearest, now) => point({ topic: id, point: nearest }, now)} />
                {words(main)}
              </div>
              {every && under.length > 0 && <ul>{under.map((each) => <li key={each} className="mains__row" data-bead={each} data-dim={dim([each])}>{words(each, true)}</li>)}</ul>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
