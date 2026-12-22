// The dots on their way. A dot stands for one point of the constitution, and it is the same dot on every
// level of the map: in a row beside its topic, before its sentence in an area, and before its line in a
// topic. So when the level changes, each goes from its one place to the other, and the words come after it
// (arrive.ts).
//
// While they move they are drawn on one canvas over the page, and the page's own dots are not seen
// (`html[data-flight]`, map.css). The canvas has a name of its own among the parts the browser moves
// (turn.ts), so it goes on being drawn while everything else is a picture.
//
// Once in a visit, on the first sight of the whole map, they also show what the map is made of: they
// stand in one row, in the order in which the constitution makes its points, and go to their topics.

import { phone } from "../phone";
import { reducedMotion } from "../theme";

interface Dot {
  x: number;
  y: number;
  r: number;
  /** How strong its colour is, from 0 to 1. */
  a: number;
  tone: string;
  area: string;
}
type Dots = Map<number, Dot>;

interface Flown {
  id: number;
  from: Dot;
  to: Dot;
  wait: number;
  time: number;
  /** How far it leaves the straight line, as a share of the way. */
  bend: number;
  /** Its area moves too, and takes it along: from the first corner to the second. */
  ride?: readonly [Corner, Corner];
}
type Corner = readonly [x: number, y: number];

/** How long one level takes to become the next; map.css has the same for the panels. */
export const TURN = 560;
/** The old words are gone, and the next can come. */
export const CLEAR = 70;
/** In each area one dot after another, and never more than so long after the first. */
const NEXT = 8;
const LAST = 150;

/** cubic-bezier(0.3, 0.7, 0.1, 1), the panels' own curve: off at once, and a long, soft stop. */
export const SETTLE = "cubic-bezier(0.3, 0.7, 0.1, 1)";
const curve = (p1: number, p2: number) => (t: number) => 3 * (1 - t) * (1 - t) * t * p1 + 3 * (1 - t) * t * t * p2 + t * t * t;
const [alongX, alongY] = [curve(0.3, 0.1), curve(0.7, 1)];
export function settle(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let [low, high] = [0, 1];
  for (let i = 0; i < 18; i++) {
    const middle = (low + high) / 2;
    if (alongX(middle) < x) low = middle;
    else high = middle;
  }
  return alongY((low + high) / 2);
}

/** Every dot that the page shows, by its point, in the page's order. */
function onPage(): Dots {
  const dots: Dots = new Map();
  const styles = getComputedStyle(document.documentElement);
  const tones = new Map<string, string>();
  const put = (id: string, el: Element, x: number, y: number, r: number, a: number) => {
    const area = el.closest<HTMLElement>("[data-area]")?.dataset.area ?? "";
    if (!r || dots.has(Number(id)) || y < -40 || y > window.innerHeight + 40) return;
    if (!tones.has(area)) tones.set(area, styles.getPropertyValue(`--tone-${area}`).trim());
    const chosen = el.matches("[aria-current]") || !!el.closest(".points__row")?.querySelector(":scope > [aria-current]");
    dots.set(Number(id), { x, y, r, a, area, tone: chosen ? styles.getPropertyValue("--lit").trim() : tones.get(area)! });
  };
  for (const el of document.querySelectorAll<HTMLElement>(".map [data-dot], .map [data-bead]")) {
    if (el.dataset.dot) {
      const circle = el.querySelector(":scope > circle:last-of-type")!;
      const box = circle.getBoundingClientRect();
      put(el.dataset.dot, el, box.left + box.width / 2, box.top + box.height / 2, box.width / 2, (circle.matches(".dots__main") ? 1 : 0.58) * ("dim" in el.dataset ? 0.2 : 1));
      continue;
    }
    // A point under a main one, in words: its dot is drawn before the row (map.css).
    const box = (el.closest(".mains__row, .points__row") ?? el).getBoundingClientRect();
    const mark = getComputedStyle(el, "::before");
    if (mark.content !== "none") put(el.dataset.bead!, el, box.left + parseFloat(mark.left), box.top + parseFloat(mark.top), parseFloat(mark.width) / 2, 0.62);
  }
  return dots;
}

let canvas: HTMLCanvasElement | null = null;
let flown: Flown[] = [];
let began = 0;
let frame = 0;
/** Which flight is the last: an earlier one that was cut short does nothing more. */
let number = 0;

/** The corner of each area that the page shows. */
const corners = (): Map<string, Corner> => new Map([...document.querySelectorAll<HTMLElement>('[data-turn^="area-"]')].map((panel) => {
  const { left, top } = panel.getBoundingClientRect();
  return [panel.dataset.turn!.slice(5), [left, top]];
}));

function where({ from, to, wait, time, bend, ride }: Flown, now: number): Dot {
  const p = settle((now - began - wait) / time);
  // How far the area is ahead of the dot: none of it when both begin together.
  const ahead = ride ? settle((now - began) / TURN) - p : 0;
  const [rx, ry] = ride ? [(ride[1][0] - ride[0][0]) * ahead, (ride[1][1] - ride[0][1]) * ahead] : [0, 0];
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const off = Math.sin(Math.PI * p) * bend;
  return { x: from.x + dx * p - dy * off + rx, y: from.y + dy * p + dx * off + ry, r: from.r + (to.r - from.r) * p, a: from.a + (to.a - from.a) * p, tone: p < 0.5 ? from.tone : to.tone, area: to.area };
}

function draw(now: number): void {
  const pen = canvas?.getContext("2d");
  if (!canvas || !pen) return;
  const scale = canvas.width / window.innerWidth;
  pen.setTransform(scale, 0, 0, scale, 0, 0);
  pen.clearRect(0, 0, window.innerWidth, window.innerHeight);
  for (const each of flown) {
    const { x, y, r, a, tone } = where(each, now);
    if (a < 0.01) continue;
    pen.globalAlpha = a;
    pen.fillStyle = tone;
    pen.beginPath();
    pen.arc(x, y, r, 0, 2 * Math.PI);
    pen.fill();
  }
}

/** The page's own dots again. */
export function land(): void {
  cancelAnimationFrame(frame);
  canvas?.remove();
  canvas = null;
  flown = [];
  began = 0;
  delete document.documentElement.dataset.flight;
  window.removeEventListener("resize", land);
  window.removeEventListener("scroll", land);
}

function lift(): void {
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.className = "flight";
    canvas.setAttribute("aria-hidden", "true");
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * scale);
    canvas.height = Math.round(window.innerHeight * scale);
    document.body.append(canvas);
    window.addEventListener("resize", land);
  }
  document.documentElement.dataset.flight = "";
}

/** `stays`: they are not at home when they arrive, and wait there for the next word. */
function go(stays = false): void {
  began = performance.now();
  const end = Math.max(0, ...flown.map(({ wait, time }) => wait + time));
  const step = () => {
    const now = performance.now();
    if (now - began >= end && !stays) return land();
    draw(now);
    if (now - began >= end) return;
    frame = requestAnimationFrame(step);
  };
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(step);
  // The page moves under them.
  window.addEventListener("scroll", land, { passive: true });
}

const still = (dot: Dot): Omit<Flown, "id"> => ({ from: dot, to: dot, wait: 0, time: 1, bend: 0 });

export interface Flight {
  /** The next level is on the page. Says after how long each dot leaves. */
  plan(): ReadonlyMap<number, number>;
  go(): unknown;
}

/** Takes the dots off the page, from wherever they are, before the level changes. */
export function takeOff(): Flight {
  const now = performance.now();
  const from: Dots = flown.length && began ? new Map(flown.map((each) => [each.id, where(each, now)])) : onPage();
  const names = new Map([...document.querySelectorAll<HTMLElement>(".other__name[data-area]")].map((name) => [name.dataset.area!, name.getBoundingClientRect()]));
  const before = corners();
  cancelAnimationFrame(frame);
  const mine = (number += 1);
  lift();
  flown = [...from].map(([id, dot]) => ({ id, ...still(dot) }));
  began = now;
  draw(now);
  return {
    plan() {
      const to = onPage();
      const waits = new Map<number, number>();
      const plan: Flown[] = [];
      // Those that go nowhere leave with the words beside them.
      for (const [id, dot] of from) if (!to.has(id)) plan.push({ id, from: dot, to: { ...dot, a: 0 }, wait: 0, time: 2 * CLEAR, bend: 0 });
      const after = corners();
      const left = new Map<string, number>();
      const ride = (area: string) => {
        const [a, b] = [before.get(area), after.get(area)];
        return a && b ? ([a, b] as const) : undefined;
      };
      // Where the open area draws together its dots have to stay in it, and so they leave with it.
      const closes = to.size > from.size;
      const open = closes ? [...from.values()][0]?.area : undefined;
      for (const [id, dot] of to) {
        const nth = left.get(dot.area) ?? 0;
        const wait = Math.min(nth * NEXT, LAST) * (dot.area === open ? 0 : closes ? 0.5 : 1);
        const was = from.get(id);
        const name = names.get(dot.area);
        if (was) {
          const far = Math.hypot(dot.x - was.x, dot.y - was.y) > 2;
          plan.push({ id, from: was, to: dot, wait: far ? wait : 0, time: TURN, bend: far && dot.area !== open ? 0.07 : 0, ride: ride(dot.area) });
          waits.set(id, wait);
          left.set(dot.area, nth + 1);
        } else if (name) {
          // Its area was a bar with a name, and the dot comes out of it.
          plan.push({ id, from: { ...dot, x: name.left + name.width / 2, y: name.top + name.height / 2, r: dot.r / 2, a: 0 }, to: dot, wait, time: TURN, bend: 0.07 });
          waits.set(id, wait);
          left.set(dot.area, nth + 1);
        } else plan.push({ id, from: { ...dot, r: dot.r / 3, a: 0 }, to: dot, wait: 150, time: 300, bend: 0 });
      }
      flown = plan;
      return waits;
    },
    go: () => mine === number && canvas && go(),
  };
}

/* ---- The first sight of the map ---- */

const KEY = "constitution-gathered";
/** The row comes from left to right, stands for a moment, and leaves in the same order. */
const COMES = 340;
const LEAVES = 560;
const LEAVING = 560;
const FALLS = 680;

let first = true;
/** Once the reader has gone anywhere, the first sight is over. */
export const settled = (): void => void (first = false);

export function gather(): (() => void) | undefined {
  const seen = !first;
  first = false;
  try {
    if (seen || sessionStorage.getItem(KEY) || phone() || reducedMotion() || document.hidden || document.querySelector(".tour")) return;
    sessionStorage.setItem(KEY, "1");
  } catch {
    return;
  }
  document.documentElement.dataset.flight = "";
  let live = true;
  // Where a dot goes depends on the width of the names, and so on their typeface.
  void Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, 700))]).then(() => {
    const top = document.querySelector(".map__top")?.getBoundingClientRect();
    const band = document.querySelector(".map .band")?.getBoundingClientRect();
    const to = onPage();
    if (!live || canvas) return;
    if (!top || !band || to.size < 100) return land();
    const row = [...to].sort(([a], [b]) => a - b);
    const pitch = band.width / row.length;
    const y = (top.bottom + band.top) / 2;
    const share = (nth: number) => nth / row.length;
    const place = (dot: Dot, nth: number): Dot => ({ ...dot, x: band.left + (nth + 0.5) * pitch, y, r: Math.min(dot.r, pitch * 0.4), a: 1 });
    lift();
    flown = row.map(([id, dot], nth) => ({ id, from: { ...place(dot, nth), a: 0 }, to: place(dot, nth), wait: share(nth) * COMES, time: 180, bend: 0 }));
    go(true);
    const leave = window.setTimeout(() => {
      if (!live || !canvas) return;
      flown = row.map(([id, dot], nth) => ({ id, from: place(dot, nth), to: dot, wait: share(nth) * LEAVING, time: FALLS, bend: 0.05 }));
      go();
    }, LEAVES);
    stop = () => window.clearTimeout(leave);
  });
  let stop = () => undefined as void;
  return () => {
    live = false;
    stop();
    if (!canvas) delete document.documentElement.dataset.flight;
  };
}
