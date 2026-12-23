// What is laid out to fill the pane is laid out again when its room changes, or its letters do.

import { useEffect, useRef, type RefObject } from "react";

/** Runs `again` when a typeface arrives after the page is drawn: words measured before it have moved. */
export function useTypefaces(again: () => void) {
  const latest = useRef(again);
  latest.current = again;
  useEffect(() => {
    const run = () => latest.current();
    document.fonts?.addEventListener("loadingdone", run);
    return () => document.fonts?.removeEventListener("loadingdone", run);
  }, []);
}

/** Runs `again` when the pane grows or shrinks by more than a line or so. */
export function useHeight(box: RefObject<HTMLElement | null>, again: () => void) {
  const latest = useRef(again);
  latest.current = again;
  useEffect(() => {
    const body = box.current?.closest<HTMLElement>(".pane__body");
    if (!body) return;
    let height = body.clientHeight;
    const observer = new ResizeObserver(() => {
      if (Math.abs(body.clientHeight - height) < 40) return;
      height = body.clientHeight;
      latest.current();
    });
    observer.observe(body);
    return () => observer.disconnect();
  }, [box]);
}
