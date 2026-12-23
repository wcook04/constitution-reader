import { describe, expect, it } from "vitest";
import { akin, createConstitutionSearch } from "./ranking.js";
import { marked, sorted, words, worthMarking } from "./SearchPalette";

describe("the words marked in a result", () => {
  it("folds case and accents", () => {
    expect(words("Whistle-blowing, naïve")).toEqual(["whistle", "blowing", "naive"]);
  });
  it("leaves the common words of a question unmarked", () => {
    expect(worthMarking(words("can Claude lie to me?"))).toEqual(["lie"]);
    expect(worthMarking(["the", "of"])).toEqual(["the", "of"]);
  });
  it("marks the words a term begins, and those that contain it only when it begins none", () => {
    const parts = "A weapon, or bioweapons".split(/([\p{L}\p{N}]+)/gu);
    expect(marked(parts, ["weap"]).map((on, i) => on && parts[i]).filter(Boolean)).toEqual(["weapon"]);
    expect(marked(parts, ["weapons"]).map((on, i) => on && parts[i]).filter(Boolean)).toEqual(["weapon"]);
    expect(marked(["", "bioweapons", ""], ["weapons"])).toEqual([false, true, false]);
  });
  it("marks two words that make up the one looked for", () => {
    const parts = "retrain, or shut down their systems".split(/([\p{L}\p{N}]+)/gu);
    expect(marked(parts, ["shutdown"]).map((on, i) => (on ? parts[i] : "")).join("")).toBe("shut down");
  });
  it("marks the word with another ending", () => {
    const parts = "deep moral, political, and other divides".split(/([\p{L}\p{N}]+)/gu);
    expect(marked(parts, ["politics"]).map((on, i) => on && parts[i]).filter(Boolean)).toEqual(["political"]);
    expect(marked(parts, ["polite"]).some(Boolean)).toBe(false);
  });
});

describe("the order of the results", () => {
  const row = (pid: number, title: string, text: string, support: string[] = [], terms: string[] = []) => ({ n: `s${pid}`, pid: String(pid), title, text, terms, support, sentences: [{ n: `s${pid}`, text }] });
  const rows = [
    row(1, "Claude should be even-handed", "Claude serves people across deep political divides."),
    row(2, "Claude can report concerns", "Claude can use a channel that it has been given.", ["whistleblowing"]),
    row(3, "Claude should rule out unauthorized whistleblowing", "We want Claude to rule out whistleblowing for now.", [], ["informing outsiders"]),
    row(4, "Claude should write clear notes", "Claude should write notes that people can check."),
  ];
  const find = createConstitutionSearch(rows);
  const order = (query: string) => {
    const { exact, related } = sorted(find(query), rows, words(query));
    return [exact.map((hit) => hit.pid), related.map((hit) => hit.pid)];
  };
  it("puts the passages with the word before those on the subject", () => {
    expect(order("whistleblowing")).toEqual([["3"], ["2"]]);
  });
  it("finds a word by another ending, and while it is being typed", () => {
    expect(order("politics")).toEqual([["1"], []]);
    expect(order("whistleb")).toEqual([["3"], ["2"]]);
  });
  it("takes three letters for a whole word", () => {
    expect(order("pol")).toEqual([[], []]);
    expect(order("poli")).toEqual([["1"], []]);
  });
  it("puts a passage first when the words are another name for it", () => {
    expect(order("informing outsiders")).toEqual([["3"], []]);
  });
  it("tells unlike words that begin alike apart", () => {
    expect(akin("manipulation", "manipulate")).toBe(true);
    expect(akin("legitimacy", "legitimate")).toBe(true);
    for (const [one, other] of [["police", "policy"], ["company", "compare"], ["protect", "protest"], ["principal", "principle"]]) expect(akin(one, other)).toBe(false);
  });
  it("takes a question to the passage about it", () => {
    expect(order("can Claude report its user to the police?")[0][0]).toBe("3");
  });
});
