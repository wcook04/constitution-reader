// Every word the interface prints that is not Anthropic's and not in the data (the map's lines, the notes
// and the glossary are in public/data). One place, so a control has one name everywhere.

import type { EditionId, LinkKind } from "./api";
import type { PaneView } from "./router";

export const SITE_NAME = "Constitution Reader";
/** The title of the whole map, which is the first page. index.html has it too, for programs that read only that file. */
export const SITE_TITLE = "Constitution Reader: a map of Claude’s Constitution";
export const SKIP = "Skip to the text";
export const SKIP_NOTES = "Skip to the notes";
export const HOW_TO = "How to use this site";

/** The two texts, as the switch names them. */
export const EDITION: Record<EditionId, string> = { short: "Short version", full: "Full text" };

export const PAGE_NAME: Record<"map" | "changes" | "glossary" | EditionId, string> = {
  map: "Map",
  changes: "What changed",
  glossary: "Glossary",
  short: "Short version",
  full: "Full text",
};

/** A page's name where it follows "Back to". */
export const PLACE: Record<"map" | "changes" | "glossary" | EditionId, string> = {
  map: "the map",
  changes: "what changed",
  glossary: "the glossary",
  short: "the short version",
  full: "the full text",
};

export const LOST = {
  sentence: "That link’s sentence wasn’t found.",
  claim: "That link’s passage wasn’t found.",
  term: "That link’s word wasn’t found.",
  area: "That link’s part of the map wasn’t found.",
  topic: "That link’s part of the map wasn’t found.",
} as const;

export const MAP = {
  title: "Claude’s constitution",
  /** Beside the title. `words` is rounded: "16,000". */
  lede: (words: string, points: number) => `In December 2026 Anthropic published ${words} words on how it wants its AI, Claude, to think and act. This independent map sums them up in ${points} points.`,
  /** The second line there, with a pointer and with a finger, and what stands in its place while a dot, or a topic, is pointed at. */
  dots: "Each dot is a point, and the larger dots are the main ones.",
  closer: "Press a\u00a0part, or scroll over it, to go closer, down to Anthropic’s own words.",
  closerTouch: "Tap a\u00a0part to go closer, down to Anthropic’s own words.",
  linked: "The dots that stand out are the points linked to this one.",
  alone: "No other point is linked to this one.",
  linkedTopic: (topic: string) => `The dots that stand out are the points on ${topic}, and the points linked to them.`,
  /** On an area's page, beside the way back: with dots to read there, and where every point is in words. */
  inArea: "Point at a small dot to read it. Press any point to see Anthropic’s words.",
  inWords: "Press any point to see Anthropic’s words.",
  /** On a topic's page, there. */
  inTopic: "The dots with a ring are the points linked to the one shown.",
  path: "Back to a level above",
  others: { top: "The other areas, first row", bottom: "The other areas, second row" },
  siblings: (area: string) => `Also in ${area}`,
  /** The first tab beside a topic's points, and the name of what it stands in. */
  tab: "Anthropic’s words",
  words: (point: string) => `Anthropic’s words: ${point}`,
  /** In a narrow window, before a point is pressed; and the button that puts its words away. */
  press: "Press a point to see Anthropic’s words.",
  close: "Close Anthropic’s words",
};

/** The page of what changed since January. */
export const CHANGES = {
  title: "What changed since January",
  says: "Changes from the January version, area by area",
  lede: (changes: number) => `These are ${changes} changes since the version of January 2026.`,
  closer: "Press one to read both versions’ words.",
  closerTouch: "Tap one to read both versions’ words.",
  /** Anthropic's own caution, from its list of changes. */
  caution: "Where Anthropic removed text, it says this “doesn’t necessarily reflect a change in our views or in how we want Claude to behave.”",
  list: "Anthropic’s list of changes",
  /** Under both versions' words, in the notes on a passage that changed. */
  every: (changes: number) => `See all ${changes} changes since January`,
};

export const READING = {
  original: "Read the original",
  /** Under the title of the short version. */
  short: (words: string, of: string) =>
    `${words} of the constitution’s ${of} words, all Anthropic’s own.`,
  /** Under the title of the full text. */
  full: (words: string) => `The whole constitution, ${words} words, with Anthropic’s own headings.`,
  /** After either, except on a phone. */
  credit: { short: "The headings and notes were written for this site with AI assistance.", full: "The notes were written for this site with AI assistance." } as Record<EditionId, string>,
  mobileStart: "Select a sentence to read more about it.",
  phoneStart: "Tap a sentence to read more about it.",
  singleKeys: "Use the letter, number, / and ? keys",
  contents: "Contents",
  whereTip: "Show the contents and the topics",
  topics: "Topics",
  allTopics: "Show every topic",
  /** On a topic's card there, after its line. */
  topicDoes: (n: number, edition: EditionId) => {
    const what = edition === "full" ? "passage" : "line";
    return n === 1 ? `Select it to read the one ${what} on it here.` : `Select it to go through the ${n} ${what}s on it here, one at a time.`;
  },
  keepOpen: "Keep contents open",
  keepShut: "Keep contents closed",
  mode: "What the notes follow",
  auto: "Follow scrolling",
  manual: "Stay here",
  autoTip: "The notes change to the sentence you are reading as you scroll",
  manualTip: "The notes stay on the sentence you selected. Esc lets them follow your scrolling again",
  returnTo: "Go back to the highlighted words",
  /** The mark beside the words in hand, where the other text has them too. */
  crossTo: { short: "Short version", full: "Full text" } as Record<EditionId, string>,
  toMap: "See this passage on the map",
  crossTip: {
    short: "Read these words in the short version",
    full: "Read this passage in the full text",
  } as Record<EditionId, string>,
  close: "Close the notes",
  open: "Show the notes",
  notesFor: (place: string, tab: string) => `Notes for ${place}, ${tab}`,
};

/** The pane's tabs. */
export const TAB: Record<PaneView, string> = { notes: "Context", graph: "Graph", january: "January version" };

export const PANE = {
  /** Before anything is lit. */
  empty: "Scroll the text or select a sentence. Notes on it appear here.",
  /** Under the whole passage a line of the short version was cut from. */
  whole: "Read on in the full text",
  earlier: "Read the January version",
  then: "January",
  now: "December",
  before: "The January version has nothing on this.",
  after: "The December version has nothing on this.",
};

/**
 * How one passage bears on another. `above` is printed over the passages the one in hand bears on,
 * and `below` over the passages that bear on it. "This" is always the one in hand.
 */
export const RELATION: Record<LinkKind, { above: string; below: string }> = {
  "comes back to": { above: "On the same subject", below: "On the same subject" },
  "spells out": { above: "This gives details of", below: "More detail on this" },
  "is an example of": { above: "This is an example of", below: "Examples of this" },
  "gives a reason for": { above: "This is a reason for", below: "Reasons for this" },
  limits: { above: "This limits", below: "This is limited by" },
  "pulls against": { above: "In tension with this", below: "In tension with this" },
  "is compared with": { above: "Compared with this", below: "Compared with this" },
};

export const GRAPH = {
  label: "Linked passages",
  /** Under the drawing, beside a sample of each kind of line. */
  stated: "Linked in the constitution",
  ours: "Linked by this site",
  /** Under the drawing, where the reason for a link stands while its passage is pointed at. */
  hint: "Point at a passage to see why it is linked.",
  /** Under the drawing, for a linked passage: "Read it in the full text: Safe dissent, page 31". */
  read: (place: string) => `Read it in the full text: ${place}`,
  more: (n: number) => (n === 1 ? "Show one more passage" : `Show ${n} more passages`),
  less: "Show fewer",
  back: "Back to this passage’s links",
};

export const SEARCH = {
  name: "Search",
  prompt: "Search the constitution",
  help: "Type words from the text, or a question such as “can Claude lie to me?”",
  empty: "No passage has those words.",
  related: "Related passages",
  onlyRelated: "No passage has those words. These are related.",
  loading: "Loading the search",
  close: "Close",
  matches: "Search results",
};

export const ABOUT_PHONE = {
  title: "On a phone",
  does: [
    "On the map, tap an area, then a topic, then a point to read Anthropic’s words.",
    "In the text, tap a sentence to open its notes.",
    "Tap a word with a dotted underline to read what it means.",
    "Tap “Contents” at the top of the text to go to another section.",
    "Pull the page down to bring back the menu.",
    "Back closes what you opened last.",
  ],
};

/** 16323 → "16,323" */
export const thousands = (n: number): string => n.toLocaleString("en-US");

/** The switch in the top bar. */
export const VIEWS = {
  label: "The map, the text, or what changed",
  map: "The whole constitution on one page",
  changes: "What changed since the January version, area by area",
  short: "The constitution cut to a fifth of its length, in Anthropic’s own sentences",
  full: "The whole constitution, as Anthropic published it",
};

export const ABOUT = {
  title: "About this site",
  close: "Close",
  says: "Who wrote what, and how to get around",
  keys: "Getting around",
  glossary: "The words this site explains, with the constitution’s own use of each",
};

/** The picture shown with a link to the site (preview/link-preview.tsx). */
export const PREVIEW = {
  lede: (words: string) => `A map of the ${words} words Anthropic published on how it wants its AI, Claude, to think and act.`,
};

/** The tour: a title and a caption of a few words for each step. */
export const TOUR = {
  area: { title: "Press any area", body: "Or scroll down over it." },
  topic: { title: "Press a topic", body: "Scroll up to go back." },
  point: { title: "Press a point", body: "Anthropic’s words appear beside it." },
  links: { title: "Open the graph", body: "It shows each linked point." },
  text: { title: "Read the full text", body: "The switch keeps your place." },
  sentence: { title: "Press any sentence", body: "Its notes open.", line: "opens its notes" },
  /** The same steps for a finger. */
  touch: {
    area: { title: "Tap any area", body: "It opens into its topics." },
    topic: { title: "Tap a topic", body: "It opens into its points." },
    point: { title: "Tap a point", body: "Anthropic’s words appear." },
    links: { title: "Open the graph", body: "It shows each linked point." },
    text: { title: "Read the full text", body: "The switch keeps your place." },
    sentence: { title: "Tap any sentence", body: "Its notes open." },
  },
  next: "Next",
  back: "Back",
  done: "Done",
  close: "Close the tour",
  count: (step: number, of: number) => `Step ${step} of ${of}`,
};

export const GLOSSARY = {
  lede: "The words this site explains. Select one to read what the constitution says with it.",
  find: "Search the glossary",
  hint: "A word",
  empty: "No word matches.",
};
