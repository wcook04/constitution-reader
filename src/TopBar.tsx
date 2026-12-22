// One line across the top: Will Cook's plait and name (his home page), a short rule and the site's
// name; then the map, the short version, the full text and what changed as one switch, whose first
// three keep the reader's place; then search and a "More" menu with the glossary, what the site is and
// the reading library. At the end: the "?" that starts the guided tour, and the scheme.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useCorpus } from "./corpus";
import { href, TO_CHANGES, TO_MAP, toTopic, type Route } from "./router";
import { ABOUT, CHANGES, HOW_TO, PAGE_NAME, READING, SEARCH, SITE_NAME, VIEWS } from "./words";
import { setScheme, useScheme } from "./theme";
import { useThumb } from "./thumb";
import { usePeer, useWords } from "./read/place";
import { SiteMark } from "./SiteMark";
import { tour, useTour } from "./tourState";
import { warmTour } from "./tour/preload";
import { swallowTap, usePhone } from "./phone";
import { useLayer } from "./way/layers";
import { WayBack } from "./way/WayBack";

/** Will Cook's home page and his reading library, as every one of his reader sites links them. */
const HOME = "https://wcook04.github.io/";
const LIBRARY = "https://wcook04.github.io/library/";

const Chevron = () => (
  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
    <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The menu's items in sight: some are there only where the bar has no room for them. */
const itemsIn = (menu: HTMLElement | null) => [...(menu?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])].filter((item) => item.getClientRects().length);

/**
 * The menu at the end of the bar. Closed, it reads "More", or the name of the page of its own that is
 * open. It is placed from its button's box and fixed to the window, so it opens whole even where the
 * bar scrolls sideways on a phone.
 */
function More({ route, onSearch, onAbout }: { route: Route; onSearch(): void; onAbout(): void }) {
  const [open, setOpen] = useState(false);
  const small = usePhone();
  const scheme = useScheme();
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useLayer(open, () => setOpen(false), { modal: true });
  const here = route.view === "glossary";

  useLayoutEffect(() => {
    if (!open || !button.current || !menu.current) return;
    const box = button.current.getBoundingClientRect();
    setAt({ top: Math.round(box.bottom + 6), left: Math.round(Math.max(8, Math.min(box.left, window.innerWidth - menu.current.offsetWidth - 8))) });
  }, [open]);
  // Only a menu in sight can take the focus, and it is in sight once it has its place.
  useLayoutEffect(() => {
    if (open && at) itemsIn(menu.current)[0]?.focus({ preventScroll: true });
  }, [open, at]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const outside = (event: PointerEvent) => {
      if (menu.current?.contains(event.target as Node) || button.current?.contains(event.target as Node)) return;
      close();
      // The tour's own card goes on with the tour.
      if (event.pointerType === "touch" && !(event.target as Element).closest?.(".tour, .tour-dim")) swallowTap();
    };
    const key = (event: KeyboardEvent) => {
      const items = itemsIn(menu.current);
      const index = items.indexOf(document.activeElement as HTMLElement);
      if (event.key === "Escape") {
        close();
        button.current?.focus();
      } else if (event.key === "ArrowDown") items[(index + 1) % items.length]?.focus();
      else if (event.key === "ArrowUp") items[(index - 1 + items.length) % items.length]?.focus();
      else if (event.key === "Tab") return close();
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", key, true);
    window.addEventListener("hashchange", close);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("hashchange", close);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  // The button takes the focus back first, so the sheet that opens returns it there when it closes.
  const run = (action: () => void) => () => {
    button.current?.focus({ preventScroll: true });
    setOpen(false);
    action();
  };
  return (
    <>
      <button ref={button} type="button" className="topbar__view topbar__more" aria-haspopup="menu" aria-expanded={open} data-here={here ? "" : undefined} title="The glossary, and what this site is" onClick={() => setOpen(!open)}>
        {here ? PAGE_NAME.glossary : "More"}
        <Chevron />
      </button>
      {open && (
        <div ref={menu} className="topbar-menu" role="menu" aria-label="More" style={at ? { top: at.top, left: at.left } : { visibility: "hidden" }}>
          {/* Where the bar has no room for the fourth view on its switch. */}
          <a role="menuitem" className="topbar-menu__item topbar-menu__item--changes" href={TO_CHANGES} aria-current={route.view === "changes" ? "page" : undefined} onClick={() => setOpen(false)}>
            <span className="topbar-menu__label">{CHANGES.title}</span>
            <span className="topbar-menu__says">{CHANGES.says}</span>
          </a>
          <a role="menuitem" className="topbar-menu__item" href={href({ view: "glossary" })} aria-current={here ? "page" : undefined} onClick={() => setOpen(false)}>
            <span className="topbar-menu__label">{PAGE_NAME.glossary}</span>
            <span className="topbar-menu__says">{ABOUT.glossary}</span>
          </a>
          <button type="button" role="menuitem" className="topbar-menu__item topbar-menu__item--search" onClick={run(onSearch)} aria-keyshortcuts="/">
            <span className="topbar-menu__label">{SEARCH.name}</span>
          </button>
          <button type="button" role="menuitem" className="topbar-menu__item" onClick={run(onAbout)}>
            <span className="topbar-menu__label">{ABOUT.title}</span>
            <span className="topbar-menu__says">{ABOUT.says}</span>
          </button>
          {/* A phone's bar has no room for the two buttons that do this elsewhere. */}
          {small && (
            <>
              <button type="button" role="menuitem" className="topbar-menu__item" onClick={run(tour.start)}>
                <span className="topbar-menu__label">{HOW_TO}</span>
              </button>
              <button type="button" role="menuitem" className="topbar-menu__item" onClick={run(() => setScheme(scheme === "dark" ? "light" : "dark"))}>
                <span className="topbar-menu__label">{scheme === "dark" ? "Light mode" : "Dark mode"}</span>
              </button>
            </>
          )}
          <a role="menuitem" className="topbar-menu__item" href={LIBRARY} onClick={() => setOpen(false)}>
            <span className="topbar-menu__label">Reading library</span>
            <span className="topbar-menu__says">Will Cook’s readers for other papers and essays</span>
          </a>
        </div>
      )}
    </>
  );
}

export function TopBar({ route, onSearch, onAbout }: { route: Route; onSearch(): void; onAbout(): void }) {
  const corpus = useCorpus();
  const scheme = useScheme();
  const matching = usePeer();
  const words = useWords();
  const { done, running: touring } = useTour();
  // Pointer on the "?" or focus there: fetch everything the tour shows, so no step waits to load.
  const warm = () => warmTour(corpus.manifest);
  // Every way from one view to another keeps the place: from the words in hand in a text to their point
  // on the map, and from a point, a topic or an area to the words it stands on.
  const { full } = corpus.editions;
  const inHand = route.view === "read" ? words : null;
  const point = inHand && corpus.onMap(inHand);
  const mapped = route.view !== "map" ? undefined
    : route.topic ? (route.sentence ? full.unit(route.sentence) : corpus.topic(route.topic) && `s${corpus.topic(route.topic).groups[0][0]}`)
    : route.area ? corpus.area(route.area)?.from[0] : undefined;
  const text = href({ view: "read", edition: "full", sentence: route.view === "map" ? mapped : route.view === "read" && route.edition === "short" ? matching ?? undefined : undefined, pane: route.view === "map" || route.view === "read" ? route.pane : "notes" });
  const short = href({ view: "read", edition: "short", sentence: route.view === "map" ? (mapped && corpus.near(mapped)) || undefined : route.view === "read" && route.edition === "full" ? matching ?? undefined : undefined, pane: "notes" });
  const whole = route.view === "map" && !route.area && !route.topic;
  const texts = [["short", short], ["full", text]] as const;
  const views = useThumb<HTMLElement>("[aria-current]", route.view === "read" ? route.edition : route.view);
  return (
    <header className="topbar" data-turn="bar">
      <span className="fam-lockup">
        <a className="fam-lockup__home topbar__owner" href={HOME} rel="author" aria-label="Will Cook, home page" title="All of Will Cook’s projects and videos">
          <img src={`${import.meta.env.BASE_URL}plectis.svg`} alt="" width={24} height={24} />
          <span className="fam-lockup__owner" translate="no">Will Cook</span>
        </a>
        <span className="fam-lockup__rule topbar__rule" aria-hidden="true" />
        <a className="fam-lockup__site topbar__mark" href={TO_MAP} translate="no" aria-label={SITE_NAME}>
          <SiteMark />
          <span className="fam-lockup__name topbar__name">{SITE_NAME}</span>
        </a>
      </span>
      <nav ref={views} className="essay-switch" aria-label={VIEWS.label}>
        {whole ? (
          <span className="essay-switch__option" aria-current="page" title={VIEWS.map}>{PAGE_NAME.map}</span>
        ) : (
          <a className="essay-switch__option" aria-current={route.view === "map" ? "page" : undefined} title={point ? READING.toMap : VIEWS.map} href={point ? toTopic(point.topic, point.point) : TO_MAP}>{PAGE_NAME.map}</a>
        )}
        {texts.map(([edition, to]) =>
          route.view === "read" && route.edition === edition ? (
            <span key={edition} className="essay-switch__option" aria-current="page" title={VIEWS[edition]}>{PAGE_NAME[edition]}</span>
          ) : (
            <a key={edition} className="essay-switch__option" title={mapped || (inHand && matching) ? READING.crossTip[edition] : VIEWS[edition]} href={to}>{PAGE_NAME[edition]}</a>
          ))}
        {route.view === "changes" ? (
          <span className="essay-switch__option essay-switch__option--changes" aria-current="page" title={VIEWS.changes}>{PAGE_NAME.changes}</span>
        ) : (
          <a className="essay-switch__option essay-switch__option--changes" title={VIEWS.changes} href={TO_CHANGES}>{PAGE_NAME.changes}</a>
        )}
      </nav>
      <nav className="topbar__views" aria-label="More on this site">
        <button type="button" className="topbar__view topbar__search" onClick={onSearch} title={SEARCH.prompt} aria-keyshortcuts="/">{SEARCH.name}</button>
        <More route={route} onSearch={onSearch} onAbout={onAbout} />
      </nav>
      {/* After the rest, so it never moves them. */}
      {!touring && <WayBack route={route} />}
      <div className="topbar__tools">
        {/* Until this browser has been through the tour its button stands out; afterwards it is one quiet mark. */}
        <button type="button" className="control control--plain topbar__tour" data-new={done ? undefined : ""} onClick={tour.start} onPointerEnter={warm} onFocus={warm} aria-label={`${HOW_TO}: a short tour`} title={`${HOW_TO}: a short tour (?)`} aria-keyshortcuts="?">
          <svg width="21" height="21" viewBox="0 0 16 16" aria-hidden="true">
            <g fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="8" cy="8" r="6.6" />
              <path d="M6.2 6.4a1.85 1.85 0 1 1 2.75 1.6c-.6.36-.95.72-.95 1.35" />
            </g>
            <circle cx="8" cy="11.45" r="0.8" fill="currentColor" />
          </svg>
        </button>
        <button
          type="button"
          className="control control--plain"
          onClick={() => setScheme(scheme === "dark" ? "light" : "dark")}
          aria-label={scheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={scheme === "dark" ? "Light mode" : "Dark mode"}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            {scheme === "dark" ? (
              <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
                <circle cx="8" cy="8" r="3" />
                <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1" />
              </g>
            ) : (
              <path d="M13 9.6A5.6 5.6 0 0 1 6.4 3a5.6 5.6 0 1 0 6.6 6.6z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            )}
          </svg>
        </button>
      </div>
    </header>
  );
}
