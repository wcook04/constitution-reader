// Scrolling goes closer too. One turn of the wheel, or one stroke of two fingers, opens the area or the
// topic under the pointer, and one the other way goes back up. A turn does one thing and is then spent
// until it pauses, so a long stroke never runs through two levels, nor on into the words of the next.
//
// It is only taken where nothing would scroll with it: never on a page longer than the window (a narrow
// one), never over words or a drawing that can scroll, even at their end, and never as part of a pinch.

import { useEffect, useRef } from "react";
import { navigate, parse } from "../router";

/** This long without a move ends a turn, in milliseconds. */
const PAUSE = 240;
/** So far, in pixels, makes a step: two or three clicks of a wheel, which add up over `CLICKS` milliseconds. */
const STEP = 240;
const CLICKS = 1500;

export interface Turn {
  at: number;
  sum: number;
  /** What this turn does until it pauses: go closer or back, scroll something, or nothing more. */
  does: "step" | "scroll" | "spent" | null;
}
export const STILL: Turn = { at: -Infinity, sum: 0, does: null };

/** The turn after one more move of `dy`, and the way it now takes the reader, if it is far enough. */
export function turned(was: Turn, at: number, dy: number, scrolls: boolean): { turn: Turn; go?: "closer" | "back" } {
  const fresh = !was.does || at - was.at > PAUSE;
  const does = fresh ? (scrolls ? "scroll" : "step") : was.does;
  if (does !== "step") return { turn: { at, sum: 0, does } };
  // The first move of a turn goes on from the last only while they are clicks of one wheel, the same way.
  const before = at - was.at > CLICKS || was.does !== "step" || was.sum * dy < 0 ? 0 : was.sum;
  const sum = before + dy;
  return Math.abs(sum) < STEP ? { turn: { at, sum, does } } : { turn: { at, sum: 0, does: "spent" }, go: sum > 0 ? "closer" : "back" };
}

/** Whether something between the pointer and the page can scroll, whichever way it has left to go: a reader
    who scrolls back up through the words and reaches their beginning has not asked to leave the page. */
function scrolls(target: Element): boolean {
  for (let box: Element | null = target; box && box !== document.body; box = box.parentElement)
    if (box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY)) return true;
  return false;
}

/** `closer`: the address of what is under the pointer, one level down. `up`: goes to the level above. */
export function useWheel(closer: (under: Element) => string | undefined, up?: () => void): void {
  const latest = useRef({ closer, up });
  latest.current = { closer, up };
  useEffect(() => {
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.shiftKey || !(event.target instanceof Element) || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const page = document.scrollingElement!;
      if (page.scrollHeight > page.clientHeight + 1 || document.querySelector("dialog[open], .tour, .topbar-menu")) return;
      const dy = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
      const { turn, go } = turned(last, event.timeStamp, dy, scrolls(event.target));
      last = turn;
      if (turn.does === "spent" && event.cancelable) event.preventDefault();
      if (go === "back") return latest.current.up?.();
      const to = go && latest.current.closer(event.target);
      if (to) navigate(parse(to));
    };
    window.addEventListener("wheel", wheel, { passive: false });
    return () => window.removeEventListener("wheel", wheel);
  }, []);
}

/** The turn in hand outlasts the level it was begun on. */
let last = STILL;
