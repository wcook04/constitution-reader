// The whole constitution on one screen: eight areas in two rows, each in its own colour, with its name,
// one line on what the constitution says there, and its topics. Every point the constitution makes is a
// dot beside its topic. Between the rows a line joins each area to the one under it, with a sentence on
// where the two meet.
//
// Pointing at a topic, or at a dot, puts its own line in the place of the area's, and only what is
// linked to it stays lit. In a tall window each topic has its line under its name from the start.
// Nothing moves, and nothing is covered. Pressing goes closer: an area, a topic, a point, or the
// passage in which the constitution says how two areas meet.

import { useLayoutEffect, useState, type CSSProperties } from "react";
import type { Area } from "../api";
import { useCorpus } from "../corpus";
import { useTall, useTouch } from "../phone";
import { toArea, toTopic } from "../router";
import { MAP, thousands } from "../words";
import { Dots } from "./dots";
import { useFit } from "./fit";
import { gather } from "./flight";
import { useHand, useLit, useRipple, type Hand, type Point } from "./hand";
import { useWheel } from "./wheel";

/** An area's line, with the words that matter most in its colour. */
export function Says({ area }: { area: Area }) {
  const [before, after] = area.says.split(area.key);
  return <>{before}<em>{area.key}</em>{after}</>;
}

export function Whole() {
  const corpus = useCorpus();
  const [hand, point] = useHand();
  const lit = useLit(hand);
  const touch = useTouch();
  // In a tall window each topic has its line, as long as they all fit.
  const tall = useTall();
  const [room, setRoom] = useState(true);
  const lines = tall && room;
  const box = useFit({ tall, each: ".area__topics", holds: lines, over: () => setRoom(false), resized: () => setRoom(true) });
  useRipple(box, hand);
  useLayoutEffect(gather, []);
  useWheel((under) => {
    const area = under.closest<HTMLElement>(".area")?.dataset.area;
    return area && toArea(area);
  });
  const rows = (["top", "bottom"] as const).map((row) => corpus.areas.filter((area) => area.row === row));
  const words = thousands(Math.round(corpus.editions.full.words / 1000) * 1000);
  const points = corpus.manifest.counts.passages;
  const second = !hand ? <><span className="map__dots">{MAP.dots}</span> {touch ? MAP.closerTouch : MAP.closer}</>
    : hand.point === undefined ? MAP.linkedTopic(corpus.topic(hand.topic).label)
    : corpus.passages[hand.point].links.length ? MAP.linked : MAP.alone;
  const band = (areas: Area[]) => (
    <div className="band">
      {areas.map((area) => <Panel key={area.id} area={area} lines={lines} hand={hand && corpus.topic(hand.topic).area === area.id ? hand : null} lit={lit} point={point} />)}
    </div>
  );
  return (
    <div ref={box} className="map" data-level="whole" data-lines={lines ? "" : undefined}>
      <header className="map__top">
        <h1><span data-turn="title">{MAP.title}</span></h1>
        <p>{MAP.lede(words, points)} <span className="map__how">{second}</span></p>
      </header>
      {band(rows[0])}
      <div className="joins">
        {rows[0].map((area, index) => {
          const under = rows[1][index];
          const { says, at } = corpus.pair(area.id, under.id);
          return (
            <a key={area.id} className="join" href={toTopic(corpus.onMap(at)!.topic, at)} style={{ "--from": `var(--tone-${area.id})`, "--to": `var(--tone-${under.id})` } as CSSProperties}>
              <span>{says}</span>
            </a>
          );
        })}
      </div>
      {band(rows[1])}
    </div>
  );
}

function Panel({ area, lines, hand, lit, point }: { area: Area; lines: boolean; hand: Hand | null; lit: ReadonlySet<number> | null; point: Point }) {
  const corpus = useCorpus();
  const instead = hand && (hand.point !== undefined ? corpus.passages[hand.point].title : lines ? null : corpus.topic(hand.topic).says);
  return (
    <section className="area" data-area={area.id} data-turn={`area-${area.id}`}>
      <h2 className="area__name" data-area={area.id} data-turn={`name-${area.id}`}>
        <a href={toArea(area.id)}>{area.name}</a>
      </h2>
      <div className="area__says">
        <p data-off={instead ? "" : undefined}><Says area={area} /></p>
        {instead && <p key={instead} className="area__instead">{instead}</p>}
      </div>
      <ul className="area__topics" onPointerLeave={() => point(null)} onBlur={() => point(null)}>
        {area.topics.map((id) => {
          const { label, says, groups } = corpus.topic(id);
          const here = hand?.topic === id ? hand : null;
          return (
            <li key={id} data-on={here ? "" : undefined}>
              <a className="area__topic" data-topic={id} data-turn={`topic-${id}`} href={toTopic(id)}
                onPointerEnter={(event) => event.pointerType === "mouse" && point({ topic: id })} onFocus={(event) => event.target.matches(":focus-visible") && point({ topic: id }, true)}>
                <span>{label}</span>
              </a>
              <Dots topic={id} groups={groups} at={here?.point} lit={lit} onPoint={(nearest, now) => point({ topic: id, point: nearest }, now)} />
              {lines && <p className="area__line">{says}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
