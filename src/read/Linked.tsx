// Under the notes on a passage, and under Anthropic's words beside the map: the points linked to it. Each
// begins with the word that joins the two, so that it goes on from the passage's name as one sentence. The
// Graph tab draws the same links and gives the reasons, which are given here too where there is room.

import type { Passage } from "../api";
import { useCorpus } from "../corpus";
import { inSentence } from "../graph/links";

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
  return passage.links.length > 0 && (
    <ul className="linked" onPointerLeave={() => onPoint?.(null)} onBlur={() => onPoint?.(null)}>
      {passage.links.map((link) => {
        const node = passages[link.to];
        const [topic] = node.topic_ids;
        return (
          <li key={node.id} data-tone={topic} data-at={at === node.id ? "" : undefined}>
            {/* A box of their own, or Safari doesn't even out the lines: the ring is drawn before them. */}
            <div>
              <span className="goes-on">{link.word}</span>{" "}
              <a href={to(node)} onPointerEnter={() => onPoint?.({ topic, point: node.id })}
                onFocus={(event) => event.target.matches(":focus-visible") && onPoint?.({ topic, point: node.id }, true)}>{inSentence(node.title)}</a>
            </div>
            {reasons && <p>{link.why}</p>}
          </li>
        );
      })}
    </ul>
  );
}
