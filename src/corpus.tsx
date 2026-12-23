// The loaded text: the short version and the full text, the notes on every passage and the links between
// passages. They are small (about 140 KB sent), so all of it arrives with the first screen. The word list
// and the search file are fetched when a view first asks for them.

import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import {
  buildEdition,
  editionOf,
  loadManifest,
  loadText,
  object,
  type Area,
  type Descriptor,
  type Edition,
  type EditionId,
  type LinkRow,
  type Manifest,
  type Notes,
  type Pair,
  type Passage,
  type SearchRow,
  type Source,
  type Topic,
} from "./api";
import { withLinks } from "./graph/links";
import { nameLevels } from "./map/names";
import { EDITION } from "./words";

export interface Corpus {
  manifest: Manifest;
  source: Source;
  editions: Record<EditionId, Edition>;
  passages: Record<string, Passage>;
  other(edition: EditionId): EditionId;
  /** A text's name on the switch: "Short version", "Full text". */
  short(edition: EditionId): string;
  /** The map's eight areas in reading order, its topics, and the line on how two areas bear on one another. */
  areas: Area[];
  area(id: string): Area;
  topic(id: string): Topic;
  pair(one: string, other: string): Pair;
  /** Where a sentence of either text stands on the map: the passage it is in, by its first sentence, and that passage's topic. */
  onMap(sentence: string): { point: string; topic: string } | null;
  /** The same words in the other text: the passage a line was cut from, or the first line cut from a passage. */
  match(id: string): string | null;
  /** The same words in the other text, or the nearest to them there. */
  near(id: string): string | null;
}

const Context = createContext<Corpus | null>(null);

export function useCorpus(): Corpus {
  const corpus = useContext(Context);
  if (!corpus) throw new Error("The text is not loaded");
  return corpus;
}

/** A line of the map never breaks inside a hyphenated word. */
const unbroken = <T extends { says: string }>(each: T): T => ({ ...each, says: each.says.replace(/(\w-)(?=\w)/g, "$1\u2060") });

function build(manifest: Manifest, editions: Record<EditionId, Edition>, passages: Record<string, Passage>): Corpus {
  const { short, full } = editions;
  const { areas } = manifest;
  const topics = Object.fromEntries(Object.entries(manifest.topics).map(([id, each]) => [id, unbroken(each)]));
  const pairs = manifest.pairs.map(unbroken);
  const byId = new Map(areas.map((area) => [area.id, area]));
  const between = new Map(pairs.flatMap((pair) => [[pair.areas.join(), pair], [[...pair.areas].reverse().join(), pair]]));
  nameLevels(areas, topics);
  const match = (id: string) => {
    if (editionOf(id) === "short") return full.unit(`s${id.slice(1)}`) ?? null;
    return full.marks.get(full.unit(id) ?? "")?.short[0] ?? null;
  };
  // Every line of the short version by where it stands in the full text.
  const lines = short.order.map((id) => ({ id, at: full.position.get(match(id)!)! }));
  const near = (id: string) => {
    const exact = match(id);
    if (exact || editionOf(id) === "short") return exact;
    const unit = full.unit(id);
    if (!unit) return null;
    const at = full.position.get(unit)!;
    const section = full.sectionOf(unit);
    const inside = lines.filter((line) => full.sectionOf(full.order[line.at]) === section);
    return (inside.length ? inside : lines).reduce((best, line) => (Math.abs(line.at - at) < Math.abs(best.at - at) ? line : best)).id;
  };
  return {
    manifest,
    source: manifest.source,
    editions,
    passages,
    other: (edition) => (edition === "short" ? "full" : "short"),
    short: (edition) => EDITION[edition],
    areas,
    area: (id) => byId.get(id)!,
    topic: (id) => topics[id],
    pair: (one, other) => between.get(`${one},${other}`)!,
    onMap: (sentence) => {
      const point = editionOf(sentence) === "short" ? match(sentence) : full.unit(sentence);
      const topic = point && full.marks.get(point)?.topic_ids[0];
      return point && topic ? { point, topic } : null;
    },
    match,
    near,
  };
}

/**
 * The areas' colours as CSS. Per scheme `--tone-<area>` and the ground of its panel, `--panel-<area>`;
 * then `[data-tone]`, for a topic or an area, sets `--tone`, and `[data-area]` sets both. While the
 * map goes closer the browser draws each area apart from the page (map/turn.ts), on the same ground.
 */
function areaCss({ areas, topics }: Manifest): string {
  const vars = (theme: "light" | "dark") => areas.map(({ id, color, panel }) => `--tone-${id}: ${color[theme]}; --panel-${id}: ${panel[theme]};`).join(" ");
  return [
    `:root { ${vars("light")} }`,
    `:root[data-theme="dark"] { ${vars("dark")} }`,
    `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { ${vars("dark")} } }`,
    `@media print { :root:root:root { ${vars("light")} } }`,
    ...areas.flatMap(({ id }) => [
      `[data-tone="${id}"] { --tone: var(--tone-${id}); }`,
      `[data-area="${id}"] { --tone: var(--tone-${id}); --panel: var(--panel-${id}); }`,
      `::view-transition-group(area-${id}) { background: var(--panel-${id}); }`,
    ]),
    ...Object.entries(topics).map(([id, { area }]) => `[data-tone="${id}"] { --tone: var(--tone-${area}); }`),
  ].join("\n");
}

export function CorpusProvider({ children }: { children: ReactNode }) {
  const [corpus, setCorpus] = useState<Corpus | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const manifest = await loadManifest();
      const [text, notes, links] = await Promise.all([loadText(manifest), object<Record<string, Notes>>(manifest.passages), object<LinkRow[]>(manifest.links)]);
      if (live) setCorpus(build(manifest, { short: buildEdition(text.short), full: buildEdition(text.full) }, withLinks(notes, links)));
    })().catch((error: unknown) => live && setFailed(String(error)));
    return () => {
      live = false;
    };
  }, []);
  const css = useMemo(() => (corpus ? areaCss(corpus.manifest) : ""), [corpus]);
  // Before the first paint: a frame without it would show the areas without their colours.
  useLayoutEffect(() => {
    if (!css) return;
    const style = document.createElement("style");
    style.id = "area-colours";
    style.textContent = css;
    document.head.appendChild(style);
    return () => style.remove();
  }, [css]);
  if (failed)
    return (
      <p className="app-state" role="alert">
        The text could not be loaded ({failed}). Reload the page to try again.
      </p>
    );
  if (!corpus) return <p className="app-state">Loading the text</p>;
  return <Context.Provider value={corpus}>{children}</Context.Provider>;
}

const settled = new Map<string, unknown>();

/** A failed request can be retried without losing the selected passage or scroll position. */
function useResource<T>(descriptor: Descriptor | null | undefined) {
  const path = descriptor?.path;
  const value = path ? settled.get(path) as T | undefined : undefined;
  const [failure, setFailure] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [, bump] = useState(0);
  useEffect(() => {
    if (!descriptor || value !== undefined) return;
    setFailure(undefined);
    let live = true;
    // A prefetch may finish between render and this effect. Subscribe to
    // its shared promise even in that case, so the view always updates.
    object<T>(descriptor).then((result) => {
      settled.set(descriptor.path, result);
      if (live) bump((n) => n + 1);
    }, () => {
      if (live) setFailure(descriptor.path);
    });
    return () => { live = false; };
  }, [descriptor, attempt, value]);
  return { value, failed: !!path && failure === path && value === undefined, retry: () => setAttempt((n) => n + 1) };
}

export function useObject<T>(descriptor: Descriptor | null | undefined): T | undefined {
  return useResource<T>(descriptor).value;
}

export function prefetch(descriptor: Descriptor | undefined): void {
  if (!descriptor || settled.has(descriptor.path)) return;
  // The next explicit selection will retry a failed speculative request.
  object(descriptor).then((value) => settled.set(descriptor.path, value), () => {});
}

export function useSearchRows(wanted: boolean) {
  const corpus = useCorpus();
  return useObject<SearchRow[]>(wanted ? corpus.manifest.search : null);
}
