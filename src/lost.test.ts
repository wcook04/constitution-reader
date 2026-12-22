import { describe, expect, it } from "vitest";
import { lostIn, named } from "./lost";
import { parse } from "./router";

const only = (...ids: string[]) => (id: string) => ids.includes(id);

describe("an address that names something", () => {
  it("lists what each page is asked for", () => {
    expect(named(parse("#/read/full/s437?c=263"))).toEqual([["sentence", "s437"], ["claim", "263"]]);
    expect(named(parse("#/read/short/b30"))).toEqual([["sentence", "b30"]]);
    expect(named(parse("#/glossary?t=operators"))).toEqual([["term", "operators"]]);
    expect(named(parse("#/area/truth"))).toEqual([["area", "truth"]]);
    expect(named(parse("#/topic/honesty/s176"))).toEqual([["topic", "honesty"], ["sentence", "s176"]]);
  });
  it("asks for nothing on a bare address", () => {
    for (const hash of ["", "#/", "#/read/short", "#/read/full", "#/changes", "#/glossary"]) expect(named(parse(hash))).toEqual([]);
  });
});

describe("what was not found", () => {
  it("says which thing is missing", () => {
    expect(lostIn(parse("#/read/full/s9999"), { sentence: only("s1") })).toBe("sentence");
    expect(lostIn(parse("#/read/full/s1?c=9999"), { sentence: only("s1"), claim: only("1") })).toBe("claim");
    expect(lostIn(parse("#/area/nope"), { area: only("truth") })).toBe("area");
    expect(lostIn(parse("#/topic/nope"), { topic: only("honesty") })).toBe("topic");
  });
  it("says nothing when all of it is there", () => {
    expect(lostIn(parse("#/read/short/b30"), { sentence: only("b30") })).toBeNull();
  });
  it("says nothing before the page's data has loaded", () => {
    expect(lostIn(parse("#/glossary?t=nope"), {})).toBeNull();
  });
});
