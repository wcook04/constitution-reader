// What the map's areas and topics are called, and which topics each area has, kept where code that runs
// outside the page can read them: the way back in the top bar says "Back to Telling the truth"
// (main.tsx), and a change of level needs to know what stands on both (turn.ts).

import type { Area, Topic } from "../api";
import type { Route } from "../router";

const names = new Map<string, string>();
const homes = new Map<string, string>();
const rooms = new Map<string, readonly string[]>();

export function nameLevels(areas: readonly Area[], topics: Record<string, Topic>): void {
  for (const area of areas) {
    names.set(`area:${area.id}`, area.name);
    rooms.set(area.id, area.topics);
  }
  for (const [id, topic] of Object.entries(topics)) {
    names.set(`topic:${id}`, topic.label);
    homes.set(id, topic.area);
  }
}

/** The name of an area's or a topic's page (router.ts, `pageName`), once the data is here. */
export const levelName = (page: string): string | undefined => names.get(page);

/** The area an address is in; none for the whole map and every other page. */
export const areaOf = (route: Route): string | undefined =>
  route.view !== "map" ? undefined : route.topic ? homes.get(route.topic) : route.area;

/** Whether a page of the map names another of its pages, with a way to it. A topic's page names the other
    topics of its area too, but the point that was chosen in one of them is only found by going back. The
    whole map and the page of what changed have each other beside them on the switch in the top bar. */
export function leads(route: Route, page: string): boolean {
  const [kind, id] = page.split(":");
  if (route.view === "changes") return kind === "map" || kind === "area";
  if (route.view !== "map") return false;
  if (kind === "changes") return !route.area && !route.topic;
  return kind === "map" || kind === "area" || (kind === "topic" && !route.topic && (!route.area || homes.get(id) === route.area));
}

/** What stands on a level of the map, each by the name it moves under (`data-turn`). */
export function standing(route: Route): ReadonlySet<string> {
  const area = areaOf(route);
  const topic = route.view === "map" ? route.topic : undefined;
  const areas = [...rooms.keys()];
  const changes = route.view === "changes";
  const topics = changes ? [] : topic ? [topic] : (area && rooms.get(area)) || [...rooms.values()].flat();
  return new Set([
    "bar",
    ...(changes ? [] : ["title"]),
    ...areas.map((id) => `area-${id}`),
    // On a topic's page its area is named above the map, as the way back, and not on the area itself.
    ...areas.filter((id) => !topic || id !== area).map((id) => `name-${id}`),
    ...topics.map((id) => `topic-${id}`),
  ]);
}
