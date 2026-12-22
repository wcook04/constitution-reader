// The passages linked to one passage, in the groups the Graph tab draws, and which of them stand
// there before the rest are asked for.

import type { LinkKind, Passage, PassageLink } from "../api";

export interface Link {
  /** The passage at the other end. */
  node: Passage;
  edge: PassageLink;
}

export interface Group {
  key: string;
  kind: LinkKind;
  /** It bears on the passage in the middle, the passage in the middle bears on it, or neither. */
  side: "before" | "after" | "beside";
  links: Link[];
}

/** How many linked passages stand with the one in the middle until the reader asks for the rest. */
export const FIRST = 3;

const ORDER: LinkKind[] = ["pulls against", "limits", "gives a reason for", "spells out", "is an example of", "comes back to", "is compared with"];
/** The kinds that run neither way: each passage stands to the other as the other does to it. */
const BESIDE: readonly LinkKind[] = ["pulls against", "is compared with"];
/** Another, and the one with the most links. It is one group, on the side of the drawing that has fewer. */
const EITHER: LinkKind = "comes back to";

/** Every passage linked to `subject`, once each, in groups: what bears on it, what it bears on, the rest. */
export function groupsAround(passages: Record<string, Passage>, subject: Passage): Group[] {
  const groups = new Map<string, Group>();
  const seen = new Set<number>([subject.id]);
  const on = (side: Group["side"]) => countLinks([...groups.values()].filter((group) => group.side === side));
  for (const kind of ORDER) {
    const fewer = on("before") < on("after") ? "before" : "after";
    for (const edge of subject.links) {
      if (edge.kind !== kind) continue;
      const node = passages[edge.to];
      if (!node || seen.has(edge.to)) continue;
      seen.add(edge.to);
      const side = BESIDE.includes(kind) ? "beside" : kind === EITHER ? fewer : edge.out ? "after" : "before";
      const key = `${side}:${kind}`;
      if (!groups.has(key)) groups.set(key, { key, kind, side, links: [] });
      groups.get(key)!.links.push({ node, edge });
    }
  }
  const list = [...groups.values()];
  // The links Anthropic makes itself come first in each group.
  for (const group of list) group.links.sort((a, b) => Number(b.edge.stated) - Number(a.edge.stated));
  return list;
}

/**
 * The few passages that stand first: one that pulls against it, one that bears on it, one it bears
 * on, then round again until there are `count`. They keep the groups and the order they have among
 * all of them. A passage in `home`, the way back to the words in hand, takes the first place.
 */
export function firstOf(groups: readonly Group[], count = FIRST, home: readonly number[] = []): Group[] {
  const queue = (side: Group["side"]) => {
    const links = groups.filter((group) => group.side === side).flatMap((group) => group.links);
    const rank = ({ node, edge }: Link) => (home.includes(node.id) ? 0 : edge.stated ? 1 : 2);
    return links.sort((a, b) => rank(a) - rank(b));
  };
  const queues = [queue("beside"), queue("before"), queue("after")];
  const back = (each: Link[]) => Number(!!each[0] && home.includes(each[0].node.id));
  queues.sort((a, b) => back(b) - back(a));
  const chosen = new Set<Link>();
  while (chosen.size < count && queues.some((each) => each.length))
    for (const each of queues) {
      const link = chosen.size < count ? each.shift() : undefined;
      if (link) chosen.add(link);
    }
  return groups.map((group) => ({ ...group, links: group.links.filter((link) => chosen.has(link)) })).filter((group) => group.links.length > 0);
}

export const countLinks = (groups: readonly Group[]) => groups.reduce((sum, group) => sum + group.links.length, 0);
