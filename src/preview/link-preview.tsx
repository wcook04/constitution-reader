// The picture that a message shows for a link to this site, 1200 by 630: the eight areas with their names
// and lines, large enough to read when the picture is shown small. scripts/pictures.mjs photographs it.

import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/stix-two-text/400.css";
import "@fontsource/stix-two-text/500.css";
import "@fontsource-variable/source-sans-3/wght.css";
import "../styles/tokens.css";
import "../styles/base.css";
import { CorpusProvider, useCorpus } from "../corpus";
import { Says } from "../map/Whole";
import { MAP, PREVIEW, thousands } from "../words";
import "./link-preview.css";

function Card() {
  const { areas, editions } = useCorpus();
  const [ready, setReady] = useState(false);
  useEffect(() => void document.fonts.ready.then(() => setReady(true)), []);
  return (
    <main className="card" data-ready={ready ? "" : undefined}>
      <header>
        <h1>{MAP.title}</h1>
        <p>{PREVIEW.lede(thousands(Math.round(editions.full.words / 1000) * 1000))}</p>
      </header>
      {areas.map((area) => (
        <section key={area.id} data-area={area.id}>
          <h2>{area.name}</h2>
          <p><Says area={area} /></p>
        </section>
      ))}
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CorpusProvider>
      <Card />
    </CorpusProvider>
  </StrictMode>,
);
