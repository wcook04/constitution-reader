// Where the reader is, shared with the top bar: the text last read, the line or passage in hand in
// each text (so coming back to a text returns to that place), and the same words in the other text,
// which is where the switch lands.

import { useSyncExternalStore } from "react";
import type { EditionId } from "../api";
import { cramped } from "../bar";

export const place: {
  edition: EditionId;
  last: Partial<Record<EditionId, string>>;
  peer: string | null;
  /** The words in hand while a text is open. */
  words: string | null;
  /** The switch, just pressed: the place left behind, and the one it landed on. Until the reader
   *  moves on from there, pressing the switch again goes back to the place left. */
  crossed: { from: EditionId; left: string; landed: string | null } | null;
  /** The pane is put away and the text is read alone, for as long as this page is open. It starts
   *  so in a window too short to show the text above the notes. */
  alone: boolean;
} = { edition: "short", last: {}, peer: null, words: null, crossed: null, alone: cramped() };

const listeners = new Set<() => void>();

/** The words in hand, and the same words (or the nearest to them) in the other text. */
export function setPeer(peer: string | null, words: string | null = null): void {
  if (place.peer === peer && place.words === words) return;
  place.peer = peer;
  place.words = words;
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const usePeer = (): string | null => useSyncExternalStore(subscribe, () => place.peer);
export const useWords = (): string | null => useSyncExternalStore(subscribe, () => place.words);
