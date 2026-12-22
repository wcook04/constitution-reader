// Every step of the guided tour, in order. A step finds what it describes through its `target`
// selectors, tried in order. Its words are in words.ts (TOUR), a title and a caption of a few words:
// what a control does is shown on the page by the step's `demo`, never described at length.

import { href, type PaneView, type Route } from "../router";
import { TOUR } from "../words";

export type Side = "below" | "above" | "left" | "right";

/**
 * One act in a step's demo, and how long the result is held before the next (milliseconds, default
 * 1000). The drawn pointer presses a control, or only rests on a thing where resting is what shows
 * something (a link on the map); it stays there until the next act or the end of the step.
 */
export interface Act {
  press?: string[];
  point?: string[];
  /** A pause before the act, for a step that opens on something to look at first. */
  wait?: number;
  hold?: number;
}

export interface TourStep {
  id: string;
  title: string;
  body: string;
  /** The address the step is shown at, given the address in hand. */
  at(route: Route): string;
  /** The step needs that address as written (a passage selected on the map, or none), not only its page. */
  exact?: boolean;
  /** The step rests the pointer on a thing or holds the Control key: passed over on a touch screen, which has neither. */
  hover?: boolean;
  /** Selectors tried in order; the first match on screen wins, else the first match. */
  target: string[];
  /** The step's thing can change while the step shows (a demo selects another): keep to the newest. */
  follow?: boolean;
  /** Where the card goes, in order of preference: the first side with room. None: inside its thing, at the foot. */
  sides: Side[];
  /** The step's thing moves about while the step shows: the card keeps its first place while nothing lit comes under it. */
  steady?: boolean;
  /** What a card inside the step's thing must not cover (a map's cards): it takes the corner clear of them. */
  clearOf?: string[];
  /** Further things lit with the step's own, each found like `target`: what the step's thing changes. */
  also?: string[][];
  /** Draw a line from the first `also` thing to the step's thing, to show that one opens in the other. */
  link?: boolean;
  /** Words printed in a bordered label on that line, where the line is long enough to hold them. */
  linkWords?: string;
  /** What the tour does on the page while the step shows: each act presses the first thing its selectors find. */
  demo?: Act[];
  /** The demo runs this many times (default once). An even number of presses of a switch ends where it began. */
  times?: number;
  /** Pressed when the step is left, to put back what its demo opened (a menu). */
  leave?: string[];
}

/** The topic the tour opens: seven rules a reader has often heard of, in Anthropic's own words. */
const AREA = "harm";
const TOPIC = "hard-constraints";

/** A topic with its points: the one in hand, or the tour's own. */
const onTopic = (route: Route, pane: PaneView = "notes"): string => (route.view === "map" && route.topic ? href({ ...route, pane, claim: undefined, ask: undefined }) : href({ view: "map", topic: TOPIC, pane }));
/** The text being read, at the words in hand, with its notes open; from anywhere else, the full text. */
const reading = (route: Route): string => (route.view === "read" ? href({ view: "read", edition: route.edition, sentence: route.sentence, pane: "notes" }) : href({ view: "read", edition: "full", pane: "notes" }));

const SENTENCE = [".essay .s[data-pin]", ".essay .s[data-follow]", ".essay .s[data-s]"];
const CHOSEN = [".point[aria-current]", ".point"];

export const STEPS: TourStep[] = [
  {
    id: "area",
    ...TOUR.area,
    at: () => href({ view: "map", pane: "notes" }),
    exact: true,
    target: [".opened", `.area[data-area="${AREA}"]`],
    sides: ["below", "above"],
    clearOf: [".column"],
    demo: [{ press: [`.area[data-area="${AREA}"] .area__name a`], wait: 1100, hold: 1700 }],
  },
  {
    id: "topic",
    ...TOUR.topic,
    at: () => href({ view: "map", area: AREA, pane: "notes" }),
    exact: true,
    target: [".points", `.column:has([data-topic="${TOPIC}"])`],
    sides: ["below", "right", "left", "above"],
    clearOf: [".points__all"],
    demo: [{ press: [`.column [data-topic="${TOPIC}"] a`], wait: 900, hold: 1700 }],
  },
  {
    id: "point",
    ...TOUR.point,
    at: onTopic,
    target: CHOSEN,
    follow: true,
    sides: ["below", "above"],
    also: [[".pane--map"]],
    demo: [{ press: [".points__all > li:nth-child(3) .point[data-main]:not([aria-current])"], wait: 500, hold: 2100 }],
  },
  {
    id: "links",
    ...TOUR.links,
    at: onTopic,
    target: [".pane--map"],
    sides: ["left", "above", "below"],
    also: [[".point[aria-current]"]],
    demo: [{ press: ["#notes-graph"], wait: 300, hold: 2600 }],
  },
  {
    id: "text",
    ...TOUR.text,
    at: onTopic,
    target: [".essay-switch"],
    sides: ["below"],
    also: [[".point[aria-current]", ...SENTENCE.slice(0, 2)]],
    demo: [{ press: ['.essay-switch__option[href*="/read/full"]'], wait: 700, hold: 2100 }],
  },
  {
    id: "sentence",
    ...TOUR.sentence,
    at: reading,
    target: SENTENCE,
    follow: true,
    sides: ["below", "above", "left"],
    also: [[".pane"]],
    link: true,
    linkWords: TOUR.sentence.line,
    demo: [{ press: [".essay .s[data-s]:not([data-pin]):not([data-follow])"], hold: 1500 }],
  },
];

const fingers = TOUR.touch as Partial<Record<string, { title: string; body: string }>>;

/** The steps for a touch screen: the same ones in a finger's words, without those that need a pointer or a key. */
export const TOUCH_STEPS: TourStep[] = STEPS.filter((step) => !step.hover).map((step) => ({ ...step, ...fingers[step.id] }));

/** On a phone, without the graph. A point's words and a sentence's notes come up from the foot there, so
    no line is drawn between things and the card stands clear of both. */
export const PHONE_STEPS: TourStep[] = TOUCH_STEPS.filter((step) => step.id !== "links").map((step) => ({ ...step, link: undefined, linkWords: undefined, clearOf: undefined }));
