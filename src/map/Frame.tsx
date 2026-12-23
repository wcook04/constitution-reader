// What the levels under the whole map share: the way back, where the title was; the other seven areas
// above and below the open one, in the rows they have on the whole map; and the pages a line is from.

import { Fragment, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import type { Area } from "../api";
import { useCorpus } from "../corpus";
import { runs, type Run } from "../read/pages";
import { pageMark, placeName } from "../read/where";
import { href, navigate, pageOf, parse, TO_MAP, toArea, toTopic } from "../router";
import { goBack, useWay } from "../way/way";
import { MAP, PANE } from "../words";

/** Goes to a level above: by the browser's own Back where the reader came from there. */
export function useUp(to: string): (event?: MouseEvent) => void {
  const way = useWay();
  return (event) => {
    if (event && (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
    if (way?.page === pageOf(to)) {
      event?.preventDefault();
      goBack(way);
    } else if (!event) navigate(parse(to));
  };
}

function Up({ to, children }: { to: string; children: ReactNode }) {
  const up = useUp(to);
  return (
    <a className="path__up" href={to} onClick={up}>
      <svg viewBox="0 0 12 12" aria-hidden="true">
        <path d="M7.5 2.5L4 6l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {children}
    </a>
  );
}

/** The levels above the open one, each the way back to it, and one line on what the marks here mean. */
export function Path({ area, children }: { area?: Area; children: ReactNode }) {
  return (
    <div className="map__top path">
      <nav aria-label={MAP.path}>
        <Up to={TO_MAP}><span data-turn="title">{MAP.title}</span></Up>
        {area && <Up to={toArea(area.id)}><span className="path__area" data-area={area.id}>{area.name}</span></Up>}
      </nav>
      <p>{children}</p>
    </div>
  );
}

interface OthersProps {
  open: Area;
  row: Area["row"];
  /** While something is pointed at: the areas with a point linked to it. */
  linked?: ReadonlySet<string> | null;
  /** Say how each bears on the open area. */
  says?: boolean;
  /** Something of an area's to stand after its name. */
  after?(area: Area): ReactNode;
}

export function Others({ open, row, linked, says, after }: OthersProps) {
  const corpus = useCorpus();
  return (
    <nav className="others" data-row={row} aria-label={MAP.others[row]}>
      {corpus.areas.filter((area) => area.row === row && area.id !== open.id).map((area) => {
        const pair = corpus.pair(area.id, open.id);
        const [from, to] = row === "top" ? [area, open] : [open, area];
        return (
          <div key={area.id} className="other" data-area={area.id} data-dim={linked && !linked.has(area.id) ? "" : undefined} style={{ "--from": `var(--tone-${from.id})`, "--to": `var(--tone-${to.id})` } as CSSProperties}>
            <div className="other__bar" data-area={area.id} data-turn={`area-${area.id}`}>
              <a className="other__name" data-area={area.id} data-turn={`name-${area.id}`} href={toArea(area.id)}>{area.name}</a>
              {after?.(area)}
            </div>
            {says && <a className="join" href={toTopic(corpus.onMap(pair.at)!.topic, pair.at)}><span>{pair.says}</span></a>}
          </div>
        );
      })}
    </nav>
  );
}

/** The pages that the words behind a line are on ("p. 17", or "pp. 17, 34"). Each opens the first of those
    words there in the full text. */
export function PageLinks({ from }: { from: readonly string[] }) {
  const corpus = useCorpus();
  const { full } = corpus.editions;
  const pages = runs(from, (sentence) => full.pageOf(sentence));
  const link = (run: Run, text: string, props: { className?: string; "aria-label"?: string } = {}) => {
    const at = full.unit(run.at)!;
    return <a {...props} href={href({ view: "read", edition: "full", sentence: at, pane: "notes" })} title={`${PANE.whole}: ${placeName(corpus, at)}`}>{text}</a>;
  };
  if (pages.length === 1) return link(pages[0], pageMark(pages[0].from, pages[0].to), { className: "folio" });
  return (
    <span className="folio">
      pp. {pages.map((run, index) => {
        const mark = pageMark(run.from, run.to);
        return <Fragment key={run.at}>{index > 0 && ", "}{link(run, mark.replace(/^pp?\. /, ""), { "aria-label": mark })}</Fragment>;
      })}
    </span>
  );
}
