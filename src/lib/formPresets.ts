/** One-tap choices for the admin forms (no server imports: client components read this too). */
export type Pair = [ar: string, en: string]

export const unitFeatures: Pair[] = [
  ['بلكونة', 'Balcony'], ['إطلالة على البحر', 'Sea view'], ['إطلالة على المدينة', 'City view'], ['إطلالة على برج خليفة', 'Burj Khalifa view'],
  ['دور عالي', 'High floor'], ['مطبخ مجهز', 'Fitted kitchen'], ['خزائن مدمجة', 'Built-in wardrobes'], ['غرفة خادمة', "Maid's room"],
  ['غرفة مكتب', 'Study room'], ['موقف سيارة', 'Parking space'], ['حديقة خاصة', 'Private garden'], ['حمام سباحة خاص', 'Private pool'], ['منزل ذكي', 'Smart home'],
]
export const amenities: Pair[] = [
  ['حمام سباحة', 'Swimming pool'], ['جيم', 'Gym'], ['منطقة ألعاب أطفال', "Kids' play area"], ['أمن 24 ساعة', '24-hour security'],
  ['مواقف سيارات', 'Parking'], ['استقبال', 'Reception'], ['حدائق', 'Gardens'], ['منطقة شواء', 'BBQ area'], ['سبا وساونا', 'Spa & sauna'],
  ['ملعب بادل', 'Padel court'], ['ممشى', 'Walking track'], ['محلات ومطاعم', 'Shops & restaurants'], ['مساحة عمل مشتركة', 'Co-working space'], ['وصول للشاطئ', 'Beach access'],
]
export const areaFeatures: Pair[] = [
  ['قريبة من المترو', 'Close to the metro'], ['على البحر', 'Waterfront'], ['مدارس قريبة', 'Schools nearby'], ['مناسبة للعائلات', 'Family friendly'],
  ['مطاعم وكافيهات', 'Restaurants & cafés'], ['مساحات خضراء', 'Green spaces'], ['منطقة هادية', 'Quiet area'], ['عائد إيجاري قوي', 'Strong rental returns'], ['تملك حر', 'Freehold'],
]
export const nearbyPlaces: Pair[] = [
  ['المترو', 'Metro station'], ['دبي مول', 'Dubai Mall'], ['مطار دبي الدولي', 'Dubai International Airport'], ['الشاطئ', 'Beach'],
  ['مدرسة', 'School'], ['مستشفى', 'Hospital'], ['مول', 'Mall'], ['سوبرماركت', 'Supermarket'],
]
export const tagPresets = { unitFeatures, amenities, areaFeatures }

/** booking / during construction / on handover */
export const paymentPlans: { name: string; split: [number, number, number] }[] = [
  { name: '80/20', split: [20, 60, 20] },
  { name: '70/30', split: [20, 50, 30] },
  { name: '60/40', split: [20, 40, 40] },
  { name: '50/50', split: [20, 30, 50] },
]
export const planSteps: Pair[] = [['عند الحجز', 'On booking'], ['أثناء الإنشاء', 'During construction'], ['عند التسليم', 'On handover']]

export const commercialTypes = ['commercial', 'office', 'shop', 'warehouse', 'factory']

const typeNames: Record<string, Pair> = {
  apartment: ['شقة', 'apartment'], villa: ['فيلا', 'villa'], townhouse: ['تاون هاوس', 'townhouse'], penthouse: ['بنتهاوس', 'penthouse'], studio: ['استوديو', 'studio'],
  commercial: ['وحدة تجارية', 'commercial unit'], office: ['مكتب', 'office'], shop: ['محل', 'shop'], warehouse: ['مخزن', 'warehouse'], factory: ['مصنع', 'factory'], land: ['أرض', 'land'],
}

/** «شقة بغرفتين نوم للبيع في مارينا فيستا، دبي مارينا، 1,350 قدم» and its English twin. Empty until the place is known. */
export function unitTitle(u: { type?: string; beds?: number | null; purpose?: string; size?: number | null; project?: Pair | null; area?: Pair | null }): Pair | null {
  const t = typeNames[u.type || '']
  if (!t || (!u.project && !u.area)) return null
  const studio = u.type === 'studio' || (u.type === 'apartment' && u.beds === 0)
  const n = studio || commercialTypes.includes(u.type!) || u.type === 'land' ? 0 : Number(u.beds) || 0
  const beds = !n ? '' : n === 1 ? ' بغرفة نوم' : n === 2 ? ' بغرفتين نوم' : n <= 10 ? ` ${n} غرف نوم` : ` ${n} غرفة نوم`
  const rent = u.purpose === 'rent'
  const place = [u.project?.[0], u.area?.[0]].filter(Boolean).join('، ')
  const size = u.size ? Number(u.size).toLocaleString('en-US') : ''
  const en = studio ? 'studio' : `${n ? `${n}-bedroom ` : ''}${t[1]}`
  // a place without an English name is left out of the English title
  const placeEn = [u.project?.[1], u.area?.[1]].filter((x) => x && !/[\u0600-\u06FF]/.test(x)).join(', ')
  return [
    `${studio ? 'استوديو' : t[0]}${beds} ${rent ? 'للإيجار' : 'للبيع'} في ${place}${size ? `، ${size} قدم` : ''}`,
    placeEn ? `${en[0].toUpperCase()}${en.slice(1)} for ${rent ? 'rent' : 'sale'} in ${placeEn}${size ? `, ${size} sqft` : ''}` : '',
  ]
}
