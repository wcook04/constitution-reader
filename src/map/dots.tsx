// The points of a topic as a row of dots: the main point of each group bright, the points under it
// smaller beside it, and a gap before the next group. The same groups become sentences closer in
// (AreaLevel.tsx, TopicLevel.tsx).
//
// Everything on the map is measured in one unit, --u, that grows with the window (map.css). A row is
// drawn in that unit, so it needs no measuring and no redrawing.

import { memo, useMemo, type MouseEvent, type PointerEvent } from "react";
import { toTopic } from "../router";

const PITCH = 0.41;
/** Where linked points have a ring round them, the dots stand far enough apart for it. */
const APART = 0.62;
const GAP = 0.21;
const LINE = 0.56;
const MAIN = 0.168;
const SMALL = 0.124;
const POINTED = 0.2;
const RING = 0.245;
/** A longer row stands on two lines, broken between two groups. */
const WIDE = 7.6;
/** One group by itself, with more dots than this, stands on two lines too. */
const LONG = 5;

interface Spot {
  id: number;
  main: boolean;
  x: number;
  y: number;
}

type Groups = readonly (readonly number[])[];

export function layOut(groups: Groups, pitch = PITCH): { spots: Spot[]; w: number; h: number } {
  const widthOf = (line: Groups) => line.reduce((sum, group) => sum + group.length * pitch, 0) + Math.max(0, line.length - 1) * GAP;
  let lines = [groups];
  const [one] = groups;
  if (groups.length === 1 && one.length > LONG) {
    const half = Math.ceil(one.length / 2);
    lines = [[one.slice(0, half)], [one.slice(half)]];
  } else if (widthOf(groups) > WIDE) {
    let best = { most: Infinity, at: 1 };
    for (let at = 1; at < groups.length; at++) {
      const most = Math.max(widthOf(groups.slice(0, at)), widthOf(groups.slice(at)));
      if (most < best.most) best = { most, at };
    }
    lines = [groups.slice(0, best.at), groups.slice(best.at)];
  }
  const mains = new Set(groups.map(([main]) => main));
  const spots: Spot[] = [];
  lines.forEach((line, row) => {
    let x = 0;
    line.forEach((group, index) => {
      if (index) x += GAP;
      group.forEach((id) => {
        spots.push({ id, main: mains.has(id), x: x + pitch / 2, y: row * LINE + PITCH / 2 });
        x += pitch;
      });
    });
  });
  return { spots, w: Math.max(...lines.map(widthOf)), h: (lines.length - 1) * LINE + PITCH };
}

/** The width of the widest group, for a column of rows of one group each. */
export const tail = (groups: Groups, ringed = false): number => Math.max(...groups.map((group) => layOut([group], ringed ? APART : PITCH).w));

const size = (units: number) => `calc(${units.toFixed(3)} * var(--u))`;

interface Props {
  topic: string;
  groups: Groups;
  /** The point under the pointer, if it is one of these. */
  at?: number;
  /** While something is pointed at: the points that stay lit. */
  lit?: ReadonlySet<number> | null;
  /** The points linked to the one the reader chose, each with a ring round it, and how each bears on it. */
  ringed?: ReadonlyMap<number, string>;
  /** Only the main point is in words beside them: each other dot has a card with its own (TopicTip.tsx). */
  cards?: boolean;
  /** They stand on their own topic's page, where pressing one chooses a point (way/way.ts). */
  choice?: boolean;
  /** `now`: it is pressed, not only pointed at. */
  onPoint?(id: number, now: boolean): void;
}

/**
 * The dots, as one link to the nearest of them. They are a second way to what the words beside them
 * open, so the keyboard and a screen reader go by the words.
 */
export const Dots = memo(function Dots({ topic, groups, at, lit, ringed, cards, choice, onPoint }: Props) {
  const pitch = ringed ? APART : PITCH;
  const { spots, w, h } = useMemo(() => layOut(groups, pitch), [groups, pitch]);
  const nearest = (event: PointerEvent | MouseEvent) => {
    const box = event.currentTarget.querySelector("svg")!.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * w;
    const y = ((event.clientY - box.top) / box.height) * h;
    const far = (spot: Spot) => Math.hypot(spot.x - x, (spot.y - y) * 1.4);
    return spots.reduce((best, spot) => (far(spot) < far(best) ? spot : best)).id;
  };
  return (
    <a className="dots" data-choice={choice ? "" : undefined} href={toTopic(topic, `s${at ?? groups[0][0]}`)} tabIndex={-1} aria-hidden="true" draggable={false}
      onPointerDown={onPoint && ((event) => onPoint(nearest(event), true))} onPointerMove={onPoint && ((event) => onPoint(nearest(event), false))}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: size(w), height: size(h) }}>
        {spots.map(({ id, main, x, y }) => (
          <g key={id} data-dot={id} data-dim={lit && !lit.has(id) ? "" : undefined} data-lit={lit?.has(id) ? "" : undefined} data-at={id === at ? "" : undefined}>
            {ringed?.has(id) && <circle className="dots__ring" cx={x} cy={y} r={RING} />}
            <circle className={main ? "dots__main" : "dots__small"} cx={x} cy={y} r={id === at && !ringed?.has(id) ? POINTED : main ? MAIN : SMALL} />
            {cards && !main && <rect className="dots__spot" x={x - pitch / 2} y={y - LINE / 2} width={pitch} height={LINE} data-point-tip={id} data-point-bears={ringed?.get(id)} />}
          </g>
        ))}
      </svg>
    </a>
  );
});
