// Whether the thing an address names is really there. A link can be old or mistyped: the page then
// shows what it can and says, in one line at its top, what it did not find.

import type { Route } from "./router";
import type { LOST } from "./words";

export type Kind = keyof typeof LOST;
/** How to look each kind of thing up. A kind whose data has not loaded yet is left out, and nothing is said of it. */
export type Has = Partial<Record<Kind, (id: string) => boolean>>;

/** What an address names, the most particular thing first. */
export function named(route: Route): [Kind, string][] {
  const all: [Kind, string | undefined][] =
    route.view === "read" ? [["sentence", route.sentence], ["claim", route.claim]]
    : route.view === "glossary" ? [["term", route.term]]
    : route.view === "changes" ? []
    : [["area", route.area], ["topic", route.topic], ["sentence", route.sentence], ["claim", route.claim]];
  return all.filter((each): each is [Kind, string] => !!each[1]);
}

/** The first thing the address names that is not there. */
export function lostIn(route: Route, has: Has): Kind | null {
  for (const [kind, id] of named(route)) {
    const find = has[kind];
    if (find && !find(id)) return kind;
  }
  return null;
}
