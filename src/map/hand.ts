// What the reader points at on the map. The first thing pointed at waits a moment, so that a pointer
// crossing the page on its way somewhere changes nothing; from there on each thing answers at once, and
// leaving puts the page back at once. After a press nothing is pointed at until the mouse moves (still.ts).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { Passage } from "../api";
import { useCorpus, type Corpus } from "../corpus";
import { useRoute } from "../router";
import { resting } from "./still";

export interface Hand {
  topic: string;
  /** One of its points; without it the topic itself. */
  point?: number;
}

const WAIT = 90;

/** `now` is for the keyboard and for a press, which mean what they are on. */
export type Point = (next: Hand | null, now?: boolean) => void;

export function useHand(): [Hand | null, Point] {
  const route = useRoute();
  const [hand, setHand] = useState<Hand | null>(null);
  const timer = useRef(0);
  const waiting = useRef<Hand | null>(null);
  const on = useRef(false);
  const set = useCallback((next: Hand | null) => {
    window.clearTimeout(timer.current);
    timer.current = 0;
    on.current = !!next;
    setHand((was) => (was?.topic === next?.topic && was?.point === next?.point ? was : next));
  }, []);
  const point = useCallback<Point>((next, now = false) => {
    if (next && !now && resting()) return;
    waiting.current = next;
    if (!next || now || on.current) set(next);
    // A pointer still moving from dot to dot doesn't start the wait again.
    else if (!timer.current) timer.current = window.setTimeout(() => set(waiting.current), WAIT);
  }, [set]);
  useLayoutEffect(() => set(null), [route, set]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [hand, point];
}

const linkedTo = (passages: Record<string, Passage>, ids: readonly number[]) =>
  new Set([...ids, ...ids.flatMap((id) => passages[id].links.map((link) => link.to))]);

/** The areas those points stand in. */
export const areasOf = ({ passages, topic }: Corpus, ids: ReadonlySet<number>): ReadonlySet<string> =>
  new Set([...ids].map((id) => topic(passages[id].topic_ids[0]).area));

/** The points that stay lit: what is pointed at, and every point the constitution or this site links to it. */
export function useLit(hand: Hand | null): ReadonlySet<number> | null {
  const { passages, topic } = useCorpus();
  return useMemo(() => {
    if (!hand) return null;
    return linkedTo(passages, hand.point === undefined ? topic(hand.topic).groups.flat() : [hand.point]);
  }, [hand, passages, topic]);
}

/** The map answers outward from what is pointed at: the farther a dot, the later it does, by a sixth of a
    second at most. From one thing to the next, and back, every dot answers at once. */
export function useRipple(box: RefObject<HTMLElement | null>, hand: Hand | null): void {
  const on = useRef(false);
  useLayoutEffect(() => {
    const begins = !!hand && !on.current;
    on.current = !!hand;
    const node = box.current;
    if (!node || !hand) return;
    const dots = [...node.querySelectorAll<SVGGElement>("[data-dot]")];
    const middle = (el: Element) => {
      const { left, right, top, bottom } = el.getBoundingClientRect();
      return [(left + right) / 2, (top + bottom) / 2];
    };
    const at = begins && (node.querySelector(hand.point === undefined ? `[data-topic="${hand.topic}"]` : `[data-dot="${hand.point}"]`));
    const [x, y] = at ? middle(at) : [0, 0];
    const waits = at ? dots.map((dot) => {
      const [dx, dy] = middle(dot);
      return Math.min(170, Math.hypot(dx - x, dy - y) * 0.17);
    }) : [];
    dots.forEach((dot, index) => (at ? dot.style.setProperty("--wait", `${Math.round(waits[index])}ms`) : dot.style.removeProperty("--wait")));
    return () => dots.forEach((dot) => dot.style.removeProperty("--wait"));
  }, [box, hand]);
}
