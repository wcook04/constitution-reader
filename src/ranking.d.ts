export interface RankedSentence {
  n: string;
  text: string;
}

export interface RankedRow {
  /** The sentence to land on. */
  n: string;
  /** The passage. */
  pid: string;
  title: string;
  text: string;
  terms: string[];
  support: string[];
  sentences: RankedSentence[];
}

export function createConstitutionSearch(rows: RankedRow[]): (query: string) => RankedRow[];
export function normalizeSearch(text: string): string;
/** A word without its ordinary ending, so that "whistleblow" and "whistleblowing" are one. */
export function searchWord(word: string): string;
/** Whether two words are one but for their endings: "politics" and "political". */
export function akin(a: string, b: string): boolean;
