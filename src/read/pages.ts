// The pages that some sentences are on, in order. Pages that follow one another are one run, and
// `at` is the first sentence on it.

export interface Run {
  at: string;
  from: number;
  to: number;
}

const number = (sentence: string) => parseInt(sentence.slice(1), 10);

export function runs(sentences: readonly string[], pageOf: (sentence: string) => number): Run[] {
  const out: Run[] = [];
  const all = sentences.map((at) => ({ at, page: pageOf(at) }));
  for (const { at, page } of all.sort((one, other) => one.page - other.page || number(one.at) - number(other.at))) {
    const last = out.at(-1);
    if (last && page <= last.to + 1) last.to = page;
    else out.push({ at, from: page, to: page });
  }
  return out;
}
