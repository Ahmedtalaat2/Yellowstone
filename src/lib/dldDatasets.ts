/**
 * The other Dubai Land Department open-data files (besides sales / rents / valuations, which are summed
 * per area × month by DldAggregator): projects, brokers and developers are kept as lists; lands,
 * buildings and units are counted per area (the stock of each area). Column names are matched loosely
 * (the DLD website CSV in Arabic or English, or the Dubai Pulse files), with or without _EN / _AR.
 */
import { normHead } from './dldAggregate'

export type Dataset = 'sale' | 'rent' | 'valuation' | 'project' | 'broker' | 'developer' | 'land' | 'building' | 'unit'
export const LIST_SETS = ['project', 'broker', 'developer'] as const
export const STOCK_SETS = ['land', 'building', 'unit'] as const
export type ListSet = (typeof LIST_SETS)[number]
export type StockSet = (typeof STOCK_SETS)[number]

/** Index of the first header matching a name, the name + en / ar, or (for loose names) starting with it. */
function col(heads: string[], names: string[]): number {
  for (const n of names) {
    for (const v of [n, `${n}en`, `${n}ar`]) { const i = heads.indexOf(v); if (i >= 0) return i }
  }
  return -1
}

/** Which DLD file this is, from its header row (null when the header does not tell). */
export function detectDataset(raw: string[]): Dataset | null {
  const h = raw.map(normHead)
  const has = (...n: string[]) => col(h, n) >= 0
  if (has('brokernumber', 'brokerid')) return 'broker'
  if (has('projectnumber', 'projectid') && has('developername', 'developernumber', 'percentcompleted', 'completed', 'projectstatus')) return 'project'
  if (has('developernumber', 'developerid') && !has('projectnumber')) return 'developer'
  if (has('propertytotalvalue')) return 'valuation'
  if (has('unitnumber', 'roomtype', 'balconyarea')) return 'unit'
  if (has('builtuparea', 'buidlinglevels', 'buildinglevels', 'elevators', 'swimmingpools', 'flats')) return 'building'
  if (has('landtype', 'landtypeen') && !has('transvalue', 'amount', 'annualamount', 'procedurearea')) return 'land'
  if (has('annualamount', 'contractamount')) return 'rent'
  return has('transvalue', 'transactionnumber', 'transactionid', 'actualworth', 'amount') ? 'sale' : null
}

/** Fields kept per list row. Text fields come in the file's language; numbers and dates are shared. */
export const LIST_FIELDS: Record<ListSet, { number: string[]; name: string[]; text: Record<string, string[]>; plain: Record<string, string[]> }> = {
  project: {
    number: ['projectnumber', 'projectid'],
    name: ['projectname', 'project'],
    text: { developer: ['developername', 'developer'], area: ['areaname', 'area'], status: ['projectstatus'], type: ['projecttype', 'prjtype'], master: ['masterproject'], zone: ['zoneauthority', 'zone'] },
    plain: { developerNumber: ['developernumber'], start: ['projectstartdate', 'startdate'], end: ['projectenddate', 'enddate'], completion: ['completiondate'], percent: ['percentcompleted', 'completed', 'completedpercent'], units: ['noofunits', 'totalunits', 'cntunit'], villas: ['noofvillas', 'totalvillas', 'cntvilla'], buildings: ['noofbuildings', 'totalbuildings', 'cntbuilding'], lands: ['nooflands', 'totallands', 'cntland'], value: ['projectvalue'] },
  },
  broker: {
    number: ['brokernumber', 'brokerid'],
    name: ['brokername', 'broker'],
    text: { office: ['realestatename', 'realestate', 'officename', 'companyname'] },
    plain: { officeNumber: ['realestatenumber', 'officenumber'], licenseStart: ['licensestartdate'], licenseEnd: ['licenseenddate'] },
  },
  developer: {
    number: ['developernumber', 'developerid'],
    name: ['developername', 'developer'],
    text: { legalStatus: ['legalstatus', 'legaltype'], licenseType: ['licensetype'], licenseSource: ['licensesource'] },
    plain: { registered: ['registrationdate'], licenseNumber: ['licensenumber'], licenseIssue: ['licenseissuedate'], licenseExpiry: ['licenseexpirydate'] },
  },
}

export type ListRow = { number: string; name: string; text: Record<string, string>; plain: Record<string, string> }

/** Maps the header row once, then turns each CSV row into a ListRow. */
export function listReader(set: ListSet, raw: string[]) {
  const h = raw.map(normHead)
  const f = LIST_FIELDS[set]
  const iNum = col(h, f.number), iName = col(h, f.name)
  const iText = Object.fromEntries(Object.entries(f.text).map(([k, v]) => [k, col(h, v)]))
  const iPlain = Object.fromEntries(Object.entries(f.plain).map(([k, v]) => [k, col(h, v)]))
  const ok = iNum >= 0 && iName >= 0
  const read = (c: string[]): ListRow | null => {
    const number = String(c[iNum] ?? '').trim(), name = String(c[iName] ?? '').trim()
    if (!number || !name) return null
    const pick = (m: Record<string, number>) => Object.fromEntries(Object.entries(m).filter(([, i]) => i >= 0).map(([k, i]) => [k, String(c[i] ?? '').trim()]).filter(([, v]) => v))
    return { number, name, text: pick(iText), plain: pick(iPlain) }
  }
  return { ok, read }
}

/** Counts lands / buildings / units per area and sub-type. */
export class StockCounter {
  private iArea: number
  private iSub: number
  private iFree: number
  ok: boolean
  read = 0
  used = 0
  private by = new Map<string, { area: string; count: number; freehold: number; subs: Record<string, number> }>()
  constructor(public set: StockSet, raw: string[]) {
    const h = raw.map(normHead)
    this.iArea = col(h, ['areaname', 'area'])
    this.iSub = col(h, set === 'land' ? ['landtype', 'propertysubtype', 'propsubtype', 'propsbtype', 'landsubtype'] : ['propertysubtype', 'propsubtype', 'propsbtype', 'roomtype', 'buildingtype'])
    this.iFree = col(h, ['isfreehold', 'freehold'])
    this.ok = this.iArea >= 0
  }
  add(c: string[]) {
    this.read++
    const area = String(c[this.iArea] ?? '').trim()
    if (!area) return
    const k = area.toLowerCase()
    let a = this.by.get(k)
    if (!a) { a = { area, count: 0, freehold: 0, subs: {} }; this.by.set(k, a) }
    a.count++
    const free = this.iFree >= 0 ? String(c[this.iFree] ?? '') : ''
    if (/^(free|حر|true|1|yes|نعم)/i.test(free.trim())) a.freehold++
    const sub = this.iSub >= 0 ? String(c[this.iSub] ?? '').trim() : ''
    if (sub) a.subs[sub] = (a.subs[sub] || 0) + 1
    this.used++
  }
  rows() { return [...this.by.values()].map((a) => ({ areaName: a.area, kind: this.set, count: a.count, freehold: a.freehold, subs: a.subs })) }
}
