// Going closer. From one level of the map to the next the browser draws the change as one movement: the
// area that was pressed grows where it stands, over the others, which draw back into strips above and
// below it. What stands on both levels moves from its one place to the other: each area, its name, the
// topics that both show, and every dot (flight.ts). Every other word goes at once, and the next level's
// words come after their dots (arrive.ts).
//
// From one page of the site to another the first fades into the second under the bar. A phone does that
// between the levels of the map too. A reader who asked for less movement, or whose browser cannot do
// it, has the next page at once.

import { flushSync } from "react-dom";
import { phone } from "../phone";
import { pageName, type Route } from "../router";
import { dissolve, reducedMotion } from "../theme";
import { arrive, makeRoom } from "./arrive";
import { land, settled, takeOff } from "./flight";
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

/** `drawn`: the browser has already shown the reader this change, as it does for a swipe back. */
export function turn(from: Route, to: Route, change: () => void, drawn = false): void {
  rest();
  settled();
  const still = drawn || reducedMotion() || document.hidden || !!document.querySelector(".tour");
  const onMap = ({ view }: Route) => view === "map" || view === "changes";
  const plain = () => {
    land();
    change();
  };
  // The tour frames what a step is about at once, so nothing may still be moving.
  if (still) return plain();
  if (pageName(from) === pageName(to)) {
    // A phone shows every row all the time, and moves the page itself to keep the chosen one in sight.
    if (to.view !== "map" || !to.topic || phone()) return change();
    return makeRoom(() => flushSync(change));
  }
  if (!onMap(from) || !onMap(to) || phone()) {
    land();
    // The bar stays, unless the page was scrolled away from it.
    const bar = new Set(phone() ? [] : ["bar"]);
    call(bar);
    return dissolve("page", () => {
      flushSync(change);
      call(bar);
    }, () => call(new Set()));
  }
  if (!("startViewTransition" in document)) return plain();
  const [was, next] = [standing(from), standing(to)];
  const both = new Set([...was].filter((name) => next.has(name)));
  // The area that opens is over the others; going back up, the one that closes.
  const first = areaOf(to) ?? areaOf(from);
  call(both, first);
  // The browser draws the movement outside the map, where the map's own measures don't reach.
  const map = document.querySelector(".map");
  const corner = map && getComputedStyle(map).getPropertyValue("--corner");
  const flight = takeOff();
  dissolve("map", () => {
    flushSync(change);
    call(both, first);
    arrive(both, flight.plan());
  }, () => {
    call(new Set());
    document.documentElement.style.removeProperty("--turn-corner");
  }, flight.go);
  if (corner) document.documentElement.style.setProperty("--turn-corner", corner);
}
