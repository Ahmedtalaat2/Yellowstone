import type { Payload } from 'payload'
import { sql } from '@payloadcms/db-postgres'
import { cachedFind, getPayloadClient } from './payload'
import { statusLabel, typeLabel } from './format'
import { boardRows, loadStats, marketIndex, type MarketRow } from './market'
import { foldSearch } from './fold'
import { pg, type DldDoc } from './dldRecords'
import { lp, type Lang } from './i18n'

/**
 * Market analysis inside the chat: the same official figures and the same sums as the market page.
 * The AI only names rows (M:area, P/U/D from the site, R:/V: Land Department projects/developers); every number
 * in the table is read here from the database, so a table can never hold an invented figure.
 */
type Any = Record<string, any>
type Cell = { t: string; up?: boolean; href?: string; trend?: number[] }
export type ChatTable = { title: string; heads: Cell[]; rows: Cell[][]; foot: string; link?: { t: string; href: string }; ids?: string[] }
export const MAX_ROWS = 5
export const ALL = 'M:*' // the whole Dubai market

/** Everyday names of areas whose official Land Department name is different. */
const ALSO: Record<string, string> = {
  'marsa dubai': 'Dubai Marina دبي مارينا المارينا', 'مرسى دبي': 'Dubai Marina دبي مارينا المارينا', 'dubai marina': 'المارينا', 'burj khalifa': 'Downtown Dubai داون تاون وسط مدينة دبي', 'برج خليفة': 'Downtown Dubai داون تاون وسط مدينة دبي',
  'al barsha south fourth': 'JVC Jumeirah Village Circle قرية جميرا الدائرية', 'البرشاء جنوب الرابعة': 'JVC Jumeirah Village Circle قرية جميرا الدائرية', 'jumeirah village circle': 'JVC قرية جميرا الدائرية', 'al barsha south fifth': 'JVT Jumeirah Village Triangle مثلث قرية جميرا', 'البرشاء جنوب الخامسة': 'JVT Jumeirah Village Triangle مثلث قرية جميرا', 'jumeirah village triangle': 'JVT مثلث قرية جميرا',
  'al thanyah fifth': 'JLT Jumeirah Lakes Towers أبراج بحيرات جميرا', 'الثنية الخامسة': 'JLT Jumeirah Lakes Towers أبراج بحيرات جميرا', 'jumeirah lakes towers': 'JLT أبراج بحيرات جميرا', 'nakhlat jumeira': 'Palm Jumeirah نخلة جميرا النخلة', 'palm jumeirah': 'النخلة', 'نخلة جميرا': 'Palm Jumeirah النخلة',
  'hadaeq sheikh mohammed bin rashid': 'Dubai Hills دبي هيلز', 'حدائق الشيخ محمد بن راشد': 'Dubai Hills دبي هيلز', 'al khairan first': 'Dubai Creek Harbour دبي كريك هاربور خور دبي', 'الخيران الأولى': 'Dubai Creek Harbour دبي كريك هاربور خور دبي', 'madinat al mataar': 'Dubai South دبي الجنوب', 'مدينة المطار': 'Dubai South دبي الجنوب', 'الخليج التجاري': 'Business Bay بيزنس باي', 'business bay': 'بيزنس باي',
}
const ALSO_F = new Map(Object.entries(ALSO).map(([k, v]) => [foldSearch(k), v]))

const nf = new Intl.NumberFormat('en-US')
const n = (v?: number | null) => (v == null || !isFinite(v) || v === 0 ? '' : nf.format(Math.round(v)))
const sum = (a: number[]) => a.reduce((t, v) => t + v, 0)
const pct = (a?: number | null, b?: number | null) => (a && b ? Math.round(((a - b) / b) * 1000) / 10 : null)
const nm = (v: unknown) => (v && typeof v === 'object' ? String((v as Any).name || (v as Any).title || '') : '')
const big = (v: number | null | undefined, ar: boolean) => (!v ? '' : v >= 1e9 ? `${(v / 1e9).toFixed(1)} ${ar ? 'مليار' : 'bn'}` : v >= 1e6 ? `${(v / 1e6).toFixed(1)} ${ar ? 'مليون' : 'm'}` : nf.format(Math.round(v)))
export const monthName = (m: string, lang: Lang) => new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-01T00:00:00Z`))

type Area = MarketRow & { name: string; id: string; slug?: string; also: string; since: string; rentAvg: number | null; units: number }

/**
 * Growth and sales over the same months for every area shown together: the last 12 months when all of them have
 * the same month of last year, else from the first month they all have figures for.
 */
function over(list: Area[]) {
  const yearly = list.every((r) => r.yoy != null)
  const from = list.reduce((m, r) => (r.since > m ? r.since : m), '')
  return {
    yearly, from,
    growth: (r: Area) => (yearly ? r.yoy : r.months[11] > from ? pct(r.valSeries[11], r.valSeries[r.months.indexOf(from)]) : null),
    sales: (r: Area) => (r.months[11] > from ? sum(r.countSeries.filter((_, i) => r.months[i] >= from)) : null),
    whole: list.every((r) => r.since === r.months[0]), // all twelve months are there
  }
}

/** Every area of the market page with its figures, busiest first, and the whole market as one more row. */
async function areaRows(lang: Lang): Promise<{ areas: Area[]; all: Area | null }> {
  const [stats, areas, stock] = await Promise.all([
    loadStats({ emirate: { equals: 'dubai' } }),
    cachedFind({ collection: 'areas', limit: 500, depth: 0, locale: lang, select: { name: true, slug: true } as never }),
    cachedFind({ collection: 'market-stock' as never, where: { kind: { equals: 'unit' } } as never, limit: 0, pagination: false, depth: 0 }).catch(() => ({ docs: [] })),
  ])
  const byId = new Map((areas.docs as unknown as { id: number; name: string; slug: string }[]).map((a) => [a.id, a]))
  const units = new Map((stock.docs as unknown as { areaKey: string; count: number }[]).map((s) => [s.areaKey, s.count]))
  const rent = new Map(boardRows(stats, 'rent').map((r) => [r.areaKey, r]))
  const rows = boardRows(stats, 'sale')
  const latest = rows.reduce((m, r) => (r.month > m ? r.month : m), '')
  const more = (r: MarketRow) => ({ since: r.months[r.valSeries.findIndex((v) => v != null)] || '' })
  const list = rows.filter((r) => r.month === latest).sort((a, b) => b.count - a.count).map((r): Area => {
    const a = r.areaId ? byId.get(r.areaId) : undefined
    const names = [r.areaKey, r.nameAr, r.nameEn].filter(Boolean) as string[]
    return {
      ...r, ...more(r), id: `M:${r.areaKey}`, slug: a?.slug, rentAvg: rent.get(r.areaKey)?.avgPrice ?? null, units: units.get(r.areaKey) || 0,
      name: a?.name || (lang === 'en' ? r.nameEn || r.nameAr : r.nameAr || r.nameEn) || r.areaKey.replace(/\b\w/g, (c) => c.toUpperCase()),
      also: [...new Set([...names, ...names.map((x) => ALSO_F.get(foldSearch(x)) || '')])].filter(Boolean).join(' / '),
    }
  })
  const idx = marketIndex(stats, 'sale')
  const cur = idx.at(-1)
  if (!cur) return { areas: list, all: null }
  const back = (k: number) => { const [y, m] = cur.month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 - k, 1)).toISOString().slice(0, 7) }
  const at = new Map(idx.map((i) => [i.month, i]))
  const months = Array.from({ length: 12 }, (_, i) => back(11 - i))
  const valSeries = months.map((m) => at.get(m)?.avg ?? null)
  const base: MarketRow = {
    areaKey: '*', nameAr: null, nameEn: null, areaId: null, month: cur.month, count: cur.count, avgPrice: null, avgSqft: cur.avg, mom: pct(cur.avg, at.get(back(1))?.avg), yoy: pct(cur.avg, at.get(back(12))?.avg),
    volume: cur.total, months, valSeries, series: valSeries.filter((v): v is number => v != null), countSeries: months.map((m) => at.get(m)?.count ?? 0), yieldPct: null,
  }
  const rentIdx = marketIndex(stats, 'rent').at(-1)
  return { areas: list, all: { ...base, ...more(base), id: ALL, name: lang === 'en' ? 'All of Dubai' : 'دبي كلها', also: '', rentAvg: rentIdx?.avg ?? null, units: 0 } }
}

/** The market part of what the chat knows: one line per area, the whole market, and ready-made rankings. */
export async function marketLines(lang: Lang) {
  const { areas, all } = await areaRows(lang)
  const line = (r: Area) =>
    [r.id, [r.name, r.also].filter(Boolean).join(' / '), `month ${r.month}`, r.avgSqft && `sale AED ${n(r.avgSqft)}/sqft`, r.mom != null && `monthly ${r.mom}%`, ...((o) => [o.growth(r) != null && `growth ${o.growth(r)}% ${o.yearly ? 'in a year' : `since ${o.from}`}`, `${r.count} deals`, o.sales(r) && `${o.sales(r)} sales ${o.whole ? 'in 12 months' : `since ${o.from}`}`])(over([r])), r.avgPrice && `typical sale price AED ${n(r.avgPrice)}`, r.rentAvg && `avg yearly rent AED ${n(r.rentAvg)}`, r.yieldPct != null && `gross yield ${r.yieldPct}%`].filter(Boolean).join(' | ')
  const busy = areas.filter((r) => r.count >= 10)
  const top = (label: string, f: (r: Area) => number | null | undefined, up = true) => {
    const l = busy.filter((r) => f(r) != null).sort((a, b) => (up ? 1 : -1) * (f(b)! - f(a)!)).slice(0, 5)
    return l.length > 1 ? `RANK ${label}: ${l.map((r) => `${r.id} (${r.name}) ${n(f(r)) && Number.isInteger(f(r)) ? n(f(r)) : f(r)}`).join('; ')}` : ''
  }
  const yearly = busy.filter((r) => r.yoy != null), same = over(yearly.length >= busy.length / 2 ? yearly : busy)
  const grown = (r: Area) => (same.yearly && r.yoy == null ? null : same.growth(r))
  const when = same.yearly ? 'in a year' : `since ${same.from}`
  return {
    head: [all && line(all), top(`fastest growing price %, ${when}`, grown), top(`price fell or grew least %, ${when}`, grown, false), top('most sales last month', (r) => r.count), top('cheapest AED per sqft', (r) => r.avgSqft, false), top('most expensive AED per sqft', (r) => r.avgSqft), top('highest gross rental yield %', (r) => r.yieldPct)].filter(Boolean) as string[],
    areas: areas.map(line),
  }
}

/* ------------------------- Land Department projects and developers ------------------------- */

/** Words that are in too many names to tell one from another. */
const COMMON = new Set(foldSearch('the of by and in at a al dubai uae project projects tower towers residence residences building villas villa apartments apartment house homes phase real estate properties property developer developers development developments llc l l c fzco fze limited ltd investment investments company group holding compare price area show me what is about دبي الامارات مشروع مشاريع برج ابراج ريزيدنس ريزيدنسز ريزيدنسيز مبنى فيلا فلل شقه شقق وحده بيت المرحله للتطوير التطوير العقاري العقاريه العقارات عقارات عقاري شركه مطور مطورين المطور ش ذ م م منطقه المنطقه قارن مقارنه بين سعر السعر القدم متوسط عايز اعرف في من على عن ده دي و او لو شوف لي كم كام ايه هو هي مع ال تطوير استثمار الاستثمار').split(' '))
const said = (t: string) => [...new Set(foldSearch(t).split(' ').flatMap((w) => [w, w.replace(/^[وبل](?=ال)/, ''), w.replace(/^لل/, 'ال'), w.replace(/^[وبل]/, '')]))].filter((w) => w.length > 1 && !COMMON.has(w)).slice(0, 120)
const FOLD = (c: 'name_ar' | 'name_en') => sql`string_to_array(trim(regexp_replace(translate(lower(coalesce(${sql.raw(c)}, '')), 'أإآةى', 'اااهي'), '[^a-z0-9\u0600-\u06ff]+', ' ', 'g')), ' ')`
type Dld = DldDoc & { dataset: 'project' | 'developer'; fit: number }

/** Registered projects and developers whose name the client said (whole words; at least half of the name). */
export async function dldNamed(payload: Payload, talk: string, least = 0.5): Promise<Dld[]> {
  const db = pg(payload), words = said(talk)
  if (!db || !words.length) return []
  const list = (v: string[]) => sql`ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(v)}::jsonb))`
  const fit = (c: 'name_ar' | 'name_en') => sql`(SELECT coalesce(count(*) FILTER (WHERE w = ANY(s.said))::float / nullif(count(*), 0), 0) FROM unnest(${FOLD(c)}) w WHERE length(w) > 1 AND NOT w = ANY(s.common))`
  const { rows } = await db.execute(sql`
    WITH s AS MATERIALIZED (SELECT ${list(words)} AS said, ${list([...COMMON])} AS common),
    f AS (SELECT d.id, d.dataset, greatest(${fit('name_ar')}, ${fit('name_en')}) AS fit FROM dld_records d, s WHERE d.dataset <> 'broker'),
    r AS (SELECT id, fit, row_number() OVER (PARTITION BY dataset ORDER BY fit DESC, id) AS k FROM f WHERE fit >= ${least}::float)
    SELECT d.dataset, d.number, d.name_ar AS "nameAr", d.name_en AS "nameEn", d.text, d.plain, r.fit FROM r JOIN dld_records d ON d.id = r.id WHERE r.k <= 6 ORDER BY r.fit DESC`)
  return rows as unknown as Dld[]
}
type Work = { projects: number; homes: number; done: number; avg: number | null }
/** What each developer has registered with the Land Department. */
async function dldWork(payload: Payload, numbers: string[]): Promise<Map<string, Work>> {
  const db = pg(payload)
  if (!db || !numbers.length) return new Map()
  const int = (k: string) => sql`coalesce(substring(plain->>${k}::text from '^[0-9]{1,9}')::int, 0)`
  const { rows } = await db.execute(sql`
    SELECT plain->>'developerNumber' AS number, count(*)::int AS projects, sum(${int('units')} + ${int('villas')})::int AS homes,
      count(*) FILTER (WHERE ${int('percent')} >= 100)::int AS done, round(avg(${int('percent')}))::int AS avg
    FROM dld_records WHERE dataset = 'project' AND plain->>'developerNumber' = ANY(ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(numbers)}::jsonb))) GROUP BY 1`)
  return new Map((rows as unknown as (Work & { number: string })[]).map((r) => [r.number, r]))
}
const STATUS: Any = { ACTIVE: ['نشط', 'Active'], PENDING: ['قيد الانتظار', 'Pending'], FINISHED: ['مكتمل', 'Completed'], COMPLETED: ['مكتمل', 'Completed'], CANCELLED: ['ملغي', 'Cancelled'] }
const dName = (d: DldDoc, lang: Lang) => (lang === 'en' ? d.nameEn || d.nameAr : d.nameAr || d.nameEn) || d.number
const dText = (d: DldDoc, k: string, lang: Lang) => (lang === 'en' ? d.text?.en?.[k] || d.text?.ar?.[k] : d.text?.ar?.[k] || d.text?.en?.[k]) || ''
const dStatus = (d: DldDoc, lang: Lang) => { const s = dText(d, 'status', lang); return STATUS[s.trim().toUpperCase()]?.[lang === 'en' ? 1 : 0] || s }
const homes = (d: DldDoc) => (Number(d.plain?.units) || 0) + (Number(d.plain?.villas) || 0)
const day = (v?: string) => { const m = /^(\d{4})-(\d{2})/.exec(v || '') || /^\d{1,2}[-/](\d{1,2})[-/](\d{4})/.exec(v || ''); return !m ? '' : m[1].length === 4 ? `${m[2]}/${m[1]}` : `${m[1].padStart(2, '0')}/${m[2]}` }

/** Land Department projects and developers the client is talking about, as lines for the chat. */
export async function dldLines(lang: Lang, talk: string): Promise<string[]> {
  try {
    const payload = await getPayloadClient()
    const found = await dldNamed(payload, talk)
    if (!found.length) return []
    const work = await dldWork(payload, found.filter((d) => d.dataset === 'developer').map((d) => d.number))
    return ['', '## LAND DEPARTMENT REGISTER, names like those the client said (not our listings: facts only)', ...found.map((d) => {
      const w = work.get(d.number)
      return (d.dataset === 'project'
        ? [`R:${d.number}`, 'registered project', [...new Set([d.nameAr, d.nameEn])].filter(Boolean).join(' / '), dText(d, 'developer', lang) && `developer ${dText(d, 'developer', lang)}`, dText(d, 'area', lang) && `area ${dText(d, 'area', lang)}`, dStatus(d, 'en'), d.plain?.percent && `${Math.round(Number(d.plain.percent))}% built`, homes(d) && `${homes(d)} homes`, day(d.plain?.end) && `due ${day(d.plain?.end)}`]
        : [`V:${d.number}`, 'registered developer', [...new Set([d.nameAr, d.nameEn])].filter(Boolean).join(' / '), w && `${w.projects} registered projects, ${w.homes} homes, ${w.done} finished`]).filter(Boolean).join(' | ')
    })]
  } catch (e) { console.error('[chat:dld]', e); return [] }
}

/* ------------------------------------------- the table ------------------------------------------- */

const T = {
  ar: { stats: (a: string) => `إحصائيات ${a}`, cmp: 'مقارنة', rank: 'ترتيب المناطق', area: 'المنطقة', month: 'أرقام', src: 'المصدر: دائرة الأراضي والأملاك في دبي', site: 'بيانات جسركس', open: 'افتح في تحليل السوق', page: 'افتح الصفحة', aed: 'درهم',
    sqft: 'متوسط سعر القدم (درهم)', sqftS: 'سعر القدم', mom: 'التغيّر الشهري', yoy: 'النمو السنوي', since: (m: string) => `النمو منذ ${m}`, growS: 'النمو', deals: 'البيعات في آخر شهر', dealsS: 'البيعات', year: 'البيعات في 12 شهراً', salesSince: (m: string) => `البيعات منذ ${m}`, price: 'السعر الوسطي للوحدة (درهم)', volume: 'قيمة بيعات الشهر (درهم)', rent: 'الإيجار السنوي (درهم)', yld: 'العائد الإيجاري', units: 'عدد الوحدات في المنطقة', trend: 'سعر القدم في 12 شهراً',
    from: 'السعر يبدأ من (درهم)', status: 'الحالة', hand: 'التسليم', done: 'نسبة الإنجاز', beds: 'الغرف', dev: 'المطوّر', type: 'النوع', plan: 'خطة السداد', homes: 'عدد الوحدات', cost: 'السعر (درهم)', psf: 'سعر القدم (درهم)', psfA: 'متوسط القدم في المنطقة', grow: 'نمو المنطقة في سنة', deal: 'بيع أو إيجار', sale: 'بيع', rental: 'إيجار سنوي', size: 'المساحة (قدم²)', baths: 'الحمامات', proj: 'المشروع', svc: 'رسوم الخدمات للقدم', studio: 'استوديو', off: 'على الخارطة', ready: 'جاهز',
    founded: 'سنة التأسيس', hq: 'المقر', ours: 'مشاريعه عندنا', ourReady: 'جاهزة', ourOff: 'على الخارطة', lowest: 'أقل سعر عندنا (درهم)', reg: 'مشاريعه المسجّلة', regHomes: 'وحداته المسجّلة', finished: 'مشاريع مكتملة', avg: 'متوسط الإنجاز', since2: 'مسجّل من' },
  en: { stats: (a: string) => `${a} in numbers`, cmp: 'Comparison', rank: 'Areas ranked', area: 'Area', month: 'Figures for', src: 'Source: Dubai Land Department', site: 'Jisrix listings', open: 'Open in market insights', page: 'Open page', aed: 'AED',
    sqft: 'Average price per sq ft (AED)', sqftS: 'Per sq ft', mom: 'Monthly change', yoy: 'Yearly growth', since: (m: string) => `Growth since ${m}`, growS: 'Growth', deals: 'Sales last month', dealsS: 'Sales', year: 'Sales in 12 months', salesSince: (m: string) => `Sales since ${m}`, price: 'Typical unit price (AED)', volume: 'Value sold last month (AED)', rent: 'Yearly rent (AED)', yld: 'Rental yield', units: 'Units in the area', trend: 'Price per sq ft, 12 months',
    from: 'Price from (AED)', status: 'Status', hand: 'Handover', done: 'Completion', beds: 'Bedrooms', dev: 'Developer', type: 'Type', plan: 'Payment plan', homes: 'Homes', cost: 'Price (AED)', psf: 'Price per sq ft (AED)', psfA: 'Area average per sq ft', grow: 'Area growth in a year', deal: 'Sale or rent', sale: 'Sale', rental: 'Yearly rent', size: 'Size (sq ft)', baths: 'Bathrooms', proj: 'Project', svc: 'Service charge per sq ft', studio: 'Studio', off: 'Off-plan', ready: 'Ready',
    founded: 'Founded', hq: 'Head office', ours: 'Projects with us', ourReady: 'Ready', ourOff: 'Off-plan', lowest: 'Lowest price with us (AED)', reg: 'Registered projects', regHomes: 'Registered homes', finished: 'Finished projects', avg: 'Average completion', since2: 'Registered since' },
}
const change = (v?: number | null): Cell => (v == null ? { t: '' } : { t: `${v > 0 ? '+' : ''}${v}%`, up: v === 0 ? undefined : v > 0 })
const text = (t?: string | number | null | false): Cell => ({ t: t == null || t === false ? '' : String(t) })
type Item = { kind: 'M' | 'P' | 'U' | 'D'; id: string; name: string; href?: string; official: boolean; ref?: string; cells: Record<string, Cell>; short?: Cell[]; month?: string }

/** The table is written in Arabic for Arabic speakers, in English for everyone else. */
export const tableLang = (said: string | undefined, site: Lang): Lang => (said ? (said.startsWith('ar') ? 'ar' : 'en') : site)
export const cleanIds = (v: unknown) => [...new Set((Array.isArray(v) ? v : []).filter((x): x is string => typeof x === 'string' && /^([PUD]:?\d{1,9}|[MRV]:.{1,120})$/.test(x.trim())).map((x) => x.trim().replace(/^([PUD]):/, '$1')))].slice(0, MAX_ROWS)

/** The table for the rows the AI chose; null when nothing of it is found. Never throws: the answer matters more. */
export async function chatTable(payload: Payload, rawIds: unknown, lang: Lang): Promise<ChatTable | null> {
  const ids = cleanIds(rawIds)
  if (!ids.length) return null
  try {
    const x = T[lang === 'en' ? 'en' : 'ar'], ar = lang !== 'en'
    const { areas, all } = await areaRows(lang)
    const nums = (k: string) => ids.filter((i) => i[0] === k).map((i) => Number(i.slice(1)))
    const find = async (collection: 'projects' | 'properties' | 'developers', list: number[]) => (list.length ? ((await payload.find({ collection, where: { id: { in: list } }, depth: 1, locale: lang, overrideAccess: false, limit: MAX_ROWS })).docs as Any[]) : [])
    const reg = ids.filter((i) => /^[RV]:/.test(i))
    const [ps, us, ds, regs] = await Promise.all([find('projects', nums('P')), find('properties', nums('U')), find('developers', nums('D')), dldByNumber(payload, reg)])
    const areaOf = (a: unknown) => { const id = a && typeof a === 'object' ? (a as Any).id : a; return id ? areas.find((r) => r.areaId === id) : undefined }
    const beds = (v?: number | null) => (v == null ? '' : v === 0 ? x.studio : String(v))

    const grow = (a?: Area) => (a?.yoy != null ? change(a.yoy) : { t: '' })
    const area = (r: Area, o: ReturnType<typeof over>): Item => {
      const g = o.growth(r)
      return {
        kind: 'M', id: r.id, name: r.name, official: true, month: r.month, ref: r.areaKey, href: r.slug ? lp(lang, `/areas/${r.slug}`) : undefined,
        cells: { [x.sqft]: text(n(r.avgSqft)), [x.mom]: change(r.mom), [o.yearly || !o.from ? x.yoy : x.since(monthName(o.from, lang))]: change(g), [x.deals]: text(n(r.count)), [o.whole ? x.year : x.salesSince(monthName(o.from || r.month, lang))]: text(n(o.sales(r))), [x.price]: text(n(r.avgPrice)), [x.volume]: text(big(r.volume, ar)), [x.rent]: text(n(r.rentAvg)), [x.yld]: text(r.yieldPct != null && `${r.yieldPct}%`), [x.units]: text(n(r.units)), [x.trend]: { t: '', trend: r.series.length > 2 ? r.series : undefined } },
        short: [text(n(r.avgSqft)), change(g), text(n(r.count))],
      }
    }
    const project = (p: Any): Item => {
      const a = areaOf(p.area)
      return {
        kind: 'P', id: `P${p.id}`, name: String(p.title), official: false, ref: p.slug, href: lp(lang, `/projects/${p.slug}`),
        cells: { [x.from]: text(n(p.startingPrice)), [x.status]: text(statusLabel(p.status, lang)), [x.hand]: text(p.handover), [x.done]: text(p.completionPercent != null && `${p.completionPercent}%`), [x.beds]: text(p.bedroomsMax != null && p.bedroomsMax !== p.bedroomsMin ? `${beds(p.bedroomsMin)} - ${beds(p.bedroomsMax)}` : beds(p.bedroomsMin)), [x.area]: text(nm(p.area)), [x.dev]: text(nm(p.developer)),
          [x.plan]: text((p.paymentPlan || []).map((s: Any) => `${s.percent}%`).join(' / ')), [x.psfA]: text(n(a?.avgSqft)), [x.grow]: grow(a) },
      }
    }
    const unit = (u: Any): Item => {
      const a = areaOf(u.area), rent = u.purpose === 'rent'
      return {
        kind: 'U', id: `U${u.id}`, name: String(u.title), official: false, ref: u.slug, href: lp(lang, `/properties/${u.slug}`),
        cells: { [x.cost]: text(n(u.price)), [x.deal]: text(rent ? x.rental : x.sale), [x.psf]: text(u.price && u.size && n(u.price / u.size)), [x.psfA]: text(!rent && n(a?.avgSqft)), [x.size]: text(n(u.size)), [x.type]: text(typeLabel(u.type, lang)), [x.beds]: text(beds(u.bedrooms)), [x.baths]: text(u.bathrooms), [x.area]: text(nm(u.area)), [x.proj]: text(nm(u.project)), [x.status]: text(u.completion === 'offplan' ? x.off : x.ready), [x.svc]: text(n(u.serviceCharge)), [x.grow]: grow(a) },
      }
    }
    const regProject = (d: Dld): Item => ({
      kind: 'P', id: `R:${d.number}`, name: dName(d, lang), official: true,
      cells: { [x.status]: text(dStatus(d, lang)), [x.hand]: text(day(d.plain?.end || d.plain?.completion)), [x.done]: text(d.plain?.percent && `${Math.round(Number(d.plain.percent))}%`), [x.area]: text(dText(d, 'area', lang)), [x.dev]: text(dText(d, 'developer', lang)), [x.homes]: text(n(homes(d))) },
    })
    const work = await dldWork(payload, regs.filter((d) => d.dataset === 'developer').map((d) => d.number))
    const w2 = (w?: Work) => ({ [x.reg]: text(n(w?.projects)), [x.regHomes]: text(n(w?.homes)), [x.finished]: text(w?.projects ? w.done : ''), [x.avg]: text(w?.avg != null && `${w.avg}%`) })
    const dev = async (d: Any): Promise<Item> => {
      const mine = (await payload.find({ collection: 'projects', where: { and: [{ developer: { equals: d.id } }, { _status: { equals: 'published' } }] }, depth: 0, overrideAccess: false, limit: 500, pagination: false, select: { status: true, startingPrice: true } as never })).docs as Any[]
      const same = (await dldNamed(payload, String(d.name), 1)).filter((r) => r.dataset === 'developer')
      const exact = same.length === 1 ? same[0] : undefined // two registered companies fit the name: better none than the wrong one
      const w = exact && (await dldWork(payload, [exact.number])).get(exact.number)
      const prices = mine.map((p) => p.startingPrice).filter(Boolean)
      return {
        kind: 'D', id: `D${d.id}`, name: String(d.name), official: Boolean(w), href: lp(lang, `/developers/${d.slug}`),
        cells: { [x.founded]: text(d.foundedYear), [x.hq]: text(d.headquarters), [x.ours]: text(String(mine.length)), [x.ourReady]: text(String(mine.filter((p) => p.status === 'ready').length)), [x.ourOff]: text(String(mine.filter((p) => p.status === 'offplan').length)), [x.lowest]: text(prices.length && n(Math.min(...prices))), ...w2(w) },
      }
    }
    const regDev = (d: Dld): Item => ({ kind: 'D', id: `V:${d.number}`, name: dName(d, lang), official: true, cells: { ...w2(work.get(d.number)), [x.since2]: text(day(d.plain?.registered)) } })

    const pick = (id: string) => {
      if (id === ALL) return all || undefined
      const key = id.slice(2), f = foldSearch(key)
      return areas.find((a) => a.areaKey === key) || areas.find((a) => [a.areaKey, a.name, a.nameAr, a.nameEn].some((v) => v && foldSearch(v) === f))
    }
    const window = over(ids.filter((i) => i[0] === 'M').map(pick).filter((r): r is Area => Boolean(r)))
    const items = (await Promise.all(ids.map(async (id): Promise<Item | null> => {
      const k = id[0]
      if (k === 'M') { const r = pick(id); return r ? area(r, window) : null }
      if (k === 'R' || k === 'V') { const d = regs.find((r) => `${r.dataset === 'project' ? 'R' : 'V'}:${r.number}` === id); return d ? (k === 'R' ? regProject(d) : regDev(d)) : null }
      const d = (k === 'P' ? ps : k === 'U' ? us : ds).find((v) => String(v.id) === id.slice(1))
      return d ? (k === 'P' ? project(d) : k === 'U' ? unit(d) : dev(d)) : null
    }))).filter((i): i is Item => Boolean(i))
    if (!items.length) return null
    const same = items.filter((i) => i.kind === items[0].kind) // one table compares one kind of thing
    const month = same.find((i) => i.month)?.month
    const ranked = same[0].kind === 'M' && same.length > 3
    const foot = [month && `${x.month} ${monthName(month, lang)}`, ranked && (window.yearly ? x.yoy : x.since(monthName(window.from, lang))), same.some((i) => i.official) ? x.src : x.site].filter(Boolean).join(' · ')
    const head = (i: Item): Cell => ({ t: i.name, href: i.href })
    if (ranked) return { title: x.rank, heads: [x.area, `${x.sqftS}`, x.growS, x.dealsS].map((t) => ({ t })), rows: same.map((i) => [head(i), ...i.short!]), foot, ids, link: { t: x.open, href: lp(lang, '/market') } }
    const cols = same.slice(0, 3)
    const labels = [...new Set(cols.flatMap((i) => Object.keys(i.cells)))].filter((l) => cols.some((i) => i.cells[l]?.t || i.cells[l]?.trend))
    const cmp = { M: 'area', P: 'project', U: 'unit', D: '' }[cols[0].kind]
    const pair = cols.length === 2 && cmp && cols.every((c) => c.ref && c.ref !== '*')
    return {
      title: cols.length > 1 ? x.cmp : cols[0].kind === 'M' ? x.stats(cols[0].name) : cols[0].name,
      heads: cols.length > 1 ? [{ t: '' }, ...cols.map(head)] : [],
      rows: labels.map((l) => [{ t: l }, ...cols.map((i) => i.cells[l] || { t: '' })]),
      foot, ids,
      link: pair ? { t: x.open, href: lp(lang, `/market?${new URLSearchParams({ cmp, a: cols[0].ref!, b: cols[1].ref! })}#mk-compare`) }
        : cols[0].kind === 'M' ? { t: x.open, href: lp(lang, cols[0].ref === '*' ? '/market' : `/market?${new URLSearchParams({ q: cols[0].name })}#mk-board`) }
          : cols.length === 1 && cols[0].href ? { t: x.page, href: cols[0].href } : undefined,
    }
  } catch (e) { console.error('[chat:table]', e); return null }
}

async function dldByNumber(payload: Payload, ids: string[]): Promise<Dld[]> {
  const db = pg(payload)
  if (!db || !ids.length) return []
  const { rows } = await db.execute(sql`SELECT dataset, number, name_ar AS "nameAr", name_en AS "nameEn", text, plain, 1 AS fit FROM dld_records
    WHERE (CASE dataset WHEN 'project' THEN 'R:' WHEN 'developer' THEN 'V:' ELSE 'x' END) || number = ANY(ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb)))`)
  return rows as unknown as Dld[]
}
