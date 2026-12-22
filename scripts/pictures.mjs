// Photographs the site for the two places that show a picture of it, and writes:
//
//   public/link-preview.png                   what a message shows for a link to the site
//   docs/map-day.png and docs/map-night.png   the map, in README.md
//
// Run it again when the map changes. It needs Playwright, Chrome and the site running from source:
//
//   npm install --no-save playwright
//   npm run dev
//   node scripts/pictures.mjs http://127.0.0.1:5291

import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const address = (process.argv[2] ?? "http://127.0.0.1:5291").replace(/\/$/, "");
const file = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

/** The names of the boxes whose words don't fit in them. */
const cut = (boxes) => boxes.evaluateAll((all) =>
  all.filter((box) => box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1).map((box) => box.querySelector("h2")?.textContent));

async function take(browser, { page: path, box, ready, to, scale = 1, ...window }) {
  const page = await browser.newPage({ reducedMotion: "reduce", deviceScaleFactor: scale, ...window });
  await page.goto(`${address}/${path}`);
  await page.locator(ready).first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  const without = await cut(page.locator(box));
  if (without.length) throw new Error(`${to} has no room for: ${without.join(", ")}`);
  await page.screenshot({ path: file(to) });
  await page.close();
  console.log(to);
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  await take(browser, { page: "link-preview.html", box: ".card section", ready: ".card[data-ready]", to: "public/link-preview.png", viewport: { width: 1200, height: 630 }, colorScheme: "dark" });
  for (const [colorScheme, name] of [["light", "day"], ["dark", "night"]]) {
    await take(browser, { page: "", box: ".map .area", ready: ".map .area", to: `docs/map-${name}.png`, scale: 2, viewport: { width: 1280, height: 702 }, colorScheme });
  }
} finally {
  await browser.close();
}
