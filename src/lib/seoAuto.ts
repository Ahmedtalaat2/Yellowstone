import type { CollectionBeforeChangeHook, CollectionSlug, Field, PayloadRequest } from 'payload'
import { propertyTypeOptions } from './options'
import { unitTitle, type Pair } from './formPresets'

/**
 * Google title and description, written from what staff typed in (Ahmed, 2027-01-02), in Arabic and English, on every save.
 * `seoAuto` remembers the texts written here: a text that still equals it follows the data (a new price, a new name);
 * a text someone typed is never touched, and clearing it brings the automatic one back.
 */
type Doc = Record<string, any>
type Kind = 'property' | 'project' | 'area' | 'developer'
type Seo = { title: string; desc: string }

export const seoAutoField: Field = { name: 'seoAuto', type: 'json', admin: { hidden: true } }

const TITLE = 60
const DESC = 155
const str = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '')
const num = (v: unknown) => Number(v).toLocaleString('en-US')
/** whole words only */
const cut = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n - 1).replace(/[\s،,.:]+\S*$/, '') + '…')
/** as many parts as fit, in order */
const fit = (parts: string[], max: number, end = '') => {
  let out = ''
  for (const p of parts) if (p && (out + p + end).length <= max) out += p
  return (out || cut(parts[0], max)) + (out && (out + end).length <= max ? end : '')
}
const firstFit = (list: (string | undefined)[], max: number) => { const all = list.filter(Boolean) as string[]; return all.find((s) => s.length <= max) || cut(all[all.length - 1] || '', max) }
const names = (rows: unknown, en: boolean, n = 3) => ((rows as Doc[]) || []).map((r) => str(en ? r.nameEn : r.name)).filter(Boolean).slice(0, n)

const END: Pair = [' احجز معاينتك مع جسركس العقارية.', ' Book a viewing with Jisrix Real Estate.']

function write(kind: Kind, d: Doc, rel: { project: Pair | null; area: Pair | null; developer: Pair | null }, i: 0 | 1): Seo | null {
  const en = i === 1
  const own = str(en ? d.titleEn || d.nameEn : d.title || d.name)
  if (!own) return null
  const sep = en ? ', ' : '، '
  const at = (p: Pair | null) => str(p?.[i])
  const short = str(en ? d.summaryEn || d.shortDescriptionEn : d.summary || d.shortDescription)
  const area = at(rel.area)
  const dev = at(rel.developer)
  const say = (title: string, facts: string[], end = '') => ({ title, desc: short.length >= 40 ? cut(short, DESC) : fit(facts, DESC, end) })

  if (kind === 'property') {
    const base = { type: d.type, beds: d.bedrooms, purpose: d.purpose }
    const t = (p: Pair | null, a: Pair | null) => unitTitle({ ...base, project: p, area: a })?.[i]
    const title = firstFit([t(rel.project, rel.area), t(null, rel.area), t(rel.project, null), own], TITLE)
    const b = Number(d.bathrooms) || 0
    const baths = !b ? '' : en ? `${sep}${b} bathroom${b > 1 ? 's' : ''}` : `${sep}${b === 1 ? 'حمام' : b === 2 ? 'حمامين' : `${b} ${b <= 10 ? 'حمامات' : 'حمام'}`}`
    const rent = d.purpose === 'rent'
    const f = names(d.features, en)
    return say(title, [
      t(rel.project, rel.area) || own,
      d.size ? (en ? `, ${num(d.size)} sqft` : `، ${num(d.size)} قدم`) : '',
      baths,
      d.price ? (en ? `, AED ${num(d.price)}${rent ? ' a year' : ''}` : `، ${rent ? 'إيجار' : 'بسعر'} ${num(d.price)} درهم${rent ? ' في السنة' : ''}`) : '',
      '.',
      f.length ? ` ${f.join(sep)}.` : '',
    ], END[i])
  }
  if (kind === 'project') {
    const inArea = area ? (en ? ` in ${area}` : ` في ${area}`) : ''
    const byDev = dev ? (en ? ` by ${dev}` : ` من ${dev}`) : ''
    const types = ((d.propertyTypes as string[]) || []).map((v) => propertyTypeOptions.find((o) => o.value === v)?.label[en ? 'en' : 'ar'] || '').filter(Boolean).slice(0, 3)
    const handover = str(en ? d.handoverEn || d.handover : d.handover)
    return say(firstFit([own + inArea + byDev, own + inArea, own], TITLE), [
      own + inArea + byDev,
      types.length ? `: ${types.join(sep)}` : '',
      d.startingPrice ? (en ? `, from AED ${num(d.startingPrice)}` : `، الأسعار تبدأ من ${num(d.startingPrice)} درهم`) : '',
      // an Arabic date never goes into the English text
      handover && d.status !== 'ready' && !(en && /[\u0600-\u06FF]/.test(handover)) ? (en ? `, handover ${handover}` : `، التسليم ${handover}`) : '',
      '.',
    ], END[i])
  }
  if (kind === 'area') {
    const f = names(d.features, en)
    return say(
      firstFit(en ? [`${own}: homes for sale and rent, prices and guide`, `${own}: homes for sale and rent`, own] : [`${own}: عقارات للبيع والإيجار وأسعار المنطقة`, `${own}: عقارات للبيع والإيجار`, own], TITLE),
      [en ? `${own} area guide: projects, available units, average prices and nearby services.` : `دليل ${own}: المشاريع والوحدات المتاحة ومتوسط الأسعار والخدمات القريبة.`, f.length ? ` ${f.join(sep)}.` : ''],
    )
  }
  return say(
    firstFit(en ? [`${own}: projects, prices and handover dates`, `${own}: projects and prices`, own] : [`${own}: المشاريع والأسعار ومواعيد التسليم`, `${own}: المشاريع والأسعار`, own], TITLE),
    [en ? `All ${own} projects in one place: prices, payment plans and available units.` : `كل مشاريع ${own} في مكان واحد: الأسعار وخطط الدفع والوحدات المتاحة.`, d.foundedYear ? (en ? ` Founded in ${d.foundedYear}.` : ` تأسست سنة ${d.foundedYear}.`) : ''],
  )
}

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v) || null
const arabic = (s: string) => /[\u0600-\u06FF]/.test(s)

export const seoAuto =
  (kind: Kind): CollectionBeforeChangeHook =>
  async ({ data, originalDoc, req, context }) => {
    if (!data || context?.enSync || (req.locale && req.locale !== 'ar')) return data
    const keep = { locale: req.locale, fallbackLocale: req.fallbackLocale }
    try {
      const d: Doc = { ...(originalDoc || {}), ...data }
      const name = async (collection: CollectionSlug, ref: unknown, key: string): Promise<Pair | null> => {
        const id = idOf(ref)
        if (!id) return null
        const r = (await req.payload.findByID({ collection, id, locale: 'all', depth: 0, overrideAccess: true, req, disableErrors: true })) as Doc | null
        const ar = str(r?.[key]?.ar)
        const en = str(r?.[`${key}En`]) || str(r?.[key]?.en)
        return ar ? [ar, en && !arabic(en) ? en : ''] : null
      }
      const listing = kind === 'property' || kind === 'project'
      const rel = {
        project: kind === 'property' ? await name('projects', d.project, 'title') : null,
        area: listing ? await name('areas', d.area, 'name') : null,
        developer: kind === 'project' ? await name('developers', d.developer, 'name') : null,
      }
      const seo: Doc = { ...(originalDoc?.seo || {}), ...(data.seo || {}) }
      const before: Doc = originalDoc?.seoAuto || {}
      const ar = write(kind, d, rel, 0)
      const en = write(kind, d, rel, 1)
      const next: Doc = { metaTitle: ar?.title || '', metaDescription: ar?.desc || '', metaTitleEn: en?.title || '', metaDescriptionEn: en?.desc || '' }
      for (const k of Object.keys(next)) {
        const now = str(seo[k])
        if (!now || now === str(before[k])) seo[k] = next[k] || null
      }
      data.seo = seo
      data.seoAuto = next
    } catch (e) {
      // a save never fails because of these texts
      console.error('[seoAuto]', kind, e)
    } finally {
      req.locale = keep.locale
      req.fallbackLocale = keep.fallbackLocale as PayloadRequest['fallbackLocale']
    }
    return data
  }
