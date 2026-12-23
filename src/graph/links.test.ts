// Every link between two passages, as the page has it: at both ends, with a word, a reason, and Anthropic's
// words that show it.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { readCorpus } from "../../scripts/plain_text";
import { buildEdition, type SearchRow } from "../api";
import { inSentence, openLink } from "./links";
import { cut, quoted, wordsOf, type Range } from "./quoting";

const data = join(import.meta.dirname, "..", "..", "public", "data");
const { manifest, passages, links, text } = readCorpus(data);
const full = buildEdition(text.full as Parameters<typeof buildEdition>[0]);
const search = JSON.parse(readFileSync(join(data, manifest.search.path), "utf8")) as SearchRow[];
const all = Object.values(passages);
const words = Object.fromEntries(all.map(({ id, sentences }) => [id, wordsOf(full, sentences[0])]));

test("each link is at both of its ends, once, and reads both ways", () => {
  expect(links).toHaveLength(manifest.counts.links);
  expect(all.reduce((sum, passage) => sum + passage.links.length, 0)).toBe(2 * links.length);
  for (const { id, links } of all) {
    expect(links.length, `passage ${id}`).toBeGreaterThan(0);
    expect(new Set(links.map(({ to }) => to)).size).toBe(links.length);
  }
  for (const { between: [one, other], words: [there, back], quotes, why, stated } of links) {
    expect(passages[one].links).toContainEqual({ to: other, word: there, why, stated, here: quotes[0], there: quotes[1] });
    expect(passages[other].links).toContainEqual({ to: one, word: back, why, stated, here: quotes[1], there: quotes[0] });
  }
});

test("the link asked for is open, or else the strongest", () => {
  const { links } = passages[437];
  expect(openLink(passages[437], null)).toBe(links[0]);
  expect(openLink(passages[437], String(links[2].to))).toBe(links[2]);
  expect(openLink(passages[437], "1")).toBe(links[0]);
});

test("a passage's name goes on from a joining word without a capital, unless it begins with a name", () => {
  expect(inSentence("Operators cannot turn Claude against users")).toBe("operators cannot turn Claude against users");
  expect(inSentence("Anthropic’s training doesn’t aim to make Claude likelier to be conscious")).toMatch(/^Anthropic’s/);
  expect(inSentence("An AI trained only to conform could become dangerous")).toMatch(/^an AI/);
  expect(inSentence("AIs could get too little or too much concern")).toMatch(/^AIs/);
  for (const { title } of all) expect(inSentence(title), title).toMatch(/^(?:Claude|Anthropic|AIs?|[a-z]+)(?:’s)?[ ,]/);
});

describe("Anthropic's words on the cards", () => {
  test("are counted in the same text as the page prints", () => {
    const sentences = new Map(search.flatMap((row) => row.sentences.map(({ id, text }) => [id, text])));
    for (const { id, sentences: ids } of all) {
      const { text, paragraphs, sentences: ranges } = words[id];
      expect(text.join(""), `passage ${id}`).toBe(ids.map((sentence) => sentences.get(sentence)).join(" "));
      expect(ranges.map(([start, end]) => text.slice(start, end).join(""))).toEqual(ids.map((sentence) => sentences.get(sentence)));
      expect(paragraphs.map(({ range: [start, end] }) => text.slice(start, end).join("")).join(" ")).toBe(text.join(""));
    }
  });

  test("begin and end at whole words, and hold the few that show the link", () => {
    const letter = /[\p{L}\p{N}]/u;
    for (const { between, quotes } of links)
      between.forEach((id, nth) => {
        const { text } = words[id];
        const [start, end, from, to] = quotes[nth];
        const where = `${between.join("–")}, passage ${id}`;
        expect(0 <= start && start <= from && from < to && to <= end && end <= text.length, where).toBe(true);
        for (const at of [start, end, from, to]) expect(letter.test(text[at - 1] ?? "") && letter.test(text[at] ?? ""), `${where}, at ${at}`).toBe(false);
        for (const at of [start, from]) expect(text[at], where).toMatch(/\S/);
        for (const at of [end, to]) expect(text[at - 1], where).toMatch(/\S/);
        const shown = quoted(words[id], [start, end]);
        expect(to, where).toBeLessThanOrEqual(shown.range[1]);
      });
  });

  test("say with “…” that a sentence goes on, and only then", () => {
    const text = [..."One two three. Four five, six."];
    const sentences: Range[] = [[0, 14], [15, 30]];
    const given = { text, sentences, paragraphs: [] };
    expect(quoted(given, [0, 14])).toEqual({ range: [0, 14], before: false, after: false });
    expect(quoted(given, [15, 25])).toEqual({ range: [15, 24], before: false, after: true });
    expect(quoted(given, [4, 30])).toEqual({ range: [4, 30], before: true, after: false });
  });

  test("are cut where a mark begins or ends", () => {
    const text = [..."one two three"];
    expect(cut(text, [0, 13], [[4, 7]])).toEqual([{ text: "one ", marks: [] }, { text: "two", marks: [0] }, { text: " three", marks: [] }]);
    expect(cut(text, [4, 13], [[0, 7], [4, 13]])).toEqual([{ text: "two", marks: [0, 1] }, { text: " three", marks: [1] }]);
  });
});
