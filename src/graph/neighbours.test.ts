import { describe, expect, it } from "vitest";
import type { LinkKind, Passage, PassageLink } from "../api";
import { countLinks, firstOf, groupsAround } from "./neighbours";

const link = (to: number, kind: LinkKind, out: boolean, stated = false): PassageLink => ({ to, kind, out, stated, why: `${kind} ${to}` });
const passage = (id: number, links: PassageLink[] = []): Passage => ({ id, title: `Passage ${id}`, section: "s", sentences: [`s${id}`], topic_ids: ["t"], says: [], names: [], questions: [], links });

const middle = passage(1, [
  link(2, "gives a reason for", false),
  link(3, "gives a reason for", false, true),
  link(4, "gives a reason for", true),
  link(5, "pulls against", true),
  link(6, "spells out", true),
  link(5, "comes back to", false),
  link(1, "limits", true),
  link(99, "limits", true),
]);
const passages = Object.fromEntries([middle, ...[2, 3, 4, 5, 6].map((id) => passage(id))].map((each) => [String(each.id), each]));
const groups = groupsAround(passages, middle);
const ids = (list: typeof groups) => list.map((group) => [group.key, group.links.map(({ node }) => node.id)]);

describe("groupsAround", () => {
  it("shows each linked passage once, under the kind that matters most", () => {
    expect(ids(groups)).toEqual([
      ["beside:pulls against", [5]],
      ["before:gives a reason for", [3, 2]],
      ["after:gives a reason for", [4]],
      ["after:spells out", [6]],
    ]);
    expect(countLinks(groups)).toBe(5);
  });
  it("puts the links Anthropic makes first", () => {
    expect(groups[1].links[0].edge.stated).toBe(true);
  });
  it("keeps points on the same subject together, on the side with fewer", () => {
    const subject = passage(1, [link(2, "gives a reason for", true), link(3, "comes back to", false), link(4, "comes back to", true)]);
    expect(ids(groupsAround(passages, subject))).toEqual([
      ["after:gives a reason for", [2]],
      ["before:comes back to", [3, 4]],
    ]);
  });
});

describe("firstOf", () => {
  it("takes one from each side in turn and keeps the order of the groups", () => {
    expect(ids(firstOf(groups))).toEqual([
      ["beside:pulls against", [5]],
      ["before:gives a reason for", [3]],
      ["after:gives a reason for", [4]],
    ]);
    expect(countLinks(firstOf(groups, 4))).toBe(4);
  });
  it("gives the way back the first place", () => {
    expect(ids(firstOf(groups, 1, [6]))).toEqual([["after:spells out", [6]]]);
  });
});
