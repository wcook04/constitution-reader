import { describe, expect, it } from "vitest";
import { STILL, turned, type Turn } from "./wheel";

/** Moves of a wheel, each `[time, dy]`, and the steps they make. */
function run(moves: [number, number][], scrolls = false) {
  let turn: Turn = STILL;
  const steps: string[] = [];
  for (const [at, dy] of moves) {
    const next = turned(turn, at, dy, scrolls);
    turn = next.turn;
    if (next.go) steps.push(next.go);
  }
  return steps;
}
const stroke = (from: number, dy: number, moves = 40): [number, number][] => Array.from({ length: moves }, (_, i) => [from + i * 16, dy]);

describe("the wheel on the map", () => {
  it("takes one step for one stroke, however long", () => {
    expect(run(stroke(0, 30))).toEqual(["closer"]);
    expect(run(stroke(0, -30))).toEqual(["back"]);
  });
  it("takes another after a pause", () => {
    expect(run([...stroke(0, 30), ...stroke(1200, 30), ...stroke(2400, -30)])).toEqual(["closer", "closer", "back"]);
  });
  it("adds up single clicks, and forgets them after a while or the other way", () => {
    expect(run([[0, 100], [600, 100], [1200, 100]])).toEqual(["closer"]);
    expect(run([[0, 100], [600, 100], [2800, 100]])).toEqual([]);
    expect(run([[0, 100], [600, 100], [1200, -100]])).toEqual([]);
  });
  it("leaves a turn that began by scrolling something alone until it pauses", () => {
    let turn = turned(STILL, 0, 60, true).turn;
    for (let i = 1; i < 30; i++) {
      const next = turned(turn, i * 16, 60, false);
      expect(next.go).toBeUndefined();
      turn = next.turn;
    }
    expect(turned(turn, 1000, 300, false).go).toBe("closer");
  });
});
