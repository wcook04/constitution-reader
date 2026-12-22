import { beforeAll, describe, expect, it } from "vitest";
import type { Area, Topic } from "../api";
import { href, pageOf, parse, TO_CHANGES } from "../router";
import { areaOf, leads, nameLevels, standing } from "./names";

const area = (id: string, name: string, topics: string[]) => ({ id, name, topics }) as unknown as Area;
const topic = (label: string, home: string) => ({ label, area: home }) as unknown as Topic;

beforeAll(() => nameLevels(
  [area("truth", "Telling the truth", ["honesty", "even-handedness"]), area("safety", "Safety and oversight", ["safe-dissent"])],
  { honesty: topic("Honesty", "truth"), "even-handedness": topic("Even-handedness", "truth"), "safe-dissent": topic("Safe dissent", "safety") },
));

describe("the address of what changed", () => {
  it("is a page of its own", () => {
    expect(TO_CHANGES).toBe("#/changes");
    expect(parse(TO_CHANGES)).toEqual({ view: "changes" });
    expect(pageOf(TO_CHANGES)).toBe("changes");
    expect(areaOf(parse(TO_CHANGES))).toBeUndefined();
  });
  it("opens a change beside its point, and a passage's second change at that one", () => {
    const at = (ask?: number) => href({ view: "map", topic: "safe-dissent", sentence: "s437", pane: "january", ask });
    expect(at()).toBe("#/topic/safe-dissent/s437?v=january");
    expect(at(2)).toBe("#/topic/safe-dissent/s437?v=january&q=2");
    expect(parse(at(2))).toMatchObject({ sentence: "s437", pane: "january", ask: 2 });
  });
});

describe("a page with a way of its own to the last one", () => {
  it("names what the switch and the map already lead to", () => {
    expect(leads(parse("#/changes"), "map")).toBe(true);
    expect(leads(parse("#/changes"), "area:truth")).toBe(true);
    expect(leads(parse("#/"), "changes")).toBe(true);
    expect(leads(parse("#/topic/honesty"), "area:truth")).toBe(true);
  });
  it("leaves the rest to the way back", () => {
    expect(leads(parse("#/changes"), "topic:honesty")).toBe(false);
    expect(leads(parse("#/changes"), "read:full")).toBe(false);
    expect(leads(parse("#/topic/safe-dissent/s437?v=january"), "changes")).toBe(false);
    expect(leads(parse("#/area/truth"), "changes")).toBe(false);
  });
});

describe("what stands on a level", () => {
  const both = (one: string, two: string) => [...standing(parse(one))].filter((name) => standing(parse(two)).has(name)).sort();
  it("carries the areas and their names between the map and what changed", () => {
    expect(both("#/", "#/changes")).toEqual(["area-safety", "area-truth", "bar", "name-safety", "name-truth"]);
  });
  it("carries an area's topics into the area", () => {
    expect(both("#/", "#/area/truth")).toEqual(["area-safety", "area-truth", "bar", "name-safety", "name-truth", "title", "topic-even-handedness", "topic-honesty"]);
  });
});
