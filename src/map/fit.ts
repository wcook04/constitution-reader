// The largest type with which everything in a box stands in the height it has. The map is one screen at
// every level, and an area with little to say would leave half of its panel empty at a size that suits
// the fullest one.

import { useLayoutEffect, useRef, type RefObject } from "react";

const SIZES = [1.24, 1.18, 1.12, 1.06, 1];
/** A tall window has room for larger type, and then for more space between things: these many times what
    they usually have. */
const TALL = [1.4, 1.32, ...SIZES];
const SPACES = [4, 3.4, 2.9, 2.5, 2.1, 1.8, 1.5, 1.25, 1];

interface Fit {
  /** The window is a tall one (phone.ts). */
  tall?: boolean;
  /** The boxes in it that everything has to stand in, where they are several. */
  each?: string;
  /** Says when what they hold has changed, for it is then measured again. */
  holds?: unknown;
  /** Not even the smallest size is small enough: the page can say less. */
  over?(): void;
  /** The box has another size, and may have room for more. */
  resized?(): void;
}

/** Writes the size on the box as `--fit`, and in a tall window the space as `--space`. What is measured
    needs a height of its own (a flex or grid share). */
export function useFit({ tall = false, each, holds, over, resized }: Fit = {}): RefObject<HTMLDivElement | null> {
  const box = useRef<HTMLDivElement>(null);
  const told = useRef({ over, resized });
  told.current = { over, resized };
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const fit = () => {
      const boxes = each ? [...node.querySelectorAll(each)] : [node];
      const largest = (name: string, sizes: readonly number[]) => sizes.some((size) => {
        node.style.setProperty(name, String(size));
        return boxes.every((part) => part.scrollHeight <= part.clientHeight);
      });
      node.style.removeProperty("--space");
      if (!largest("--fit", tall ? TALL : SIZES)) told.current.over?.();
      else if (tall) largest("--space", SPACES);
    };
    fit();
    let first = true;
    const watch = new ResizeObserver(() => {
      if (first) return void (first = false);
      told.current.resized?.();
      fit();
    });
    watch.observe(node);
    // The words are wider or narrower once their typeface is there.
    void document.fonts.ready.then(fit);
    return () => watch.disconnect();
  }, [tall, each, holds]);
  return box;
}
