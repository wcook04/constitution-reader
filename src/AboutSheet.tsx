// What the site is, whose words are whose, and how the notes were made. Opened from the More menu.

import { useEffect, useRef } from "react";
import { useCorpus } from "./corpus";
import { singleKeys, stayInside, useSingleKeys } from "./keys";
import { OutGlyph } from "./read/glyphs";
import { usePhone } from "./phone";
import { useLayer } from "./way/layers";
import { ABOUT, ABOUT_PHONE, PAGE_NAME, READING, thousands } from "./words";

const HOME = "https://wcook04.github.io/";
const REPO = "https://github.com/wcook04/constitution-reader";
/** Anthropic links it from the constitution’s own page. */
const FEEDBACK = "https://claude.com/form/claudes-constitution-feedback";

export function AboutSheet({ onClose }: { onClose(): void }) {
  const corpus = useCorpus();
  const { source, editions, manifest } = corpus;
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const single = useSingleKeys();
  const small = usePhone();
  useEffect(() => {
    dialog.current?.showModal();
    // The browser puts the keyboard on the first control, which is far down the sheet: it would open scrolled.
    title.current?.focus({ preventScroll: true });
    dialog.current?.scrollTo(0, 0);
  }, []);
  useLayer(true, onClose, { modal: true });
  const { counts } = manifest;
  const out = (url: string, text: string) => (
    <a className="out" href={url} target="_blank" rel="noopener">
      {text}
      <OutGlyph />
    </a>
  );
  return (
    <dialog ref={dialog} className="sheet about" onClose={onClose} onClick={(event) => event.target === dialog.current && onClose()} onKeyDown={(event) => stayInside(event, dialog.current)} aria-labelledby="about-title">
      <div className="sheet__top">
        <h2 id="about-title" ref={title} tabIndex={-1} className="sheet__title">{ABOUT.title}</h2>
        <button type="button" className={small ? "textlink sheet__close" : "control sheet__close"} onClick={onClose}>{ABOUT.close}</button>
      </div>
      <div className="about__cols">
      <div>
      <p>
        Claude’s Constitution is the document in which Anthropic says how it wants its Claude models to behave, and what it thinks Claude may be. Anthropic published this
        version on {source.date}. It is {thousands(editions.full.words)} words long. From page 39 on it explains broader views of Anthropic’s, which it says Claude doesn’t need to accept.
      </p>
      <p>
        The map sums it up in {counts.passages} points, sorted into {corpus.areas.length} areas and {Object.keys(manifest.topics).length} topics. Pressing a point shows the words it sums up. The full text is here too, with notes, and so is a short
        version of {thousands(editions.short.words)} words. “{PAGE_NAME.changes}” lists {counts.changes} changes since the version of January 2026.
      </p>
      <h3 className="about__h">Whose words are whose</h3>
      <p>
        The full text, the short version, the passages quoted on the map and the sentences from the January version are Anthropic’s, each with its page in the original. Words cut from a sentence are marked with an ellipsis. Anthropic released the text under a Creative Commons CC0 1.0
        license, so anyone can use it. Will Cook made this site. It isn’t Anthropic’s, and nobody at Anthropic has reviewed it.
      </p>
      <p>
        The rest was written for this site: the areas, topics and points on the map, the headings in the short version, the notes, the questions and answers, the {counts.links} links between passages, and the explanations of words and of changes since January. Where Anthropic makes a
        link itself, its line in the graph is whole. Where this site reads one into the text, the line is dashed.
      </p>
      </div>
      <div>
      <h3 className="about__h">How the map and the notes were made</h3>
      <p>
        AI models from OpenAI and Anthropic drafted the notes and the links from the constitution’s text, and the list of changes from its two versions. Claude, the AI that the constitution is about, then rewrote the notes and the links, and compared each with the sentences it comes from. It also wrote the
        map’s lines and picked the lines of the short version. No outside expert has reviewed any of it, and a line or a note can be wrong. If you find a mistake, <a href={`${REPO}/issues`} target="_blank" rel="noopener">report it on GitHub</a>. Anthropic takes feedback on the constitution itself through <a href={FEEDBACK} target="_blank" rel="noopener">its own form</a>.
      </p>
      <h3 className="about__h">{small ? ABOUT_PHONE.title : ABOUT.keys}</h3>
      {small ? <ul className="about__touch">{ABOUT_PHONE.does.map((each) => <li key={each}>{each}</li>)}</ul> : <ul className="about__keys">
        <li>Scroll down over an area or a topic to open it, and up to go back</li>
        <li>Press a passage to select it, and again to select one sentence of it</li>
        <li>Hover over a note to see which sentences it comes from</li>
        <li>Hover over a word with a dotted underline to read what it means</li>
        <li><kbd className="kbd">←</kbd> <kbd className="kbd">→</kbd> previous or next point, or passage of the text</li>
        <li><kbd className="kbd">Esc</kbd> close what you opened last, then go back up the map</li>
        <li><kbd className="kbd">1</kbd>–<kbd className="kbd">3</kbd> change the tab beside a point or a passage</li>
        <li><kbd className="kbd">/</kbd> search, and <kbd className="kbd">?</kbd> the tour</li>
        <li>
          <label className="about__switch">
            <input type="checkbox" role="switch" checked={single} onChange={(event) => singleKeys.set(event.target.checked)} />
            {READING.singleKeys}
          </label>
        </li>
      </ul>}
      </div>
      </div>
      <p className="about__links">
        {out(source.url, "The constitution on Anthropic’s site")}
        {out(source.pdf, "PDF")}
        {out(REPO, "The site’s code")}
        <a href={HOME}>Will Cook’s projects and videos</a>
      </p>
    </dialog>
  );
}
