// Under the notes on a passage, and under Anthropic's words beside the map: the points linked to it, each
// with how the two bear on each other. The Graph tab draws the same links and gives the reasons, which are
// given here too where there is room.

import { useMemo } from "react";
import type { Passage } from "../api";
import { useCorpus } from "../corpus";
import { groupsAround } from "../graph/neighbours";
import { RELATION } from "../words";

export interface LinkedProps {
  passage: Passage;
  /** Where a linked point is read. */
  to(node: Passage): string;
  /** The map's rings answer together with this list: the point whose ring is pointed at, and one pointed at here. */
  at?: number;
  onPoint?(point: { topic: string; point: number } | null, now?: boolean): void;
  /** Say under each why it is linked: where there is room. */
  reasons?: boolean;
}

export function Linked({ passage, to, at, onPoint, reasons }: LinkedProps) {
  const { passages } = useCorpus();
  const groups = useMemo(() => groupsAround(passages, passage), [passages, passage]);
  return groups.length > 0 && (
    <dl className="linked" onPointerLeave={() => onPoint?.(null)} onBlur={() => onPoint?.(null)}>
      {groups.map(({ key, kind, side, links }) => (
        <div key={key}>
          <dt>{RELATION[kind][side === "after" ? "above" : "below"]}</dt>
          {links.map(({ node, edge }) => {
            const [topic] = node.topic_ids;
            return (
              <dd key={node.id} data-tone={topic} data-at={at === node.id ? "" : undefined}>
                <a href={to(node)} onPointerEnter={() => onPoint?.({ topic, point: node.id })}
                  onFocus={(event) => event.target.matches(":focus-visible") && onPoint?.({ topic, point: node.id }, true)}>{node.title}</a>
                {reasons && <p>{edge.why}</p>}
              </dd>
            );
          })}
        </div>
      ))}
    </dl>
  );
}
