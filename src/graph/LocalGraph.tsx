// The passages around one passage. In a wide pane the drawing reads left to right: what bears on the
// passage, the passage, what it bears on. In a narrow one (a laptop's pane, a phone) the same three
// stand one under the other, so a title keeps a readable size instead of a third of a narrow column.
// Passages that pull against it, or that Anthropic compares with it, hang under it.
//
// A heading over the cards says how they are linked ("This is limited by", "Reasons for this"). One line
// joins each card to the passage in the middle: whole where the constitution makes the link, and dashed
// where this site does. Why two passages are linked is printed on the card where
// the pane is wide enough for it. In a narrow pane a card holds its title alone, and the reason is said
// under the drawing while the pointer or the keyboard is on the card.
//
// The browser lays out the cards and the lines are measured from them afterwards. Type keeps one size:
// a drawing taller than its frame scrolls.

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { Passage } from "../api";
import { resting } from "../map/still";
import { useEdges } from "../read/edges";
import { GRAPH, RELATION } from "../words";
import type { Group, Link } from "./neighbours";
import "./local-graph.css";

interface Props {
  /** The passage in the middle. */
  center: Passage;
  groups: readonly Group[];
  /** The passage of the words in hand, while another is in the middle: its card is the way back. */
  home?: number;
  onOpen(passage: number): void;
  /** The passage under the pointer or the keyboard, for the line under the drawing and the marks in the text. */
  onPoint?(passage: number | null): void;
}

interface Wire {
  id: number;
  d: string;
  /** The constitution doesn't make this link: this site does. */
  ours: boolean;
}

type Point = [number, number];

/** A line of straight runs with its corners rounded. */
export function rounded(points: readonly Point[], radius = 8): string {
  const kept = points.filter((p, i) => i === 0 || Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) > 0.5);
  let d = `M${kept[0][0].toFixed(1)} ${kept[0][1].toFixed(1)}`;
  for (let i = 1; i < kept.length; i++) {
    const [x, y] = kept[i];
    const next = kept[i + 1];
    if (!next) {
      d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
      break;
    }
    const [px, py] = kept[i - 1];
    const back = Math.hypot(x - px, y - py);
    const on = Math.hypot(next[0] - x, next[1] - y);
    const r = Math.min(radius, back / 2, on / 2);
    d += ` L${(x - ((x - px) / back) * r).toFixed(1)} ${(y - ((y - py) / back) * r).toFixed(1)}`;
    d += ` Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + ((next[0] - x) / on) * r).toFixed(1)} ${(y + ((next[1] - y) / on) * r).toFixed(1)}`;
  }
  return d;
}

export function LocalGraph({ center, groups, home, onOpen, onPoint }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const [wires, setWires] = useState<Wire[]>([]);
  const [hot, setHot] = useState<number | null>(null);

  const measure = useCallback(() => {
    const w = world.current;
    const middle = w?.querySelector<HTMLElement>(".lg__subject");
    if (!w || !middle) return;
    const origin = w.getBoundingClientRect();
    const box = (el: HTMLElement) => {
      const rect = el.getBoundingClientRect();
      return { left: rect.left - origin.left, right: rect.right - origin.left, top: rect.top - origin.top, bottom: rect.bottom - origin.top, y: (rect.top + rect.bottom) / 2 - origin.top };
    };
    const c = box(middle);
    const column = (side: string) => w.querySelector<HTMLElement>(`.lg__col--${side}`);
    const before = column("before");
    const after = column("after");
    const above = before && box(before).bottom <= c.top;
    const below = after && box(after).top >= c.bottom;
    const list: Wire[] = [];
    for (const card of w.querySelectorAll<HTMLElement>(".lg__card[data-side]")) {
      const at = box(card);
      const side = card.dataset.side!;
      const id = Number(card.dataset.claim);
      /** From the passage in the middle to the shared way, and along the card's own row to the card. All
          begin at one place, so the dashes of two lines on the same way fall on one another. */
      const wire = (x: number, turn: number, middle: Point[]) =>
        list.push({ id, d: rounded([...middle, [turn, at.y], [x, at.y]]), ours: card.dataset.basis === "ours" });
      if (side === "before") {
        // From the card's outer edge down its own gutter where the passage is under it; straight across otherwise.
        const x = above ? at.left : at.right;
        const gutter = above ? c.left - 18 : (box(before!).right + c.left) / 2;
        wire(x, gutter, [[c.left, c.y], [gutter, c.y]]);
      } else if (side === "after") {
        const x = below ? at.right : at.left;
        const gutter = below ? c.right + 18 : (c.right + box(after!).left) / 2;
        wire(x, gutter, [[c.right, c.y], [gutter, c.y]]);
      } else {
        const rail = c.left + 9;
        wire(at.left, rail, [[rail, c.bottom]]);
      }
    }
    setWires((was) => (JSON.stringify(was) === JSON.stringify(list) ? was : list));
  }, []);

  useLayoutEffect(() => {
    measure();
    const w = world.current;
    if (!w) return;
    const observer = new ResizeObserver(measure);
    observer.observe(w);
    for (const card of w.querySelectorAll(".lg__card")) observer.observe(card);
    return () => observer.disconnect();
  }, [measure, center, groups]);

  // A drawing taller than its frame opens on the passage in the middle. The card that was chosen is now
  // that passage: the keyboard stays on it.
  const refocus = useRef(false);
  useLayoutEffect(() => {
    const s = stage.current;
    const middle = world.current?.querySelector<HTMLElement>(".lg__subject");
    if (!s || !middle) return;
    if (s.scrollHeight > s.clientHeight + 1) {
      const at = middle.getBoundingClientRect().top - s.getBoundingClientRect().top + s.scrollTop;
      s.scrollTop = at - (s.clientHeight - middle.offsetHeight) / 2;
    }
    if (refocus.current) middle.focus({ preventScroll: true });
    refocus.current = false;
  }, [center, groups]);

  useEdges(stage, groups);

  const point = (id: number | null) => {
    setHot(id);
    onPoint?.(id);
  };
  // A card that leaves the drawing under the pointer sends no leave event.
  useLayoutEffect(() => {
    setHot(null);
    onPoint?.(null);
  }, [center, groups, onPoint]);

  const card = (group: Group, { node, edge }: Link) => {
    const back = home === node.id;
    return (
      <button key={node.id} type="button" className="claim lg__card" data-claim={node.id} data-side={group.side} data-tone={node.topic_ids[0]}
        data-lit={hot === node.id ? "" : undefined} data-basis={edge.stated ? "stated" : "ours"} data-home={back ? "" : undefined} title={back ? GRAPH.back : undefined}
        onPointerEnter={() => !resting() && point(node.id)} onPointerLeave={() => point(null)} onFocus={() => point(node.id)} onBlur={() => point(null)}
        onClick={() => {
          refocus.current = true;
          onOpen(node.id);
        }}>
        <span className="claim__title">{whole(node.title)}</span>
        <span className="lg__why">{edge.why}</span>
      </button>
    );
  };
  const column = (side: Group["side"]) =>
    groups.filter((group) => group.side === side).map((group) => (
      <div key={group.key} className="lg__group" data-group={group.kind}>
        <p className="lg__label">
          {side === "after" ? RELATION[group.kind].above : RELATION[group.kind].below}
        </p>
        {group.links.map((link) => card(group, link))}
      </div>
    ));
  const before = column("before");
  const after = column("after");
  const beside = column("beside");

  return (
    <div className="lg" ref={stage}>
      <div className="lg__world" ref={world} data-shape={before.length && after.length ? "full" : before.length ? "before" : after.length ? "after" : "lone"}>
        {before.length > 0 && <div className="lg__col lg__col--before">{before}</div>}
        <div className="lg__col lg__col--mid">
          <div tabIndex={-1} className="claim lg__card lg__subject" data-claim={center.id} data-tone={center.topic_ids[0]} data-selected="" aria-current="true">
            <span className="claim__title">{whole(center.title)}</span>
          </div>
          {beside}
        </div>
        {after.length > 0 && <div className="lg__col lg__col--after">{after}</div>}
        <svg className="lg__wires" aria-hidden="true">
          {[...wires].sort((a, b) => Number(a.id === hot) - Number(b.id === hot)).map(({ id, d, ours }) => (
            <path key={id} className="wire" data-ours={ours ? "" : undefined} data-lit={id === hot ? "" : undefined} d={d} />
          ))}
        </svg>
      </div>
    </div>
  );
}

/** A hyphenated word ("14-day") stays on one line, so a title never breaks after its hyphen. */
function whole(title: string) {
  const parts = title.split(/(\S+-\S+)/);
  return parts.length === 1 ? title : parts.map((part, i) => i % 2 ? <span key={i} className="lg__word">{part}</span> : part);
}
