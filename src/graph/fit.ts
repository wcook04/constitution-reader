// The drawing fills its pane. Before it is painted, this finds the largest type at which any one of its links
// can be open in that height, and how much of each passage there is room for: the whole of it, or only the
// words that the link quotes. While its links are opened and closed the drawing then keeps its height and its
// type. Where the smallest type is still too large, the pane scrolls.

/** The sizes of type, the smallest first (link-graph.css, `--size`): few, so that passages seldom differ. The
    smallest is there twice, and the first time the cards of a wide pane also stand closer (`data-close`). */
const SIZES = [0, 0, 1 / 3, 2 / 3, 1];
const CLOSE = 0;
/** The smallest in which a card has the whole of its passage. */
const WHOLE = 2;

/** With one link open: the height the drawing needs and that of its first card, and where the link's row
    begins and ends. */
export interface Place {
  tall: number;
  home: number;
  top: number;
  end: number;
}

const height = (el: Element) => el.getBoundingClientRect().height;
const total = (heights: readonly number[]) => heights.reduce((sum, each) => sum + each, 0);
/** What an element adds round its children. */
function round(el: Element): number {
  const { paddingTop, paddingBottom, borderTopWidth, borderBottomWidth } = getComputedStyle(el);
  return total([paddingTop, paddingBottom, borderTopWidth, borderBottomWidth].map(parseFloat));
}

/** The heights of the words on a card: of the whole passage, and of what each link quotes from it. The words
    that do not show are laid out all the same. */
interface Words {
  whole: number;
  quoted: number[];
}
const words = (card: Element): Words => ({
  whole: total([...card.querySelectorAll(".links__all")].map(height)),
  quoted: [...card.querySelectorAll(".links__quoted > p")].map(height),
});

/** Every height that matters, at the size of type that is set. */
function measure(stage: HTMLElement) {
  const home = stage.querySelector<HTMLElement>(".links__home")!;
  const rows = stage.querySelector<HTMLElement>(".links__rows")!;
  const links = [...rows.children].map((link) => {
    const part = (name: string) => height(link.querySelector(name)!);
    const why = link.querySelector(".link__why")!;
    return { line: part(".link__line"), title: part(".link__title"), go: part(".link__go"), why: total([...why.children].map(height)) + round(why), words: words(link) };
  });
  const word = rows.querySelector(".link__word")!.getBoundingClientRect();
  return {
    round: round(stage),
    /** The passage in hand stands at the left of its links, not over them (link-graph.css). */
    beside: getComputedStyle(stage).display === "grid",
    gap: parseFloat(getComputedStyle(rows).rowGap) || 0,
    /** How far down its row a line stands. */
    level: (word.top + word.bottom) / 2 - rows.getBoundingClientRect().top,
    home: { title: height(home.querySelector("h2")!) + round(home), words: words(home) },
    links,
  };
}
type Measured = ReturnType<typeof measure>;

/** Whether a card has the whole passage: the one in hand, and each of the linked ones. */
interface Cut {
  home: boolean;
  links: readonly boolean[];
}

/** What the drawing needs in a pane of this height when one of its links is open, and where that link's row stands. */
function place({ round, beside, gap, level, home, links }: Measured, cut: Cut, open: number, room: number): Place {
  const first = home.title + (cut.home ? home.words.whole : home.words.quoted[open] ?? 0);
  const { line, title, why, go, words } = links[open];
  const body = (cut.links[open] ? words.whole : words.quoted[0]) + go;
  const row = beside ? Math.max(title + body, line + why) : line + why + title + body;
  const closed = links.map((link) => (beside ? link.title : link.line + link.title) + gap);
  const above = total(closed.slice(0, open));
  const below = total(closed.slice(open + 1));
  const top = (beside ? 0 : first) + above;
  const tall = Math.ceil(Math.max(beside ? first : 0, top + row + below) + round);
  const inside = Math.max(tall, room) - round;
  return { tall, home: beside ? clear(first) : first, top, end: top + row };

  /** Beside a single link the first card, where it has words, is as tall as the linked one. Beside several it ends clear of their
      lines: one that would meet its lower edge leaves its side instead. */
  function clear(end: number): number {
    if (links.length === 1) return home.words.whole ? inside : end;
    let at = 0;
    links.forEach((_, index) => {
      const start = index > open ? inside - total(closed.slice(index)) + gap : at;
      at += closed[index];
      const from = start + level;
      if (end > from - 2 * level && end < from + level) end = from + level;
    });
    return Math.min(end, inside);
  }
}

/** Lays the drawing out, and says for each of its links what it needs while that link is open. */
export function fitLinks(box: HTMLElement): Place[] {
  const stage = box.firstElementChild as HTMLElement;
  const room = box.clientHeight;
  if (!room) return [];
  const known: Measured[] = [];
  const set = (size: number) => {
    stage.style.setProperty("--size", String(SIZES[size]));
    stage.toggleAttribute("data-close", size === CLOSE);
  };
  const at = (size: number): Measured => {
    if (known[size]) return known[size];
    set(size);
    return (known[size] = measure(stage));
  };
  const places = (size: number, cut: Cut) => at(size).links.map((_, open) => place(at(size), cut, open, room));
  const fits = (size: number, cut: Cut) => places(size, cut).every(({ tall }) => tall <= room);
  const count = stage.querySelectorAll(".link").length;
  const cut = (home: boolean, links: boolean): Cut => ({ home, links: Array.from({ length: count }, () => links) });
  /** The largest type at which it fits, no smaller than `least`. */
  const largest = (least: number, wanted: Cut) => {
    for (let size = SIZES.length - 1; size >= least; size -= 1) if (fits(size, wanted)) return size;
    return null;
  };
  // Whole passages first, though not in the smallest type. Then whatever still has room at that size. Under the
  // first card a list that has to scroll all the same is not made small for it.
  const size = largest(WHOLE, cut(true, true)) ?? largest(WHOLE, cut(true, false)) ?? largest(CLOSE, cut(false, false)) ?? (at(CLOSE).beside ? CLOSE : WHOLE);
  const home = fits(size, cut(true, false));
  const drawn: Cut = { home, links: places(size, cut(home, true)).map(({ tall }) => tall <= room) };

  set(size);
  const show = (card: Element, whole: boolean) => card.querySelector(".links__said")?.toggleAttribute("data-whole", whole);
  show(stage.querySelector(".links__home")!, drawn.home);
  stage.querySelectorAll<HTMLElement>(".link").forEach((link, index) => {
    show(link, drawn.links[index]);
    link.style.setProperty("--why", `${at(size).links[index].why}px`);
  });
  return places(size, drawn);
}
