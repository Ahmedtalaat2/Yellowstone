import { foldSearch } from './fold'

export const RANKS = '### Whole market and rankings'
const MARKET = '## OFFICIAL MARKET FIGURES'
const ABOUT_MARKET = /سوق|سعر|اسعار|عائد|استثمار|ايجار|ارخص|اغل|ارتفع|صفق|متوسط|market|price|yield|invest|rent|roi|deals|average|cheap|grow|compare|rank|statistic|figures|نمو|قارن|مقارن|احصا|تحليل|حلل|ترتيب|بيع|مبيع|افضل|احسن|اعل|best|top|compar|prix|precio|preis|statist|croissance|rendement/
const deals = (l: string) => Number(/(\d+) deals/.exec(l)?.[1] || 0)

/**
 * The full market table is ~200 areas; sending all of it with every message slows the answer.
 * Keep the areas the client named, plus the busiest ones when the talk is about prices or the market.
 */
export function relevantCatalog(catalog: string, talk: string) {
  const at = catalog.indexOf(MARKET)
  if (at < 0) return catalog
  const [body, ranks = ''] = catalog.slice(at).split(`\n${RANKS}\n`)
  const [head, ...lines] = body.split('\n')
  const hot = ABOUT_MARKET.test(foldSearch(talk)) || /[^\u0000-\u024f\u0600-\u06ff\u2000-\u2bff\ud800-\udfff\ufe0f]{4}/.test(talk) // other scripts: no word list, so send it
  const tail = hot && ranks ? `\n${RANKS}\n${ranks}` : ''
  if (lines.length <= 25) return `${catalog.slice(0, at)}${body}${tail}`
  const bare = (t: string) => foldSearch(t).split(' ').map((w) => w.replace(/^(و|ب|ل)?ال/, '').replace(/^لل/, '').replace(/(?<=.{3})[اه]$/, '')).filter((w) => w.length > 2 && w !== 'دبي' && w !== 'dubai')
  const said = new Set(bare(talk))
  const named = lines.filter((l) => bare(l.split(' | ')[1] || '').some((w) => said.has(w))).slice(0, 25)
  const busiest = [...lines].sort((a, b) => deals(b) - deals(a)).slice(0, hot ? 40 : 10)
  return `${catalog.slice(0, at)}${head}\n${[...new Set([...named, ...busiest])].join('\n')}${tail}`
}
