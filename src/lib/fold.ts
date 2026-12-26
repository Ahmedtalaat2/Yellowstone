/** Loose text for searching: Arabic letter forms, case and punctuation don't matter. */
export const foldSearch = (t: string) => t.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim()

/** The options holding every typed word, those that start with the typed text first. */
export function matchOptions<T extends { l: string }>(options: T[], typed: string): T[] {
  const q = foldSearch(typed)
  if (!q) return options
  const words = q.split(' ')
  const hits = options.map((o) => ({ o, f: foldSearch(o.l) })).filter((x) => words.every((w) => x.f.includes(w)))
  return [...hits.filter((x) => x.f.startsWith(q)), ...hits.filter((x) => !x.f.startsWith(q))].map((x) => x.o)
}

export const NO_MATCH = { ar: 'مفيش نتيجة بالاسم ده', en: 'No match' }
