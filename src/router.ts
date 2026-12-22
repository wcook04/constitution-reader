// The address names the page and what is selected in it, so every state can be linked and Back works.
//   (no address, or #/)              the map: the eight areas and their topics
//   #/area/<area>                    one area opened
//   #/topic/<topic>                  one topic opened
//   #/topic/<topic>/s437             one of its points chosen (?v, ?c and ?q as in the full text)
//   #/read/short                     the short version, following the reading position
//   #/read/short/b30                 a line of it (?v=graph|january for a tab of the pane)
//   #/read/full/s437                 a passage of the full text; any sentence in it finds it
//                                    (?v=graph&c=<passage> opens a linked passage in the drawing)
//                                    (?q=<n> opens the nth question; with ?v=january, the nth change)
//   #/changes                        what changed since the January version, area by area
//   #/glossary?t=<word>              every word the site explains; t opens one

import { useSyncExternalStore } from "react";
import { phone } from "./phone";
import { overPage } from "./way/layers";
import { wayState } from "./way/way";
import type { EditionId } from "./api";

/** The pane's views of a passage, in the order of its tabs. "notes" is the context, the one every passage has. */
export type PaneView = "notes" | "graph" | "january";
export const PANES: readonly PaneView[] = ["notes", "graph", "january"];

export type Route =
  | { view: "map"; area?: string; topic?: string; sentence?: string; pane: PaneView; claim?: string; ask?: number }
  | { view: "changes" }
  | { view: "read"; edition: EditionId; sentence?: string; pane: PaneView; claim?: string; ask?: number }
  | { view: "glossary"; term?: string };

function ordinal(value: string | null) {
  return value && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : undefined;
}

export function parse(hash: string): Route {
  const [path, query = ""] = hash.replace(/^#\/?/, "").split("?");
  const parts = path.split("/").filter(Boolean).map((part) => {
    try { return decodeURIComponent(part); } catch { return ""; }
  });
  const params = new URLSearchParams(query);
  const notes = () => ({
    pane: PANES.find((pane) => pane === params.get("v")) ?? (params.get("c") ? "graph" : "notes"),
    claim: params.get("c") ?? undefined,
    ask: ordinal(params.get("q")),
  });
  if (parts[0] === "area") return { view: "map", area: parts[1], pane: "notes" };
  if (parts[0] === "topic") return { view: "map", topic: parts[1], sentence: parts[2], ...notes() };
  if (parts[0] === "changes") return { view: "changes" };
  if (parts[0] === "glossary") return { view: "glossary", term: params.get("t") ?? undefined };
  if (parts[0] === "read") return { view: "read", edition: parts[1] === "full" ? "full" : "short", sentence: parts[2], ...notes() };
  return { view: "map", pane: "notes" };
}

export function href(route: Route): string {
  const params = new URLSearchParams();
  let path = "";
  if (route.view === "read" || (route.view === "map" && route.topic)) {
    path = `${route.view === "read" ? `read/${route.edition}` : `topic/${encodeURIComponent(route.topic!)}`}${route.sentence ? `/${encodeURIComponent(route.sentence)}` : ""}`;
    // A linked passage belongs to the drawing, and one with no tab named opens the drawing.
    const claim = route.pane === "graph" ? route.claim : undefined;
    if (route.pane !== "notes" && !claim) params.set("v", route.pane);
    if (claim) params.set("c", claim);
    if (route.ask) params.set("q", String(route.ask));
  } else if (route.view === "map") {
    if (route.area) path = `area/${encodeURIComponent(route.area)}`;
  } else {
    path = route.view;
    if (route.view === "glossary" && route.term) params.set("t", route.term);
  }
  const query = params.toString();
  return `#/${path}${query ? `?${query}` : ""}`;
}

/** The page a route is on, without what is selected in it. Each area and each topic of the map is one. */
export function pageName(route: Route): string {
  if (route.view === "read") return `read:${route.edition}`;
  if (route.view === "map") return route.topic ? `topic:${route.topic}` : route.area ? `area:${route.area}` : "map";
  return route.view;
}
export const pageOf = (hash: string): string => pageName(parse(hash));

/** The map's own addresses, for its links. */
export const toArea = (area: string): string => href({ view: "map", area, pane: "notes" });
export const toTopic = (topic: string, sentence?: string): string => href({ view: "map", topic, sentence, pane: "notes" });
export const TO_MAP = "#/";
export const TO_CHANGES = href({ view: "changes" });

/** On a phone, what is chosen on a page changes the entry in hand, and what is open there has an entry of its own (way/layers.ts). */
export function navigate(route: Route, options: { replace?: boolean } = {}): void {
  const next = href(route);
  if (next === window.location.hash) return;
  const same = phone() && pageOf(next) === pageOf(window.location.hash);
  if (options.replace || same) window.history.replaceState(wayState(), "", next);
  else if (overPage()) window.history.replaceState(null, "", next);
  else window.history.pushState(null, "", next);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

// One place hears of a new address and tells the pages, so that a change between two levels of the map
// can be drawn as one movement (map/turn.ts): until that begins, every page goes on showing the last.
const here = () => (typeof window === "undefined" ? "" : window.location.hash);
let address = here();
let shown: Route = parse(address);
const listeners = new Set<() => void>();

/** Called once, after way/way.ts listens: that settles which address the page is to see. `turn` makes the change. */
export function installRoutes(turn: (from: Route, to: Route, change: () => void, drawn?: boolean) => void): void {
  const arrive = (event: Event) => {
    // Back tells of itself twice.
    if (here() === address) return;
    address = here();
    const to = parse(address);
    turn(shown, to, () => {
      shown = to;
      for (const listener of [...listeners]) listener();
    }, event instanceof PopStateEvent && event.hasUAVisualTransition);
  };
  window.addEventListener("hashchange", arrive);
  window.addEventListener("popstate", arrive);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useRoute = (): Route => useSyncExternalStore(subscribe, () => shown);
