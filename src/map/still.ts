// A mouse that has not moved. After a press something else lies under it, and the browser says that the
// pointer is over that, though the reader has not pointed at it. Until the mouse itself moves, nothing
// on the page answers it: `resting()` tells the code, and `data-still` on the page tells its styles.

/** A hand resting on the mouse moves it by no more than this, in pixels. */
const SLACK = 3;

let at = { x: NaN, y: NaN };
let still = false;

export const resting = (): boolean => still;

/** Called when the address changes (turn.ts). */
export function rest(): void {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  still = true;
  document.documentElement.dataset.still = "";
}

export function watchMouse(): void {
  const seen = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const { clientX: x, clientY: y, target } = event;
    if (still) {
      if (Math.hypot(x - at.x, y - at.y) <= SLACK) return;
      still = false;
      delete document.documentElement.dataset.still;
      // What lies under it was named while nothing listened, so it is named again.
      target?.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerId: event.pointerId, pointerType: "mouse", clientX: x, clientY: y }));
    }
    at = { x, y };
  };
  window.addEventListener("pointermove", seen, true);
  window.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse") at = { x: event.clientX, y: event.clientY };
  }, true);
}
