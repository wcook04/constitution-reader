// A line under words is kept for a word or a short phrase. A link, or a row's heading that is
// underlined when pointed at, whose words run longer than about five words or 40 characters is
// marked `data-long`, and app.css draws no line under it in any state: its colour, weight or a
// light background says it can be followed instead. Only what is drawn changes. The link, its text
// and its address stay as they are.
//
// The mark follows the text: a link is checked when it is added to the page and when its words
// change, so every page and the notes beside the text are covered without each knowing the rule.

const LINED = "a, .textlink, .ask__text";
/** The map draws no line under any of its links, and gives each its own way of answering the pointer. */
const MAP = ".map a:not(.pane a)";
const WORDS = 5;
const CHARS = 40;

export function isLong(text: string): boolean {
  const words = text.replace(/\s+/g, " ").trim();
  return words.split(" ").length > WORDS || words.length > CHARS;
}

function check(el: Element) {
  if (el.matches(MAP)) return;
  if (isLong(el.textContent ?? "")) {
    if (!el.hasAttribute("data-long")) el.setAttribute("data-long", "");
  } else if (el.hasAttribute("data-long")) el.removeAttribute("data-long");
}

function sweep(root: Element) {
  if (root.matches(LINED)) check(root);
  for (const el of root.querySelectorAll(LINED)) check(el);
}

export function watchLongLines(root: HTMLElement = document.body): () => void {
  sweep(root);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "characterData") {
        const lined = record.target.parentElement?.closest(LINED);
        if (lined) check(lined);
        continue;
      }
      for (const node of record.addedNodes) {
        if (node instanceof Element) sweep(node);
        else if (node.parentElement) {
          const lined = node.parentElement.closest(LINED);
          if (lined) check(lined);
        }
      }
      const lined = record.target instanceof Element ? record.target.closest(LINED) : null;
      if (lined) check(lined);
    }
  });
  observer.observe(root, { subtree: true, childList: true, characterData: true });
  return () => observer.disconnect();
}
