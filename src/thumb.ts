// The mark of what is chosen, in a row or a list of which one always is: it slides from the one to the
// next. The box gets its place as `--at-x`, `--at-y`, `--at-w` and `--at-h`, and `data-thumb` once it is
// known; until then what is chosen carries the mark itself. `data-thumb="moves"` after that, so that it
// never slides in from nowhere.

import { useLayoutEffect, useRef, type RefObject } from "react";

export function useThumb<T extends HTMLElement>(chosen: string, key: string): RefObject<T | null> {
  const box = useRef<T>(null);
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const place = () => {
      const on = node.querySelector<HTMLElement>(chosen);
      if (!on?.offsetWidth) return void node.removeAttribute("data-thumb");
      let [x, y] = [0, 0];
      for (let el: HTMLElement | null = on; el && el !== node; el = el.offsetParent as HTMLElement | null) [x, y] = [x + el.offsetLeft, y + el.offsetTop];
      for (const [name, value] of Object.entries({ x, y, w: on.offsetWidth, h: on.offsetHeight })) node.style.setProperty(`--at-${name}`, `${value}px`);
      if (!node.dataset.thumb) node.dataset.thumb = "set";
    };
    place();
    const moves = requestAnimationFrame(() => node.dataset.thumb && (node.dataset.thumb = "moves"));
    // A new size is not a choice: the mark is then where it belongs at once.
    let first = true;
    const watch = new ResizeObserver(() => {
      if (first) return void (first = false);
      if (node.dataset.thumb) node.dataset.thumb = "set";
      place();
      requestAnimationFrame(() => node.dataset.thumb && (node.dataset.thumb = "moves"));
    });
    watch.observe(node);
    void document.fonts.ready.then(place);
    return () => {
      cancelAnimationFrame(moves);
      watch.disconnect();
    };
  }, [chosen, key]);
  return box;
}
