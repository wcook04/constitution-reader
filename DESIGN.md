# What each screen shows, and the rules it follows

Constitution Reader is made for someone who has heard of Claude’s Constitution and has a few minutes. On one screen they see what the whole document covers. From there they can reach Anthropic’s exact words on anything that catches their eye. This file describes the screens and the rules behind them. If you change a screen or a rule, change this file too.

## From the whole document to one sentence

Each level fits in the window, and each has an address of its own.

| Level | Address | On the screen |
| --- | --- | --- |
| The whole map | `#/` | 8 areas, 21 topics, and a dot for each of the 256 points |
| An area | `#/area/harm` | Its topics side by side, with their points in words |
| A topic | `#/topic/hard-constraints/s477` | Its points, and Anthropic’s words for the chosen one |
| The full text | `#/read/full/s477` | The passage where it stands, with notes beside it |

`s477` is the number of the passage’s first sentence, counted through the constitution. An address in the full text can name any other sentence too, and then that sentence alone is marked.

### The whole map

The areas stand in two rows of four. Each has its own color, its name, one line on what the constitution says there, and its topics. The larger dots beside a topic are its main points, and the small dots after each are the points under it.

A line joins each area to the one below it, with a sentence on where the two meet. Pressing the sentence opens the passage it comes from.

Pointing at a topic or a dot puts its own line where the area’s line stood, and only the points linked to it stay bright. The nearest dots answer first. Nothing on the page changes its place or is covered. In a tall window each topic has its line under its name from the start.

### An area

The open area takes the middle of the screen. The other seven stay above and below it, each with one sentence on how it bears on the open one.

A topic with eight points or fewer has all of them in words. A larger topic has only its main points in words, each after its row of dots, and a card with the point’s words opens over a small dot when you point at it. The seven hard constraints have short names after their dots, because many readers open this page to find out what they are. In a tall window every point is in words if they fit.

### A topic

The points are in words, one to a line, with their pages. Beside them is Anthropic’s text for the chosen point, where it stands, notes on what it doesn’t say itself, and the points linked to it. The first main point is chosen until the reader presses another.

The row under Anthropic’s text, with its page, the way to the full text, the PDF and Copy, is never half hidden at the foot of the panel. Where it would be, the text is set up to 12 percent smaller, and never under 16 px.

A dot with a ring is a point linked to the chosen one. It can be on this list, or beside the name of another topic or area. The Graph tab draws the same links. The January version tab is there when the passage has changed since then.

### The graph

The Graph tab draws one passage and the passages linked to it, on the map and beside the text. On the line between two cards stands a word such as “but” or “because”, so that the first card, the word and the second card read as one sentence.

One link is always open, at first the strongest. Under its word is the reason for the link, with a line that says whether the constitution makes it or this site does. Its card has Anthropic’s words from the linked passage, and in both passages the words that show the link are marked. Pressing another card opens that link where it stands and closes the one before. “Go to this passage” makes the linked passage the chosen one.

The drawing takes the whole tab, in the largest type that fits, and keeps its height while links are opened and closed. Where even the smallest type is too large, the tab scrolls.

### The text

One passage of the full text, or one line of the short version, is lit, and the notes are about those words. The notes follow the reader’s scrolling until the reader selects a passage, and then they stay on it. The contents column shows the section and topic of the lit words, and opens when the reader reaches for it.

The notes never say again what the lit words say. The reader has just read them, so the pane has no name for the passage, no quotation of it and no summary of it. Each of the one to three notes has a short heading and is open. After it stand the pages, the version or the publication it comes from. The linked passages follow by name, except those that a note has cited. The graph has the reason for every link. Where the notes leave enough of a large window empty, the links are drawn there, as on the Graph tab, and not listed.

Pressing the selected passage again selects the one sentence that was pressed. In the margin beside the selected words are the way to the same words in the other version, where it has them, a link to their page of Anthropic’s PDF, and a button that copies them with that page and a link. In a narrow window the PDF link and the copy button are the last line of the notes.

The text has one more mark, over the words that something else is about: the sentences a note comes from while the reader points at it, the words that show the open link, or the sentence that the address names. Only one of the three is marked at a time.

### The other pages

“What changed” has the same eight areas in the same places. Each has its main change since January in words, and the others by name. An area with only a few changes says more about each. Above them stands what Anthropic says about the text it cut, with a link to its own list of changes. The January version tab of a passage gives what changed, what that list says about it, January’s words and December’s.

The glossary lists the words the site explains. The same explanations open over those words wherever they are used.

The search looks through Anthropic’s words, the site’s names and notes, and other names that readers use for the same things, such as “uplift”. Passages with the words looked for come before those that are only on the subject. Three letters or fewer find whole words only.

The tour is six steps on the real pages, from an area to a sentence of the full text.

## Whose words are whose

- Anthropic’s text is printed exactly. Where words are cut from a sentence there is an ellipsis.
- Anthropic’s words have their page in the original beside them, and are in quotation marks, in the text itself, or under a tab named for them.
- A line that sums up an area or a topic has every page that it comes from beside it (“pp. 17, 34”), and each number opens the full text there.
- A link that Anthropic makes in its text is drawn as a whole line. A link that this site makes is dashed.
- The site says what the constitution says. It does not say whether Claude behaves that way, or whether Anthropic is right.

## Wording

- Write for a reader who has never opened the constitution and does not work in AI.
- Name who does what: Claude, Anthropic, an operator, a user. Use “it” or “they” only when one reading is possible.
- Keep the words that limit a claim, such as “basically never”, “generally”, “by default” and “for now”.
- Where there is room for one line, say the part of the constitution that a newcomer is most likely to question or be surprised by.
- A passage has one name everywhere on the site, a sentence of at most 80 characters. Only the seven hard constraints have a short name as well, on the page of their area.
- A note tells a reader who has just read the passage something the passage doesn’t say: what one of its phrases covers, a limit or an example given elsewhere, what January said, or a published fact. To check one, cover it and read the passage. If the passage would have been enough to write it, take it out.
- A note has a source outside its passage, and the site’s data can’t be built with one that hasn’t. It has 45 words at most, under a heading that names its subject or asks what a reader would ask. A passage has three notes at most.
- A link needs words in both passages that show it. Its word joins the two names into a sentence whichever of them is read first, and its reason is true either way round. A passage has five links at most, and the list of hard constraints has more.
- Every name, note and link is kept with the sentences it comes from. Someone who didn’t write it compares it with them.
- A control, a page and a kind of thing have one name everywhere. The names are in `src/words.ts`.
- The site’s own text has American spelling, as the constitution does, and no dashes between clauses.

## Color and type

- An area has one color on every page: its panel and name on the map, its topics’ dots, and the band beside its passages in the full text.
- Amber marks what the reader has chosen, and nothing else is amber. Blue marks a link that crosses between the short version and the full text.
- The serif is for Anthropic’s words, for headings, and for the lines of the map that are read as sentences. The sans is for names, notes and controls.
- Text a reader needs is at least 13 px and has a contrast of at least 4.5:1, by day and at night.
- A name or a heading that needs a second line has lines of about the same length, so that no word stands alone. A mark drawn before the words stands outside their box, or Safari doesn’t even out the lines.
- A dot with a ring round it is a passage linked to the one that is shown. The ring is the dot’s border, for Safari gives a round outline corners, and its sizes are whole pixels, for a small circle of any other size comes out oval.
- `src/styles/tokens.css` has the values. The colors of the areas come with the data.

## Links, keys and movement

- Pointing at something explains it. Pressing it opens it. Escape closes what was opened last, and then goes up a level.
- A link inside the site leaves a “Back to” button in the top bar. It returns to the page and the height where the link was pressed.
- `←` and `→` go to the previous or next point of the map or passage of the text, `1` to `3` change the tab, `/` opens the search and `?` starts the tour. A switch in About this site turns the single keys off. A key held down takes a step every 110 ms, so that each passage can be seen on the way, and because Safari refuses more than a hundred changes of address in ten seconds (`tooSoon` in `src/keys.ts`).
- What the reader has reached with the keyboard has an outline. For a passage of the text the outline is round the bar beside it, because one round every line makes the words hard to read.
- One turn of the mouse wheel over an area or a topic opens it, and one the other way goes back. It does this only where the page itself has nothing to scroll, and never over words or a drawing that scroll: there the wheel only scrolls, even once it has reached their end.
- From one level of the map to the next, what stands on both moves to its new place in 560 ms: each area, its name, the topics and every dot. A dot is the same point on every level, so it goes to the sentence it stands for, and the sentence comes after it (`map/flight.ts`, `map/arrive.ts`).
- On the first sight of the whole map in a visit, the dots stand in one row, in the constitution’s order, and then go to their topics. It takes under two seconds, the words can be read all the while, and going anywhere ends it. Nothing else moves by itself.
- The mark of what is chosen slides to the next choice, in the bar, the tabs and the list of points (`thumb.ts`).
- Between the map, the texts and “What changed”, the first page goes before the second comes. A phone does that between the levels of the map too, and its notes come up from the foot of the screen. Day and night fade into each other.
- Nothing moves when the reader’s system asks for less motion, or while the tour changes the page.
- Only a word or a short phrase is underlined. A longer link is known by its color or its background.
- A panel that scrolls fades out at an edge where words are cut off, and only there (`read/edges.ts`).

## Windows and phones

The map is measured in one unit, `--u` in `src/map/map.css`, which grows until the window’s width or height is used up. A laptop and a large monitor therefore show the same map, filled. An area’s page and “What changed” are set in the largest type that fits, each row as tall as its sentences (`map/fit.ts`). A tall window gives them more space between lines, and a low one less, before anything is left out. In a small window the unit stops shrinking and the page scrolls. The areas then stand two to a row, each above the one it is joined to, and on a phone one under another.

In a narrow window Anthropic’s words and the notes come up over the foot of the page, and can be closed. The menu opens over them. On a phone everything to press is at least 44 px high, and Back closes what was opened last before it leaves the page.

## Before a change is published

1. Run `npm test` and `npm run build`.
2. Look at the map, every area, one topic, one graph, the full text and “What changed” at 1440 × 790, 1920 × 953 and 2560 × 1313, and on a phone at 390 × 844. Do it by day and at night, in Chrome and in Safari. If a movement changed, film it and look at single frames: no words over other words, no dot outside its panel, no empty panel.
3. No word may be cut off, overlap another or run out of its panel, and each level of the map must fit in the three larger windows without scrolling.
4. Press what you changed, then go back by the button, by Escape and by the browser’s Back.
5. If the map looks different, take the pictures again with `scripts/pictures.mjs`.
