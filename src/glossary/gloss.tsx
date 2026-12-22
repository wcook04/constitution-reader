// Words the site explains, in running text. A word the glossary defines is marked where it first
// occurs in a passage, in the constitution and in this site's own notes alike, and the pointer or
// the keyboard opens its definition (TermTip.tsx).
//
// A form matches as whole words, with or without a closing "s", longest form first. A form that has
// a capital letter in the glossary ("Operators" as a name) matches in any case. Ordinary uses of a
// word are kept out by the forms the glossary lists, not here.

import { useMemo, type ReactNode } from "react";
import type { Word } from "../api";
import { useCorpus, useObject } from "../corpus";

export type Glossary = Record<string, Word>;

interface Matcher {
  find: RegExp;
  byForm: Map<string, string>;
}

const built = new WeakMap<Glossary, Matcher>();
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function matcher(doc: Glossary): Matcher {
  let hit = built.get(doc);
  if (hit) return hit;
  const byForm = new Map<string, string>();
  for (const [id, entry] of Object.entries(doc)) for (const form of entry.forms) if (!byForm.has(form.toLowerCase())) byForm.set(form.toLowerCase(), id);
  // Longest first, so "model weights" wins over "weights".
  const forms = [...byForm.keys()].sort((a, b) => b.length - a.length || (a < b ? -1 : 1)).map(escape);
  hit = { find: new RegExp(`(?<![\\p{L}\\p{N}_-])(${forms.join("|")})(s?)(?![\\p{L}\\p{N}_-])`, "giu"), byForm };
  built.set(doc, hit);
  return hit;
}

export const useGlossary = () => useObject<Glossary>(useCorpus().manifest.words);

/**
 * A function that marks explained words in a text. `seen` holds the words already marked in the
 * passage, so each is marked once; pass one set for a whole paragraph. `tabIndex` is -1 in the two
 * texts, where only the words of the sentence in hand are in the tab order (read/stops.ts).
 */
export function useGloss(tabIndex = 0): (text: string, seen: Set<string>, key: string) => ReactNode {
  const doc = useGlossary();
  return useMemo(() => {
    if (!doc) return (text: string) => text;
    const { find, byForm } = matcher(doc);
    return (text: string, seen: Set<string>, key: string) => {
      const out: ReactNode[] = [];
      let at = 0;
      for (const found of text.matchAll(find)) {
        const id = byForm.get(found[1].toLowerCase()) ?? byForm.get(found[0].toLowerCase());
        if (!id || seen.has(id)) continue;
        seen.add(id);
        out.push(text.slice(at, found.index));
        out.push(
          <span key={`${key}:${found.index}`} className="term" data-term={id} tabIndex={tabIndex}>
            {found[0]}
          </span>,
        );
        at = found.index! + found[0].length;
      }
      if (!out.length) return text;
      out.push(text.slice(at));
      return out;
    };
  }, [doc, tabIndex]);
}

/** A passage of this site's own text with its explained words marked. */
export function Glossed({ text }: { text: string }) {
  const gloss = useGloss();
  return <>{gloss(text, new Set(), "g")}</>;
}
