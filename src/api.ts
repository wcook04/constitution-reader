// The text and its notes as the page reads them: `public/data/manifest.json`, and five files whose names
// hold a hash of their contents, so each is fetched once and kept.

export interface Descriptor {
  path: string;
  bytes: number;
}

/** The two texts on the site: the short version (lines cut from the document) and the whole of it. */
export type EditionId = "short" | "full";

/** A line of this site's on the constitution, and the sentences it was checked against. */
interface Line {
  says: string;
  from: string[];
}

export interface Topic extends Line {
  label: string;
  /** The area of the map it stands in, whose colour it has everywhere. */
  area: string;
  /** Its passages: in each group the main point, then those that belong under it. */
  groups: number[][];
  /** Short names for the points under one of its main points, where they are a list of things of one kind. */
  names?: Record<string, string>;
}

/** One of the eight parts of the map. */
export interface Area extends Line {
  id: string;
  row: "top" | "bottom";
  name: string;
  /** The words of its line that are printed in its colour. */
  key: string;
  color: { light: string; dark: string };
  /** The ground of its panel. */
  panel: { light: string; dark: string };
  topics: string[];
  changed: Changed;
}

/** What changed in an area since January. Its main change is two sentences: what the constitution says
    now, with the words that are printed in the area's colour, and what it said in January. Every change is
    listed as its passage and its number among that passage's, the main one first. */
export interface Changed {
  says: string;
  key: string;
  then: string;
  rows: [passage: number, nth: number][];
}

/** How two areas bear on one another, and the sentence of the constitution that says so. */
export interface Pair extends Line {
  areas: [string, string];
  at: string;
}

export interface Source {
  title: string;
  author: string;
  date: string;
  url: string;
  pdf: string;
  /** The January version, and Anthropic's own list of what changed. */
  january: string;
  changes: string;
}

export interface Manifest {
  source: Source;
  counts: { sentences: number; passages: number; links: number; changes: number; words_in_january: number };
  areas: Area[];
  topics: Record<string, Topic>;
  pairs: Pair[];
  text: Descriptor;
  passages: Descriptor;
  links: Descriptor;
  words: Descriptor;
  search: Descriptor;
}

export interface Segment {
  text: string;
  strong?: boolean;
  em?: boolean;
  href?: string;
}

export interface Block {
  id: string;
  kind: "paragraph" | "list_item";
  marker?: string;
  depth?: number;
  sentence_ids: string[];
  segments: Segment[];
}

export interface Heading {
  level: number;
  text: string;
}

export interface Section {
  id: string;
  title: string;
  part: string;
  part_title: string;
  /** The authors' own headings above this section. None in the short version, whose headings are this site's. */
  heads: Heading[];
  blocks: Block[];
}

/** One sentence as the file holds it. Offsets are Unicode code points in its block's text. */
interface SentenceRow {
  block: string;
  start: number;
  end: number;
  passage: number;
  page: number;
  topic_ids: string[];
  /** Short version: which characters of the source sentence are printed. */
  kept?: [number, number][];
  /** Full text: the line of the short version taken from this sentence. */
  short?: string;
}

interface TextFile {
  id: EditionId;
  words: number;
  sections: Section[];
  marks: Record<string, SentenceRow>;
}

/**
 * What a reader selects: one line of the short version, or one passage of the full text (a run of
 * sentences that say one thing, which is what the notes are written about). Its id is that of its
 * first sentence.
 */
export interface Marks {
  id: string;
  passage: string;
  sentences: string[];
  /** Where it is printed. A passage that runs through a list has a stretch in each item. */
  spans: { block: string; start: number; end: number }[];
  page: number;
  /** The last page it reaches, where that is another one. */
  to?: number;
  topic_ids: string[];
  kept?: [number, number][];
  /** Full text: the lines of the short version taken from it. */
  short: string[];
}

export interface Edition {
  id: EditionId;
  words: number;
  sections: Section[];
  blocks: Map<string, Block>;
  marks: Map<string, Marks>;
  /** Every line or passage in reading order. */
  order: string[];
  position: Map<string, number>;
  /** The line or passage a sentence belongs to: "s438" is in the passage "s437". */
  unit(sentence: string): string | undefined;
  /** The exact words of a line or a whole passage. */
  text(id: string): string;
  /** The exact words of one sentence, which may be only the first of its passage. */
  sentence(id: string): string;
  /** The page of Anthropic's PDF that one sentence begins on. */
  pageOf(sentence: string): number;
  sectionOf(id: string): Section | null;
}

/** Where a link quotes a passage, and inside that the few words that decide the link. Both are counted in
    Unicode code points of the passage's text, whose sentences are joined by one space. */
export type Quotation = [start: number, end: number, litStart: number, litEnd: number];

/** A link between two passages, once in the file. The one that stands first in the constitution is first here. */
export interface LinkRow {
  between: [number, number];
  /** The words that join their titles into a sentence, read from the one and from the other: "because", "so". */
  words: [string, string];
  /** The constitution's own words at one end refer to the other. Otherwise this site makes the link. */
  stated: boolean;
  /** Why the two are linked. It is true read from either end. */
  why: string;
  quotes: [Quotation, Quotation];
}

/** The same link as one of its two passages has it (graph/links.ts). */
export interface PassageLink {
  /** The passage at the other end. */
  to: number;
  word: string;
  stated: boolean;
  why: string;
  here: Quotation;
  there: Quotation;
}

/** A line of the notes. `word` joins it to the passage's name ("because", "but"), so that the name, the word and
    the line read as one sentence. */
export interface NoteLine {
  word: string;
  text: string;
  /** The sentences it comes from. */
  from: string[];
}

export interface Question {
  q: string;
  a: string;
  from: string[];
}

/** Sentences of one section of either version, with "…" where some between them are not quoted. */
export interface Quoted {
  text: string;
  /** The first and the last page the sentences are on. */
  pages: [number, number];
}

export interface Change {
  title: string;
  text: string;
  /** What Anthropic’s own list of changes says about this one, where that adds something. */
  listed?: string;
  more?: string;
  then: Quoted[];
  now: Quoted[];
}

/** The notes on one passage, as the file holds them. */
export interface Notes {
  id: number;
  title: string;
  section: string;
  sentences: string[];
  topic_ids: string[];
  /** What its name doesn't say, at most three. */
  lines: NoteLine[];
  /** At most two. */
  questions: Question[];
  /** Some of its own words, shown under it on the map where its topic has only a few points. */
  quote?: string;
  /** The sentence it runs on from, where it begins inside a list ("More generally, we will:"). */
  lead?: string;
  /** Its own words stop where a list begins: the passages that hold the list, shown on the map after them. */
  then?: number[];
  january?: Change[];
}

export interface Passage extends Notes {
  /** The strongest first. */
  links: PassageLink[];
}

export interface Word {
  label: string;
  definition: string;
  more?: string;
  forms: string[];
  /** The constitution's own sentence, or two, on the word. `lit` is where in it the word or its meaning stands. */
  use: { sentence: string; text: string; lit: [number, number][] };
}

export interface SearchRow {
  id: number;
  title: string;
  section: string;
  terms: string[];
  support: string[];
  sentences: { id: string; text: string }[];
}

const DATA = `${import.meta.env.BASE_URL}data/`;
const kept = new Map<string, Promise<unknown>>();

async function get(path: string, immutable: boolean): Promise<unknown> {
  const response = await fetch(DATA + path, immutable ? undefined : { cache: "no-cache" });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
}

export function object<T>(descriptor: Descriptor): Promise<T> {
  let hit = kept.get(descriptor.path);
  if (!hit) {
    hit = get(descriptor.path, true);
    kept.set(descriptor.path, hit);
    hit.catch(() => kept.delete(descriptor.path));
  }
  return hit as Promise<T>;
}

export function loadManifest(): Promise<Manifest> {
  return get("manifest.json", false) as Promise<Manifest>;
}

export function loadText(manifest: Manifest): Promise<Record<EditionId, TextFile>> {
  return object<Record<EditionId, TextFile>>(manifest.text);
}

export function buildEdition(file: TextFile): Edition {
  const blocks = new Map<string, Block>();
  const marks = new Map<string, Marks>();
  const order: string[] = [];
  const units = new Map<string, string>();
  const home = new Map<string, Section>();
  let last: Marks | undefined;
  for (const section of file.sections)
    for (const block of section.blocks) {
      blocks.set(block.id, block);
      for (const sid of block.sentence_ids) {
        const row = file.marks[sid];
        const passage = String(row.passage);
        // In the short version every line stands alone; in the full text a passage goes on.
        if (file.id === "short" || last?.passage !== passage) {
          last = { id: sid, passage, sentences: [], spans: [], page: row.page, topic_ids: row.topic_ids, kept: row.kept, short: [] };
          marks.set(sid, last);
          order.push(sid);
          home.set(sid, section);
        }
        last.sentences.push(sid);
        if (row.page !== last.page) last.to = row.page;
        if (row.short) last.short.push(row.short);
        units.set(sid, last.id);
        const span = last.spans.at(-1);
        if (span?.block === block.id) span.end = row.end;
        else last.spans.push({ block: block.id, start: row.start, end: row.end });
      }
    }
  const plain = new Map<string, string[]>();
  const chars = (blockId: string) => {
    let text = plain.get(blockId);
    if (!text) plain.set(blockId, (text = [...blocks.get(blockId)!.segments.map((segment) => segment.text).join("")]));
    return text;
  };
  const cut = ({ block, start, end }: { block: string; start: number; end: number }) => chars(block).slice(start, end).join("");
  return {
    id: file.id,
    words: file.words,
    sections: file.sections,
    blocks,
    marks,
    order,
    position: new Map(order.map((sid, index) => [sid, index])),
    unit: (sentence) => units.get(sentence),
    text: (id) => marks.get(id)?.spans.map(cut).join(" ") ?? "",
    sentence: (id) => (file.marks[id] ? cut(file.marks[id]) : ""),
    pageOf: (id) => file.marks[id].page,
    sectionOf: (id) => home.get(units.get(id) ?? "") ?? null,
  };
}

export const editionOf = (sentence: string): EditionId => (sentence.startsWith("b") ? "short" : "full");
