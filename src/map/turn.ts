// Going closer. From one level of the map to the next the browser draws the change as one movement:
// the area that was pressed grows where it stands, over the others, which draw back into strips above
// and below it. What stands on both levels moves from its one place to the other: each area, its name,
// and the topics that both show. Every other word goes before the next level's words come (map.css).
//
// There is no movement on a phone, for a reader who asked for less of it, or in a browser that cannot
// do it: the next level is then simply there.

import { flushSync } from "react-dom";
import { phone } from "../phone";
import { pageName, type Route } from "../router";
import { reducedMotion } from "../theme";
import { areaOf, standing } from "./names";
import { rest } from "./still";

/** What is on the page gives its name to the browser for as long as the change lasts: `data-turn`, with
    what comes before the dash as its kind. */
function call(moving: ReadonlySet<string>, first?: string): void {
  for (const part of document.querySelectorAll<HTMLElement>("[data-turn]")) {
    const name = part.dataset.turn!;
    const on = moving.has(name);
    const [kind, ...id] = name.split("-");
    part.style.setProperty("view-transition-name", on ? name : "");
    part.style.setProperty("view-transition-class", !on ? "" : kind === "topic" || id.join("-") === first ? `${kind} first` : kind);
  }
}

let latest: ViewTransition | undefined;

export function turn(from: Route, to: Route, change: () => void): void {
  rest();
  const drawn = ({ view }: Route) => view === "map" || view === "changes";
  const moves = drawn(from) && drawn(to) && pageName(from) !== pageName(to);
  // The tour frames what a step is about at once, so nothing may still be moving.
  if (!moves || phone() || reducedMotion() || document.hidden || document.querySelector(".tour") || !("startViewTransition" in document)) return change();
  const [was, next] = [standing(from), standing(to)];
  const both = new Set([...was].filter((name) => next.has(name)));
  // The area that opens is over the others; going back up, the one that closes.
  const first = areaOf(to) ?? areaOf(from);
  call(both, first);
  // The browser draws the movement outside the map, where the map's own measures don't reach.
  const map = document.querySelector(".map");
  if (map) document.documentElement.style.setProperty("--turn-corner", getComputedStyle(map).getPropertyValue("--corner"));
  const going = document.startViewTransition(() => {
    flushSync(change);
    call(both, first);
  });
  latest = going;
  // A second press ends the first movement early, which the browser reports as an error.
  const quiet = () => undefined;
  going.ready.catch(quiet);
  going.updateCallbackDone.catch(quiet);
  going.finished.catch(quiet).finally(() => {
    if (latest !== going) return;
    call(new Set());
    document.documentElement.style.removeProperty("--turn-corner");
  });
}
