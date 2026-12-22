// The map, at the level its address names: the whole constitution, one of its eight areas, or one topic
// with a point of it chosen. An address that names something the map doesn't have shows the whole map,
// with a line above it that says so (LostLine.tsx).

import { useEffect } from "react";
import { useCorpus } from "../corpus";
import { navigate, type Route } from "../router";
import { AreaLevel } from "./AreaLevel";
import { TopicLevel } from "./TopicLevel";
import { Whole } from "./Whole";
import "./map.css";

export type MapRoute = Extract<Route, { view: "map" }>;

export function MapPage({ route }: { route: MapRoute }) {
  const corpus = useCorpus();
  // A sentence decides the topic: every point is in one, whatever topic the address was written with.
  const chosen = route.sentence ? corpus.onMap(route.sentence) : null;
  const topic = chosen?.topic ?? (route.topic && corpus.topic(route.topic) ? route.topic : undefined);
  useEffect(() => {
    if (chosen && (chosen.topic !== route.topic || chosen.point !== route.sentence)) navigate({ ...route, topic: chosen.topic, sentence: chosen.point }, { replace: true });
  }, [chosen, route]);
  if (topic) return <TopicLevel key={topic} id={topic} area={corpus.area(corpus.topic(topic).area)} route={chosen ? { ...route, sentence: chosen.point } : { ...route, sentence: undefined }} />;
  const area = route.area && corpus.area(route.area);
  return area ? <AreaLevel key={area.id} area={area} /> : <Whole />;
}
