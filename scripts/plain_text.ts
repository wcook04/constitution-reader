// Three files that the build writes beside the page, from the data the page draws:
//   map.md        every area, topic and point of the map as text, with pages, addresses and links
//   llms.txt      a short guide to the site and its data, for programs that read websites
//   licenses.txt  the licenses of the text, the code and the typefaces
// The page itself never asks for them.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import type { LinkRow, Manifest, Notes, Passage, Section, Word } from "../src/api.ts";
import { withLinks } from "../src/graph/links.ts";
import { runs } from "../src/read/pages.ts";

interface TextFile {
  words: number;
  sections: Section[];
  marks: Record<string, { page: number }>;
}

export interface Corpus {
  manifest: Manifest;
  passages: Record<string, Passage>;
  links: LinkRow[];
  text: { short: TextFile; full: TextFile };
  words: Record<string, Word>;
}

export function readCorpus(data: string): Corpus {
  const read = <T>(path: string): T => JSON.parse(readFileSync(join(data, path), "utf8")) as T;
  const manifest = read<Manifest>("manifest.json");
  const links = read<LinkRow[]>(manifest.links.path);
  return {
    manifest,
    links,
    passages: withLinks(read<Record<string, Notes>>(manifest.passages.path), links),
    text: read(manifest.text.path),
    words: read(manifest.words.path),
  };
}

const count = (n: number) => n.toLocaleString("en-US");

/** The page or pages of Anthropic's PDF that some sentences are on. */
function pages(corpus: Corpus, sentences: string[]): string {
  const on = runs(sentences, (id) => corpus.text.full.marks[id].page).map(({ from, to }) => (from === to ? `${from}` : `${from}–${to}`));
  return `${on.length > 1 || on[0].includes("–") ? "pages" : "page"} ${on.length > 1 ? `${on.slice(0, -1).join(", ")} and ` : ""}${on.at(-1)}`;
}

const point = (home: string, passage: Passage) => `${home}#/topic/${passage.topic_ids[0]}/${passage.sentences[0]}`;

/** The whole map as Markdown. A link between two points is printed once, under the one that comes first in the constitution. */
export function mapText(corpus: Corpus, home: string): string {
  const { manifest, passages } = corpus;
  const { source, counts, areas, topics, pairs } = manifest;
  const stated = corpus.links.filter((link) => link.stated).length;
  const lines: string[] = [];
  const say = (...each: string[]) => void lines.push(...each);
  const entry = (id: number, main: boolean) => {
    const passage = passages[id];
    const inset = main ? "" : "  ";
    say(`${inset}- [${passage.title}](${point(home, passage)}), ${pages(corpus, passage.sentences)}`);
    for (const { word, text } of passage.lines) say(`${inset}  - ${word} ${text}`);
    for (const { q, a } of passage.questions) say(`${inset}  - “${q}” ${a}`);
    for (const link of passage.links) {
      if (link.to < id) continue;
      const other = passages[link.to];
      say(`${inset}  - ${link.word} [${other.title}](${point(home, other)}): ${link.why}${link.stated ? " (Linked in the constitution.)" : ""}`);
    }
  };

  say(
    `# ${source.title} as a map`,
    "",
    `This is the map at ${home} written out as text, with the site’s notes. It sums up the constitution that Anthropic published on ${source.date} in ${counts.passages} points, sorted into ${areas.length} areas and ${Object.keys(topics).length} topics.`,
    "",
    `The points, the sorting, the notes and the links were written for this site with AI models. No outside expert has reviewed them. Quote the constitution from Anthropic’s own copy: ${source.url}`,
    "",
    "Each point is followed by its page in [Anthropic’s PDF](" + source.pdf + "). A point set in under another one belongs to that main point.",
    "",
    "Under a point come first its notes, on what else the passage says. A note begins with a word such as “but” or “because” and goes on from the point as one sentence. A question that readers ask stands in quotation marks, with its answer after it.",
    "",
    `Then come the point’s links to other points. They begin with a word of the same kind, which joins the two points into one sentence, and after the second point comes the reason for the link. Each of the ${counts.links} links is printed once, under the one of its two points that comes first in the constitution. ${stated} of them are made in the constitution’s own words and say so. This site makes the others.`,
  );
  for (const area of areas) {
    say("", `## [${area.name}](${home}#/area/${area.id})`, "", `${area.says} (${pages(corpus, area.from)})`);
    for (const id of area.topics) {
      const topic = topics[id];
      say("", `### [${topic.label}](${home}#/topic/${id})`, "", `${topic.says} (${pages(corpus, topic.from)})`, "");
      for (const group of topic.groups) group.forEach((each, nth) => entry(each, nth === 0));
    }
  }
  const named = (id: string) => areas.find((area) => area.id === id)!.name;
  say("", "## How each area bears on the others", "");
  for (const pair of pairs) say(`- ${named(pair.areas[0])} and ${named(pair.areas[1])}: ${pair.says} (${pages(corpus, pair.from)})`);
  say("", `## [What changed since January](${home}#/changes)`, "", `These are ${counts.changes} changes since the version of January 2026. Anthropic publishes [its own list of changes](${source.changes}).`);
  for (const area of areas) {
    say("", `### ${area.name}`, "", `${area.changed.says} ${area.changed.then}`, "");
    for (const [id, nth] of area.changed.rows) {
      const change = passages[id].january![nth];
      say(`- [${change.title}](${point(home, passages[id])}?v=january): ${[change.text, change.listed, change.more].filter(Boolean).join(" ")}`);
    }
  }
  return `${lines.join("\n")}\n`;
}

/** What a program needs to know to read the site: what it is, whose words are whose, the addresses and the data. */
export function guideText(corpus: Corpus, home: string): string {
  const { manifest, passages, text, words } = corpus;
  const { source, counts, areas, topics } = manifest;
  const example = passages[437];
  const link = corpus.links.find((each) => each.between.includes(example.id))!;
  const [one, other] = link.between.map((id) => passages[id]);
  const sentences = Object.keys(text.full.marks);
  /** A sentence that stands between two numbers (s282b). */
  const between = sentences.filter((id) => !/^s\d+$/.test(id));
  return `# Constitution Reader

> A map and a reader for ${source.title}, the document in which Anthropic says how it wants its AI models called Claude to think and act. It covers the version that Anthropic published on ${source.date}, which is ${count(text.full.words)} words long.

The constitution is Anthropic’s, released under CC0 1.0. This site isn’t Anthropic’s, and nobody at Anthropic has reviewed it. The areas, topics, points, notes, questions, links and explanations of changes were written for the site with AI models from OpenAI and Anthropic. No outside expert has reviewed them, and they can be wrong. Quote the constitution from Anthropic’s own copy: ${source.url}

Up to page 38 the constitution says how Anthropic wants Claude to be and to act. From page 39 on it explains broader views of Anthropic’s, and says that Claude doesn’t need to accept them.

## Pages

- [The map as text](${home}map.md): start here. All ${areas.length} areas, ${Object.keys(topics).length} topics and ${counts.passages} points in one Markdown file, each point with its page in Anthropic’s PDF, its address on this site, its notes, and its links to other points with the reason for each
- [Map](${home}): the same map, drawn
- [What changed](${home}#/changes): ${counts.changes} changes since the version of January 2026, with the words of both versions
- [Full text](${home}#/read/full): the whole constitution, with notes beside it
- [Short version](${home}#/read/short): ${count(text.short.words)} words of the constitution, all Anthropic’s own
- [Glossary](${home}#/glossary): ${Object.keys(words).length} words the constitution uses, each explained and quoted

## Areas

${areas.map((area) => `- [${area.name}](${home}#/area/${area.id}): ${area.says}`).join("\n")}

## Addresses

A browser draws these pages from the data below, so a program that doesn’t run JavaScript should read map.md or the data instead.

- An area: ${home}#/area/helping
- A topic: ${home}#/topic/${example.topic_ids[0]}
- A point: ${point(home, example)}, where ${example.sentences[0]} is the first sentence of its passage
- The passages linked to a point, drawn: ${point(home, example)}?v=graph
- A sentence of the full text, with its notes: ${home}#/read/full/${example.sentences[0]}

## Data

Static JSON files, with nothing to sign up for. Start at ${home}data/manifest.json. The names of the other files change when their contents change, so take them from the manifest, where \`text\`, \`passages\`, \`links\`, \`words\` and \`search\` each give a \`path\` relative to ${home}data/.

- manifest.json: \`areas\`, \`topics\` and \`pairs\` are the map. A topic’s \`groups\` list passage numbers. The first in a group is the main point, and the others belong under it. That is a grouping and not a link.
- passages: ${counts.passages} records, keyed by passage number. A passage is a run of sentences that say one thing, and its number is that of its first sentence. \`title\` is the point’s name on the map, and \`sentences\` lists its sentences. \`lines\` are the notes: \`word\` joins \`text\` to the title as one sentence. \`questions\` have a question \`q\` that readers ask and its answer \`a\`. Both give the sentences they come from as \`from\`. \`topic_ids[0]\` is its topic on the map, and \`january\` says what changed since January: \`text\` and \`more\` compare the versions, \`listed\` gives what Anthropic’s own list of changes says about it, and \`then\` and \`now\` quote January and December.
- links: ${counts.links} records, one for each two passages that bear on one another. \`between\` has their numbers. \`words\` has the word that joins their titles into a sentence, read from the one and from the other: “${one.title}, ${link.words[0]} ${other.title}”, and “${other.title}, ${link.words[1]} ${one.title}”. \`why\` is the reason for the link, true read either way. \`stated\` is true where the constitution’s own words at one end refer to the other. Every other link is this site’s. \`quotes\` has four numbers for each passage: where the words quoted from it start and end, and where the few that show the link start and end. They count Unicode code points in the passage’s text, its sentences joined by one space.
- text: the full text and the short version as sections, blocks and segments. \`marks\` gives each of the ${count(sentences.length)} sentences (${sentences[0]} to ${sentences.at(-1)}${between.map((id) => `, and ${id}`).join("")}) its page in Anthropic’s PDF, its passage, and its place in its block, counted in Unicode code points.
- words: the glossary. \`search\`: the phrases that the site’s search matches.

## Sources

- [Claude’s Constitution on Anthropic’s site](${source.url})
- [The same text as a PDF](${source.pdf}), whose page numbers this site uses
- [The version of January 2026](${source.january})
- [Anthropic’s list of changes](${source.changes})
`;
}

function licensesText(root: string, home: string): string {
  const read = (path: string) => readFileSync(join(root, path), "utf8").trim();
  const rule = `\n\n${"=".repeat(80)}\n\n`;
  return [
    `Licenses for ${home}`,
    `The constitution

Claude’s Constitution is by Anthropic, which released it under the Creative Commons CC0 1.0 license:
https://creativecommons.org/publicdomain/zero/1.0/`,
    `The site’s own code and notes

Copyright 2026 Will Cook. Licensed under the Apache License, Version 2.0:
https://www.apache.org/licenses/LICENSE-2.0
The source is at https://github.com/wcook04/constitution-reader`,
    `React and React DOM\n\n${read("node_modules/react/LICENSE")}`,
    `STIX Two Text\n\n${read("node_modules/@fontsource/stix-two-text/LICENSE")}`,
    `Source Sans 3\n\n${read("node_modules/@fontsource-variable/source-sans-3/LICENSE")}`,
  ].join(rule) + "\n";
}

export function plainText(home: string): Plugin {
  let root = "";
  let data = "";
  return {
    name: "plain-text",
    apply: "build",
    configResolved(config) {
      root = config.root;
      data = join(config.publicDir, "data");
    },
    generateBundle() {
      const corpus = readCorpus(data);
      const files = { "map.md": mapText(corpus, home), "llms.txt": guideText(corpus, home), "licenses.txt": licensesText(root, home) };
      for (const [fileName, source] of Object.entries(files)) this.emitFile({ type: "asset", fileName, source });
    },
  };
}
