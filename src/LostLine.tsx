// The line at the top of a page whose address names something that is not there (lost.ts). The two
// texts say it above their title (read/ReadPage.tsx).

import { useCorpus } from "./corpus";
import { useGlossary } from "./glossary/gloss";
import { lostIn, named, type Kind } from "./lost";
import type { Route } from "./router";
import { LOST } from "./words";

export function LostLine({ kind }: { kind: Kind | null }) {
  return kind && <p className="lost" role="status">{LOST[kind]}</p>;
}

function OnGlossary({ route }: { route: Extract<Route, { view: "glossary" }> }) {
  const doc = useGlossary();
  return <LostLine kind={lostIn(route, doc ? { term: (id) => Object.hasOwn(doc, id) } : {})} />;
}
function OnMap({ route }: { route: Extract<Route, { view: "map" }> }) {
  const { area, topic, editions, passages } = useCorpus();
  return <LostLine kind={lostIn(route, { area: (id) => !!area(id), topic: (id) => !!topic(id), sentence: (id) => !!editions.full.unit(id), claim: (id) => id in passages })} />;
}

/** Only an address that names something is looked up. */
export function Lost({ route }: { route: Route }) {
  if (!named(route).length) return null;
  if (route.view === "glossary") return <OnGlossary route={route} />;
  if (route.view === "map") return <OnMap route={route} />;
  return null;
}
