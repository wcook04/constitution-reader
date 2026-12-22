// A box that scrolls says so at its edges: where its content runs on past one, it fades out along it
// (read.css, `[data-above]` and `[data-below]`).

import { useLayoutEffect, type RefObject } from "react";

/** Marks the box with each edge its content runs on past. `key` changes when the content is another. */
export function useEdges(box: RefObject<HTMLElement | null>, key: unknown) {
  useLayoutEffect(() => {
    const body = box.current;
    if (!body) return;
    const mark = () => {
      body.toggleAttribute("data-above", body.scrollTop > 2);
      body.toggleAttribute("data-below", body.scrollHeight - body.clientHeight - body.scrollTop > 2);
    };
    mark();
    const sizes = new ResizeObserver(mark);
    for (const node of [body, ...body.children]) sizes.observe(node);
    body.addEventListener("scroll", mark, { passive: true });
    return () => {
      sizes.disconnect();
      body.removeEventListener("scroll", mark);
    };
  }, [box, key]);
}
