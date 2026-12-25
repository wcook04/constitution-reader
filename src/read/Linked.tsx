// Under the notes on a passage, and under Anthropic's words beside the map: the points linked to it that no
// note has cited, by name. The Graph tab draws every link and gives the reason for each.

import type { Passage } from "../api";
import { useCorpus } from "../corpus";
import { GRAPH } from "../words";

export interface LinkedProps {
  passage: Passage;
  /** The passages that a note has cited already. */
  cited: ReadonlySet<string>;
  /** Where a linked point is read. */
  to(node: Passage): string;
  /** The map's rings answer together with this list: the point whose ring is pointed at, and one pointed at here. */
  at?: number;
  onPoint?(point: { topic: string; point: number } | null, now?: boolean): void;
}

export function Linked({ passage, cited, to, at, onPoint }: LinkedProps) {
  const { passages } = useCorpus();
  const others = passage.links.map((link) => passages[link.to]).filter(({ id }) => !cited.has(String(id)));
  return others.length > 0 && (
    <section className="linked-to">
      <h3 className="linked-to__title">{GRAPH.label}</h3>
      <ul className="linked" onPointerLeave={() => onPoint?.(null)} onBlur={() => onPoint?.(null)}>
        {others.map((node) => {
          const [topic] = node.topic_ids;
          return (
            <li key={node.id} data-tone={topic} data-at={at === node.id ? "" : undefined}>
              {/* A box of their own, or Safari doesn't even out the lines: the ring is drawn before them. */}
              <div>
                <a href={to(node)} onPointerEnter={() => onPoint?.({ topic, point: node.id })}
                  onFocus={(event) => event.target.matches(":focus-visible") && onPoint?.({ topic, point: node.id }, true)}>{node.title}</a>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
