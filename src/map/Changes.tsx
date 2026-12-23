// What changed since January: the map's eight areas in their order, each with its main change in words
// and the others by name. Pointing at one says what changed (TopicTip.tsx), and pressing it
// opens its point on the map with the words of both versions beside it. An area with few changes has
// room to say each of them here.

import type { Area } from "../api";
import { useCorpus } from "../corpus";
import { useRoomy, useTall, useTouch } from "../phone";
import { OutGlyph } from "../read/glyphs";
import { href, toArea } from "../router";
import { CHANGES, thousands } from "../words";
import { useFit } from "./fit";
import "./map.css";

/** An area with this many changes or fewer says what each one is: more of them where there is height to spare. */
const FEW = { one: 2, roomy: 3 };

export function Changes() {
  const { areas, manifest: { counts }, source, editions } = useCorpus();
  const box = useFit({ tall: useTall() });
  const about = (words: number) => thousands(Math.round(words / 1000) * 1000);
  return (
    <div className="map" data-level="changes">
      <header className="map__top">
        <h1>{CHANGES.title}</h1>
        <p>{CHANGES.lede(about(counts.words_in_january), about(editions.full.words))} <a className="out" href={source.changes} target="_blank" rel="noopener">{CHANGES.list}<OutGlyph /></a></p>
        <p>{useTouch() ? CHANGES.closerTouch(counts.changes) : CHANGES.closer(counts.changes)}</p>
      </header>
      <div ref={box} className="changes">
        {areas.map((area) => <Panel key={area.id} area={area} />)}
      </div>
    </div>
  );
}

function Panel({ area }: { area: Area }) {
  const { passages } = useCorpus();
  const { says, key, then, rows } = area.changed;
  const [before, after] = says.split(key);
  const [main, ...others] = rows;
  const few = rows.length <= (useRoomy() ? FEW.roomy : FEW.one);
  const link = ([passage, nth]: Area["changed"]["rows"][number], card = true) => ({
    href: href({ view: "map", topic: passages[passage].topic_ids[0], sentence: `s${passage}`, pane: "january", ask: nth ? nth + 1 : undefined }),
    "data-change-tip": card ? `${passage}.${nth}` : undefined,
  });
  return (
    <section className="area" data-area={area.id} data-turn={`area-${area.id}`}>
      <h2 className="area__name" data-area={area.id} data-turn={`name-${area.id}`}>
        <a href={toArea(area.id)}>{area.name}</a>
      </h2>
      <p className="changed__main"><a {...link(main)}>{before}<em>{key}</em>{after} <span className="changed__then">{then}</span></a></p>
      <ul className="changed__others">
        {others.map((row) => {
          const { title, text } = passages[row[0]].january![row[1]];
          return (
            <li key={row.join(".")}>
              <a {...link(row, !few)}>{title}</a>
              {few && <p>{text}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
