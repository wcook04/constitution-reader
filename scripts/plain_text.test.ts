// The files that the build writes for programs say the same as the page, and every address in them opens.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { homepage } from "../package.json";
import { parse } from "../src/router";
import { SITE_TITLE } from "../src/words";
import { guideText, mapText, readCorpus } from "./plain_text";

const web = join(import.meta.dirname, "..");
const corpus = readCorpus(join(web, "public", "data"));
const { manifest, passages, links, text } = corpus;
const map = mapText(corpus, homepage);
const guide = guideText(corpus, homepage);

/** Every address in a file that leads to this site. */
const addresses = (file: string) => [...file.matchAll(/https:\/\/wcook04\.github\.io\/constitution-reader\/[^\s)`,]*/g)].map((found) => found[0].replace(/\.$/, ""));

describe("the map as text", () => {
  test("has every point of the map once, under its own topic", () => {
    const points = map.split("\n## How each area bears")[0].split("\n").filter((line) => /^( {2})?- \[/.test(line));
    const ids = points.map((line) => /\/(s\d+b?)\)/.exec(line)![1]);
    expect(ids).toEqual(manifest.areas.flatMap((area) => area.topics.flatMap((topic) => manifest.topics[topic].groups.flat().map((id) => passages[id].sentences[0]))));
    expect(new Set(ids).size).toBe(manifest.counts.passages);
  });

  test("has every note and every question under its own point", () => {
    const [points] = map.split("\n## How each area bears");
    for (const passage of Object.values(passages)) {
      const from = points.indexOf(`- [${passage.title}](`);
      const next = points.slice(from).search(/\n(?: {2})?(?:- \[|#)/);
      const under = `${points.slice(from, next < 0 ? undefined : from + next)}\n`;
      for (const { word, text } of passage.lines) expect(under).toContain(`  - ${word} ${text}\n`);
      for (const { q, a } of passage.questions) expect(under).toContain(`  - “${q}” ${a}\n`);
    }
  });

  test("has every link once, with its word and its reason, and every change", () => {
    const lines = map.split("\n").filter((line) => /^ +- [a-z][a-z ]+ \[/.test(line));
    expect(lines).toHaveLength(manifest.counts.links);
    expect(lines.filter((line) => line.endsWith(" (Linked in the constitution.)"))).toHaveLength(links.filter((link) => link.stated).length);
    for (const { between: [one, other], words: [word], why } of links) {
      const under = map.indexOf(`- [${passages[one].title}](`);
      const at = map.indexOf(`- ${word} [${passages[other].title}](${homepage}#/topic/${passages[other].topic_ids[0]}/${passages[other].sentences[0]}): ${why}`, under);
      expect(at, `${one} ${word} ${other}`).toBeGreaterThan(under);
      // No other point comes between the two.
      expect(map.slice(under + 3, at)).not.toMatch(/\n(?: {2})?- \[/);
    }
    expect(map.match(/\?v=january\): /g)).toHaveLength(manifest.counts.changes);
  });
});

test.each([["map.md", map], ["llms.txt", guide]])("every address in %s opens a page that exists", (_, file) => {
  const found = addresses(file);
  expect(found.length).toBeGreaterThan(10);
  for (const address of found) {
    const rest = address.slice(homepage.length);
    if (!rest.startsWith("#")) {
      expect(["", "map.md", "data/", "data/manifest.json"]).toContain(rest);
      continue;
    }
    const route = parse(rest);
    if (route.view === "map" && route.area) expect(manifest.areas.map((area) => area.id)).toContain(route.area);
    if (route.view === "map" && route.topic) expect(Object.keys(manifest.topics)).toContain(route.topic);
    if ("sentence" in route && route.sentence) expect(Object.keys(text.full.marks)).toContain(route.sentence);
    if (route.view === "map" && !route.area && !route.topic) throw new Error(`${address} opens the whole map`);
  }
});

test("the guide accounts for every sentence number", () => {
  const [, first, last, more] = guide.match(/sentences \(s(\d+) to s(\d+)((?:, and s\w+)*)\)/)!;
  const range = Array.from({ length: Number(last) - Number(first) + 1 }, (_, nth) => `s${Number(first) + nth}`);
  expect([...range, ...(more.match(/s\w+/g) ?? [])].sort()).toEqual(Object.keys(text.full.marks).sort());
});

test("the first page has the site's title and address, and its picture's size", () => {
  const head = readFileSync(join(web, "index.html"), "utf8");
  expect(head).toContain(`<title>${SITE_TITLE}</title>`);
  for (const line of [`rel="canonical" href="${homepage}"`, `property="og:url" content="${homepage}"`, `property="og:image" content="${homepage}link-preview.png"`]) expect(head).toContain(line);
  // A PNG holds its width and height in bytes 16 to 23.
  const picture = readFileSync(join(web, "public", "link-preview.png"));
  expect([picture.readUInt32BE(16), picture.readUInt32BE(20)]).toEqual([1200, 630]);
});
