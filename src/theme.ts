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

export function setScheme(next: Scheme): void {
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
