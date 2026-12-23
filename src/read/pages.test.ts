import { describe, expect, it } from "vitest";
import { runs } from "./pages";

const on: Record<string, number> = { s27: 5, s42: 7, s51: 7, s60: 8, s61: 8, s220: 17, s221: 17, s237: 18, s469: 34 };
const pages = (...sentences: string[]) => runs(sentences, (sentence) => on[sentence]);

describe("the pages a line comes from", () => {
  it("joins pages that follow one another, and begins at the first sentence", () => {
    expect(pages("s60", "s51")).toEqual([{ at: "s51", from: 7, to: 8 }]);
    expect(pages("s221", "s220")).toEqual([{ at: "s220", from: 17, to: 17 }]);
  });
  it("keeps pages that don't apart, in the order of the text", () => {
    expect(pages("s469", "s220")).toEqual([{ at: "s220", from: 17, to: 17 }, { at: "s469", from: 34, to: 34 }]);
    expect(pages("s220", "s221", "s237", "s61")).toEqual([{ at: "s61", from: 8, to: 8 }, { at: "s220", from: 17, to: 18 }]);
  });
});
