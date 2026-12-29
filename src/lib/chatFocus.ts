import { foldSearch } from './fold'

const MARKET = '## OFFICIAL MARKET FIGURES'
const ABOUT_MARKET = /سوق|سعر|اسعار|عائد|استثمار|ايجار|ارخص|اغل|ارتفع|صفق|متوسط|market|price|yield|invest|rent|roi|deals|average|cheap/
const deals = (l: string) => Number(/(\d+) deals/.exec(l)?.[1] || 0)

/**
 * The full market table is ~200 areas; sending all of it with every message slows the answer.
 * Keep the areas the client named, plus the busiest ones when the talk is about prices or the market.
 */
export function relevantCatalog(catalog: string, talk: string) {
  const at = catalog.indexOf(MARKET)
  if (at < 0) return catalog
  const [head, ...lines] = catalog.slice(at).split('\n')
  if (lines.length <= 25) return catalog
  const bare = (t: string) => foldSearch(t).split(' ').map((w) => w.replace(/^(و|ب|ل)?ال/, '')).filter((w) => w.length > 2 && w !== 'دبي' && w !== 'dubai')
  const said = new Set(bare(talk))
  const named = lines.filter((l) => bare(l.split(' | ')[0]).some((w) => said.has(w))).slice(0, 25)
  const busiest = [...lines].sort((a, b) => deals(b) - deals(a)).slice(0, ABOUT_MARKET.test(foldSearch(talk)) ? 40 : 10)
  return `${catalog.slice(0, at)}${head}\n${[...new Set([...named, ...busiest])].join('\n')}`
}
