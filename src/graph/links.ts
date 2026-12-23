// The links between passages. The file has each pair once (public/data, `links`), and here each of the two
// passages gets the link as it reads from there: the word that joins the two titles, the reason, and where
// Anthropic's words that show it stand at either end. The strongest links come first in the file, so each
// passage has its own in that order.

import type { LinkRow, Notes, Passage, PassageLink } from "../api";

export function withLinks(notes: Record<string, Notes>, rows: readonly LinkRow[]): Record<string, Passage> {
  const links = new Map<number, PassageLink[]>();
  const add = (at: number, link: PassageLink) => links.set(at, [...(links.get(at) ?? []), link]);
  for (const { between: [one, other], words, quotes, stated, why } of rows) {
    add(one, { to: other, word: words[0], here: quotes[0], there: quotes[1], stated, why });
    add(other, { to: one, word: words[1], here: quotes[1], there: quotes[0], stated, why });
  }
  return Object.fromEntries(Object.entries(notes).map(([id, passage]) => [id, { ...passage, links: links.get(passage.id) ?? [] }]));
}

/** A passage's name after a joining word ("but operators cannot …"), where only a name keeps its capital. */
export const inSentence = (title: string): string =>
  /^(Claude|Anthropic|AIs?)\b/.test(title) ? title : title[0].toLowerCase() + title.slice(1);

/** The one of a passage's links that is open: the one asked for, or else the strongest. */
export const openLink = ({ links }: Passage, asked: string | number | null | undefined): PassageLink | undefined =>
  links.find((link) => String(link.to) === String(asked)) ?? links[0];
