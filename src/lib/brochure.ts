import Anthropic from '@anthropic-ai/sdk'
import { jsonSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/json-schema'
import type { PayloadRequest } from 'payload'
import { propertyTypeOptions } from './options'

type Any = Record<string, any>
const types = propertyTypeOptions.map((o) => o.value)
const nul = (t: object) => ({ anyOf: [t, { type: 'null' }] })

const schema = {
  type: 'object',
  additionalProperties: false,
  required: ['titleAr', 'titleEn', 'summaryAr', 'summaryEn', 'developerName', 'areaName', 'status', 'startingPrice', 'handover', 'completionPercent', 'propertyTypes', 'bedroomsMin', 'bedroomsMax', 'sizeMin', 'sizeMax', 'paymentPlan', 'units', 'permitNumber'],
  properties: {
    titleAr: nul({ type: 'string' }), titleEn: nul({ type: 'string' }),
    summaryAr: nul({ type: 'string' }), summaryEn: nul({ type: 'string' }),
    developerName: nul({ type: 'string' }), areaName: nul({ type: 'string' }),
    status: nul({ type: 'string', enum: ['offplan', 'ready', 'upcoming'] }),
    startingPrice: nul({ type: 'integer' }), handover: nul({ type: 'string' }), completionPercent: nul({ type: 'integer' }),
    propertyTypes: { type: 'array', items: { type: 'string', enum: types } },
    bedroomsMin: nul({ type: 'integer' }), bedroomsMax: nul({ type: 'integer' }),
    sizeMin: nul({ type: 'integer' }), sizeMax: nul({ type: 'integer' }),
    paymentPlan: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['labelAr', 'labelEn', 'percent'], properties: { labelAr: { type: 'string' }, labelEn: { type: 'string' }, percent: { type: 'number' } } } },
    units: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['type', 'bedrooms', 'size', 'price'], properties: { type: nul({ type: 'string', enum: types }), bedrooms: nul({ type: 'integer' }), size: nul({ type: 'integer' }), price: nul({ type: 'integer' }) } } },
    permitNumber: nul({ type: 'string' }),
  },
} as const

const prompt = `This is a developer brochure for a Dubai property project. Fill the fields ONLY with what the brochure states.
- If something is not written in the brochure, use null (or an empty list). Never guess prices, dates, percentages or permit numbers.
- Prices in AED as whole numbers; sizes in sq ft (convert from m² by × 10.764 only if the brochure gives m²).
- bedrooms: 0 means studio. status: "offplan" if under construction, "ready" if completed, "upcoming" if not launched yet.
- titleAr / summaryAr in Modern Standard Arabic, titleEn / summaryEn in English; summary at most 200 characters, factual, no marketing superlatives.
- paymentPlan: the milestones with their percent, in order.`

/** Reads a brochure PDF with Claude and creates a DRAFT project. Every filled field is listed so staff review it before publishing. */
export async function draftFromBrochure(req: PayloadRequest, pdf: Buffer) {
  const client = new Anthropic()
  const res = await client.messages.parse({
    model: process.env.BROCHURE_MODEL || 'claude-opus-5-5',
    max_tokens: 8000,
    output_config: { effort: 'medium', format: jsonSchemaOutputFormat(schema) },
    messages: [{ role: 'user', content: [{ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdf.toString('base64') } }, { type: 'text', text: prompt }] }],
  })
  if (res.stop_reason === 'refusal' || !res.parsed_output) throw new Error('could not read the brochure')
  const o = res.parsed_output as Any

  const match = async (col: 'developers' | 'areas', name?: string | null) => {
    if (!name) return undefined
    const r = await req.payload.find({ collection: col, where: { name: { like: name.split(/\s+/).slice(0, 2).join(' ') } }, limit: 1, depth: 0, overrideAccess: true, locale: 'all' as never })
    return (r.docs[0]?.id as number | undefined) ?? undefined
  }
  const [developer, area] = await Promise.all([match('developers', o.developerName), match('areas', o.areaName)])

  const filled: string[] = []
  const put = (k: string, v: unknown) => { if (v != null && v !== '' && !(Array.isArray(v) && !v.length)) { filled.push(k); return v } return undefined }
  const ar: Any = {
    title: o.titleAr || o.titleEn || 'مشروع من بروشور',
    summary: put('summary', o.summaryAr),
    developer: put('developer', developer),
    area: put('area', area),
    status: put('status', o.status) || 'offplan',
    startingPrice: put('startingPrice', o.startingPrice),
    handover: put('handover', o.handover),
    completionPercent: put('completionPercent', o.completionPercent),
    propertyTypes: put('propertyTypes', o.propertyTypes),
    bedroomsMin: put('bedroomsMin', o.bedroomsMin),
    bedroomsMax: put('bedroomsMax', o.bedroomsMax),
    sizeFrom: put('sizeFrom', o.sizeMin),
    sizeTo: put('sizeTo', o.sizeMax),
    paymentPlan: put('paymentPlan', (o.paymentPlan || []).map((p: Any) => ({ label: p.labelAr, percent: p.percent }))),
    units: put('units', (o.units || []).map((u: Any) => ({ type: u.type, bedrooms: u.bedrooms, size: u.size, price: u.price }))),
    permitNumber: put('permitNumber', o.permitNumber),
  }
  filled.push('title')
  const doc = await req.payload.create({ collection: 'projects', draft: true, locale: 'ar', req, data: { ...ar, _status: 'draft', aiFilled: filled, aiReviewed: false } as never, context: { fromBrochure: true } })
  // English copies of the text fields (same rows, ids kept)
  const en: Any = { title: o.titleEn || ar.title, summary: o.summaryEn || undefined, handover: o.handover || undefined }
  const plan = (doc as Any).paymentPlan as Any[] | undefined
  if (plan?.length) en.paymentPlan = plan.map((p, i) => ({ id: p.id, label: o.paymentPlan[i]?.labelEn || p.label, percent: p.percent }))
  await req.payload.update({ collection: 'projects', id: doc.id, draft: true, locale: 'en', req, data: en as never, context: { fromBrochure: true } })
  return { id: doc.id, filled, missing: ['developer', 'area', 'startingPrice', 'handover', 'permitNumber', 'paymentPlan'].filter((k) => !filled.includes(k)) }
}
