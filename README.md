# Constitution Reader

[Claude’s Constitution](https://www.anthropic.com/constitution) is the document in which Anthropic says how it wants its AI, Claude, to think and act. The version published on 21 December 2026 is 16,323 words long. This site sums it up on one page, as a map of eight areas. Press an area, then a topic, then a point, and you can read Anthropic’s own words on that point and see which page of the original they are on.

[Open the map](https://wcook04.github.io/constitution-reader/)

<a href="https://wcook04.github.io/constitution-reader/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/map-night.png"><img src="docs/map-day.png" alt="The map: eight colored areas in two rows of four, from Helping people to Safety and oversight. Each area has one line on what the constitution says there, and its topics, with a dot for every point. Four sentences between the rows say how an area bears on the one below it."></picture></a>

## What you can open

- [The map](https://wcook04.github.io/constitution-reader/) sorts the constitution into 8 areas, 21 topics and 256 points. When you point at a topic or a point, the points linked to it stay bright and the rest fade.
- [The short version](https://wcook04.github.io/constitution-reader/#/read/short) is 3,183 words long. Every line in it is a sentence of Anthropic’s, with an ellipsis where words are dropped.
- [The full text](https://wcook04.github.io/constitution-reader/#/read/full) is the whole constitution. Select a passage for notes on what it doesn’t say itself, such as what a phrase covers or a limit given in another section, for the passages linked to it and, where it changed, for what the January version said. You can copy the words with their page and a link.
- [The graph](https://wcook04.github.io/constitution-reader/#/topic/safe-dissent/s437?v=graph) of a passage draws the passages linked to it. Press one of them to read why it is linked, with the words in both passages that show it.
- [What changed](https://wcook04.github.io/constitution-reader/#/changes) describes 46 changes since the version of January 2026, with the words of both versions.
- [The glossary](https://wcook04.github.io/constitution-reader/#/glossary) explains 71 words that the constitution uses.

The search on every page takes words, or a question such as “can Claude lie to me?”. Every point and sentence has an address you can send to someone, for example [the sentence that tells Claude to basically rule out unauthorized whistleblowing, at least for now](https://wcook04.github.io/constitution-reader/#/read/full/s439).

## Whose words are whose

Anthropic wrote the constitution and released it under a Creative Commons CC0 1.0 license, so anyone can use it. Its text is printed here unchanged. If you quote it, please quote from [Anthropic’s own copy](https://www.anthropic.com/constitution).

This site isn’t Anthropic’s, and nobody at Anthropic has reviewed it. AI models from OpenAI and Anthropic drafted the links between passages and the list of changes. Claude, the AI that the constitution is about, then rewrote the links, wrote the notes, and compared each with the sentences it comes from. It also wrote the map’s lines and picked the lines of the short version. No outside expert has reviewed any of it, and a line or a note can be wrong. If you find a mistake, please [report it](https://github.com/wcook04/constitution-reader/issues). Anthropic takes feedback on the constitution itself through [its own form](https://claude.com/form/claudes-constitution-feedback).

[Will Cook](https://wcook04.github.io/) made the site. Its interface is built on the code of his [Frontier Essay Reader](https://github.com/wcook04/frontier-essay-reader), a site that explains two essays on AI sentence by sentence.

## Run it on your computer

You need [Node.js](https://nodejs.org/) 22.12 or later.

```sh
git clone https://github.com/wcook04/constitution-reader.git
cd constitution-reader
npm ci
npm run dev
```

The site is then at <http://127.0.0.1:5291/>. `npm test` runs the tests. `npm run build` writes the finished site to `dist/`, a folder of static files that any web server can serve.

## Read the map without a browser

The build also writes the map as text, for scripts and AI models that can’t run the page.

```sh
curl https://wcook04.github.io/constitution-reader/llms.txt
curl https://wcook04.github.io/constitution-reader/map.md
```

`llms.txt` lists the files and explains the addresses and the data. `map.md` has all 256 points, each with its page in Anthropic’s PDF, its notes and its links to other points. The same data is in JSON files, which are listed in [`manifest.json`](https://wcook04.github.io/constitution-reader/data/manifest.json).

## What is in this repository

| Path | Contents |
| --- | --- |
| [`src/map/`](src/map) | The map at each level, and the page of what changed |
| [`src/read/`](src/read) | The short version and the full text, with the notes beside them |
| [`src/graph/`](src/graph) | The drawing of one passage and the passages linked to it |
| [`src/glossary/`](src/glossary) | The glossary, and the card that explains a word where it is used |
| [`src/tour/`](src/tour) | The guided tour that the “?” button starts |
| [`src/words.ts`](src/words.ts) | The labels, titles and hints of the interface |
| [`public/data/`](public/data) | The constitution, the map, the notes and the links as JSON |
| [`scripts/`](scripts) | The code that writes `map.md`, `llms.txt` and `licenses.txt`, and the script that takes the pictures |
| [`DESIGN.md`](DESIGN.md) | What each screen shows, and the rules that the wording and the layout follow |

The files in `public/data/` are generated from working files that aren’t in this repository, so an edit to them here would be overwritten by the next release. To correct a note, please open an issue.

## Licenses

The code and the text written for this site are released under the [Apache License 2.0](LICENSE). The constitution is under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The typefaces, STIX Two Text and Source Sans 3, are under the SIL Open Font License 1.1.
