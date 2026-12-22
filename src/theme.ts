// Day and night schemes, after the Library reader's app/theme.ts: a stored choice is kept only
// when it differs from the system's, so choosing the system's own scheme follows the system again.

import { useSyncExternalStore } from "react";

export type Scheme = "light" | "dark";
const KEY = "constitution-theme";

const systemScheme = (): Scheme => (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

export function currentScheme(): Scheme {
  const forced = document.documentElement.getAttribute("data-theme");
  return forced === "light" || forced === "dark" ? forced : systemScheme();
}

let latest: ViewTransition | undefined;

/**
 * One state of the page drawn into the next by the browser. `kind` is on the page while it lasts, for
 * the styles that say how (map/map.css, styles/base.css). `ready` runs when the movement begins, and
 * `after` when it is over, unless another has begun by then.
 */
export function dissolve(kind: "map" | "page" | "scheme", change: () => void, after?: () => void, ready?: () => unknown): void {
  const root = document.documentElement;
  if (!("startViewTransition" in document) || reducedMotion() || document.hidden) {
    change();
    ready?.();
    after?.();
    return;
  }
  root.dataset.going = kind;
  const going = document.startViewTransition(change);
  latest = going;
  // A second press ends the first movement early, which the browser reports as an error.
  const quiet = () => undefined;
  going.ready.catch(quiet).finally(() => ready?.());
  going.updateCallbackDone.catch(quiet);
  going.finished.catch(quiet).finally(() => {
    if (latest !== going) return;
    delete root.dataset.going;
    after?.();
  });
}

/** Day into night, and back, over the whole page at once. */
export const setScheme = (next: Scheme): void => (document.querySelector(".tour") ? apply(next) : dissolve("scheme", () => apply(next)));

function apply(next: Scheme): void {
  const root = document.documentElement;
  root.classList.add("no-transitions");
  try {
    if (next === systemScheme()) {
      root.removeAttribute("data-theme");
      localStorage.removeItem(KEY);
    } else {
      root.setAttribute("data-theme", next);
      localStorage.setItem(KEY, next);
    }
  } catch {
    /* storage unavailable: the choice lasts until the page closes */
  }
  document.dispatchEvent(new CustomEvent("constitution:scheme"));
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("no-transitions")));
}

function subscribe(listener: () => void): () => void {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  document.addEventListener("constitution:scheme", listener);
  media.addEventListener("change", listener);
  return () => {
    document.removeEventListener("constitution:scheme", listener);
    media.removeEventListener("change", listener);
  };
}

export const useScheme = (): Scheme => useSyncExternalStore(subscribe, currentScheme);
export const reducedMotion = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
