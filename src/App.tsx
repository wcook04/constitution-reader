import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Changes } from "./map/Changes";
import { MapPage } from "./map/MapPage";
import { levelName } from "./map/names";
import { ReadPage } from "./read/ReadPage";
import { pageName, useRoute } from "./router";
import { SearchPalette } from "./SearchPalette";
import { TopBar } from "./TopBar";
import { loadTour } from "./tour/preload";
import { tour, useTour } from "./tourState";
import { AboutSheet } from "./AboutSheet";
import { TermTip } from "./glossary/TermTip";
import { TopicTip } from "./TopicTip";
import { keepFocus, pageStart } from "./kept";
import { acts } from "./keys";
import { Lost } from "./LostLine";
import { isNew } from "./way/way";
import { CHANGES, PAGE_NAME, SITE_NAME, SITE_TITLE, SKIP } from "./words";

const Tour = lazy(() => loadTour().then((m) => ({ default: m.Tour })));
const GlossaryPage = lazy(() => import("./glossary/GlossaryPage").then((m) => ({ default: m.GlossaryPage })));

export function App() {
  const route = useRoute();
  const [search, setSearch] = useState(false);
  const touring = useTour().running;
  const [about, setAbout] = useState(false);

  // Each page's layout hangs on this. It is written before a page's own effects measure or scroll.
  useLayoutEffect(() => {
    document.documentElement.dataset.view = route.view;
  }, [route.view]);

  // A page starts at its top. The two texts find their own place (ReadPage.tsx).
  const here = pageName(route);
  const last = useRef(here);
  useLayoutEffect(() => {
    if (last.current !== here && route.view !== "read" && isNew()) window.scrollTo({ top: 0, behavior: "instant" });
    last.current = here;
  }, [here, route.view]);

  // A tab, a bookmark and the browser's history name the page they lead to.
  const page = levelName(pageName(route)) ?? (route.view === "read" ? PAGE_NAME[route.edition] : route.view === "changes" ? CHANGES.title : PAGE_NAME[route.view]);
  useEffect(() => {
    document.title = here === "map" ? SITE_TITLE : `${page} | ${SITE_NAME}`;
  }, [here, page]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearch(true);
        return;
      }
      // An open sheet, a field and a control the keyboard is on keep their keys to themselves (keys.ts).
      if (!acts(event)) return;
      if (event.key === "/") {
        event.preventDefault();
        setSearch(true);
      } else if (event.key === "?") tour.start();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(keepFocus, []);

  return (
    <div className="app">
      {/* The part of the address after "#" names the page here, so this moves the focus itself: to the
          sentence in hand in the two texts, which is where they are read, and to the page anywhere else. */}
      <div id="skips">
        <a
          className="skip-link"
          href="#main"
          onClick={(event) => {
            event.preventDefault();
            (pageStart() ?? document.getElementById("main"))?.focus({ preventScroll: true });
          }}
        >
          {SKIP}
        </a>
      </div>
      <TopBar route={route} onSearch={() => setSearch(true)} onAbout={() => setAbout(true)} />
      <main id="main" tabIndex={-1}>
        <Lost route={route} />
        <Suspense fallback={<p className="app-state">Loading</p>}>
          {route.view === "read" && <ReadPage route={route} />}
          {route.view === "map" && <MapPage route={route} />}
          {route.view === "changes" && <Changes />}
          {route.view === "glossary" && <GlossaryPage route={route} />}
        </Suspense>
      </main>
      {search && <SearchPalette onClose={() => setSearch(false)} />}
      {touring && (
        <Suspense fallback={null}>
          <Tour />
        </Suspense>
      )}
      {about && <AboutSheet onClose={() => setAbout(false)} />}
      <TermTip />
      <TopicTip />
    </div>
  );
}
