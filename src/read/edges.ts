// A box that scrolls says so at its edges: where its content runs on past one, it fades out along it
// (read.css, `[data-above]` and `[data-below]`).

import { useLayoutEffect, type RefObject } from "react";

/** How high the fade at the foot is, in rem (`--below` in read.css). */
export const FADE = 2.75;

/** Marks the box with each edge its content runs on past. `key` changes when the content is another. */
export function useEdges(box: RefObject<HTMLElement | null>, key: unknown) {
  useLayoutEffect(() => {
    const body = box.current;
    if (!body) return;
    // The content's own padding at the foot is blank: with only that left to scroll to, every line is in view.
    let blank = 0;
    const mark = () => {
      const left = body.scrollHeight - body.clientHeight - body.scrollTop;
      body.toggleAttribute("data-above", body.scrollTop > 2);
      body.toggleAttribute("data-below", left > Math.max(2, blank - 8));
    };
    const measure = () => {
      blank = parseFloat(getComputedStyle(body.lastElementChild ?? body).paddingBottom) || 0;
      mark();
    };
    measure();
    const sizes = new ResizeObserver(measure);
    for (const node of [body, ...body.children]) sizes.observe(node);
    body.addEventListener("scroll", mark, { passive: true });
    return () => {
      sizes.disconnect();
      body.removeEventListener("scroll", mark);
    };
  }, [box, key]);
}
