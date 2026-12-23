// How the words of a level come: each sentence after the dot it belongs to, a few pixels out of it, and
// the lines between areas from the one to the other. Nothing is kept on the page for it, and a level that
// is left early takes it along.

import { CLEAR, SETTLE } from "./flight";

const STEP = 26;

/** What has a name of its own among the parts that move is already on its way. */
export function arrive(moving: ReadonlySet<string>, waits: ReadonlyMap<number, number>): void {
  const map = document.querySelector<HTMLElement>(".map");
  if (!map) return;
  const come = (el: Element, delay: number, from: Keyframe = {}, duration = 300) =>
    el.animate([{ opacity: 0, ...from }, {}], { duration, delay: CLEAR + delay, easing: SETTLE, fill: "backwards" });
  const all = (selector: string) => [...map.querySelectorAll<HTMLElement>(selector)];

  for (const el of all(".map__top p, .path__area, .opened__says, .path__up > svg, .rings")) come(el, 30);
  for (const el of all(".area__says, .changed__main")) come(el, 30);
  // A topic’s name is on its way over these.
  for (const el of all(".topic__says")) come(el, 140);
  for (const el of all("[data-turn]")) if (!moving.has(el.dataset.turn!)) come(el, 60);
  for (const el of all(".changed__others")) come(el, 100);
  for (const el of all(".siblings")) come(el, 200);
  for (const el of all(".points__all")) el.animate([{ opacity: 0 }, {}], { duration: 240, delay: CLEAR + 60, easing: SETTLE, fill: "backwards", pseudoElement: "::before" });
  for (const el of all(".pane--map")) come(el, 20, { translate: "14px" }, 420);

  let nth = 0;
  for (const row of all(".mains__row, .mains__names, .points__row")) {
    const dot = row.querySelector<HTMLElement>("[data-dot]")?.dataset.dot ?? row.dataset.bead ?? row.querySelector<HTMLElement>("[data-bead]")?.dataset.bead;
    // A sentence comes when its dot is most of the way there.
    come(row, 45 + (waits.get(Number(dot)) ?? Math.min(nth * STEP, 220)), { translate: "-8px" }, 360);
    nth += 1;
  }

  const line = { duration: 420, delay: CLEAR + 40, easing: SETTLE, fill: "backwards", pseudoElement: "::before" } as const;
  for (const el of all(".join")) {
    el.animate([{ scale: "1 0", transformOrigin: el.closest(`.others[data-row="bottom"]`) ? "bottom" : "top" }, { transformOrigin: el.closest(`.others[data-row="bottom"]`) ? "bottom" : "top" }], line);
    come(el.firstElementChild!, 110);
  }
}

/** Another point of the same topic: rows that have to make room go to their new place, and those that
    open come once that one is in its place. */
export function makeRoom(change: () => void): void {
  const rows = () => new Map([...document.querySelectorAll<HTMLElement>(".points__row")].map((row) => [row.querySelector(".point")!.getAttribute("href")!, row]));
  const was = new Map([...rows()].map(([key, row]) => [key, row.getBoundingClientRect().top]));
  change();
  for (const [key, row] of rows()) {
    const from = was.get(key);
    const by = from === undefined ? 0 : from - row.getBoundingClientRect().top;
    if (from === undefined) row.animate([{ opacity: 0, translate: "0 -6px" }, {}], { duration: 200, delay: 120, easing: SETTLE, fill: "backwards" });
    else if (Math.abs(by) > 0.5) row.animate([{ translate: `0 ${by}px` }, {}], { duration: 260, easing: SETTLE });
  }
}
