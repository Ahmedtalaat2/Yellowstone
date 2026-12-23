/**
 * "Help me choose": the kinds of buyers and renters seen in the Dubai market, and the questions each one needs.
 * Family buyers care about bedrooms, villas and schools / mosques / parks nearby; first-time buyers about price,
 * a short commute (metro) and paying over time; rental investors about yield and a ready unit; growth investors
 * about off-plan payment plans and handover; Golden Visa buyers about the AED 2M line; tenants about yearly rent.
 */
type L = 'ar' | 'en'
export type PickerOpt = { v: string; l: string; d?: string }
export type PickerStep = { key: string; q: string; hint?: string; opts: PickerOpt[]; multi?: boolean }

export const pickerSegments = (lang: L): PickerOpt[] => {
  const ar = lang !== 'en'
  return [
    { v: 'family', l: ar ? 'عيلة عايزة تسكن' : 'A family looking for a home', d: ar ? 'غرف كفاية، مدارس وحدايق قريبة' : 'Enough rooms, schools and parks nearby' },
    { v: 'first', l: ar ? 'أول بيت ليا' : 'My first home', d: ar ? 'لوحدي أو متجوز جديد' : 'Single or a young couple' },
    { v: 'income', l: ar ? 'مستثمر عايز دخل إيجار' : 'Investor: rental income', d: ar ? 'أعلى عائد سنوي' : 'Best yearly return' },
    { v: 'growth', l: ar ? 'مستثمر على الخارطة' : 'Investor: off-plan growth', d: ar ? 'أقساط مريحة وسعر يكبر' : 'Easy instalments, value growth' },
    { v: 'golden', l: ar ? 'عايز الإقامة الذهبية' : 'I want the Golden Visa', d: ar ? 'عقار بـ 2 مليون أو أكتر' : 'Property of AED 2M or more' },
    { v: 'tenant', l: ar ? 'عايز أأجّر سكن' : 'I want to rent a home', d: ar ? 'إيجار سنوي' : 'Yearly rent' },
  ]
}

const needs = (lang: L): PickerOpt[] => {
  const ar = lang !== 'en'
  return [
    { v: 'school', l: ar ? '🏫 مدارس' : '🏫 Schools' },
    { v: 'mosque', l: ar ? '🕌 مسجد' : '🕌 Mosque' },
    { v: 'park', l: ar ? '🌳 حدايق' : '🌳 Parks' },
    { v: 'hospital', l: ar ? '🏥 مستشفى' : '🏥 Hospital' },
    { v: 'mall', l: ar ? '🛒 مول وسوبرماركت' : '🛒 Mall & shops' },
    { v: 'metro', l: ar ? '🚇 مترو ومواصلات' : '🚇 Metro' },
    { v: 'beach', l: ar ? '🏖️ بحر' : '🏖️ Beach' },
    { v: 'university', l: ar ? '🎓 جامعة' : '🎓 University' },
  ]
}

const saleBudgets = (lang: L, from = 0): PickerOpt[] => {
  const ar = lang !== 'en'
  const all: PickerOpt[] = [
    { v: '0-800000', l: ar ? 'لحد 800 ألف' : 'Up to 800k' },
    { v: '800000-1500000', l: ar ? '800 ألف – 1.5 مليون' : '800k – 1.5M' },
    { v: '1500000-2000000', l: ar ? '1.5 – 2 مليون' : '1.5M – 2M' },
    { v: '2000000-3500000', l: ar ? '2 – 3.5 مليون' : '2M – 3.5M' },
    { v: '3500000-6000000', l: ar ? '3.5 – 6 مليون' : '3.5M – 6M' },
    { v: '6000000-', l: ar ? 'أكتر من 6 مليون' : 'Over 6M' },
  ]
  return all.filter((o) => Number(o.v.split('-')[0]) >= from)
}

const area = (lang: L, areas: PickerOpt[], best?: string): PickerStep => ({
  key: 'a',
  q: lang === 'en' ? 'Do you have an area in mind?' : 'في دماغك منطقة معيّنة؟',
  opts: [{ v: 'any', l: best || (lang === 'en' ? 'No, suggest the best' : 'لا، رشّحلي الأنسب') }, ...areas],
})

export function pickerFlow(seg: string, lang: L, areas: PickerOpt[]): PickerStep[] {
  const ar = lang !== 'en'
  const need: PickerStep = { key: 'n', q: ar ? 'محتاج يكون قريب منك إيه؟' : 'What do you need close by?', hint: ar ? 'اختار كل اللي يهمّك' : 'Pick all that matter', opts: needs(lang), multi: true }
  const when: PickerStep = { key: 'c', q: ar ? 'محتاجه جاهز ولا ممكن تستنى؟' : 'Ready now or can you wait?', opts: [
    { v: 'ready', l: ar ? 'جاهز أستلمه على طول' : 'Ready now' },
    { v: 'offplan', l: ar ? 'على الخارطة بأقساط' : 'Off-plan with instalments' },
    { v: 'any', l: ar ? 'الاتنين ينفعوا' : 'Either' },
  ] }
  switch (seg) {
    case 'family':
      return [
        { key: 'r', q: ar ? 'عيلتك كام فرد؟' : 'How many in your family?', opts: [
          { v: '2', l: ar ? '3 أفراد' : '3 people' }, { v: '3', l: ar ? '4 – 5 أفراد' : '4 – 5 people' }, { v: '4', l: ar ? '6 أو أكتر' : '6 or more' },
        ] },
        { key: 't', q: ar ? 'تحب تسكن في إيه؟' : 'What kind of home?', opts: [
          { v: 'apartment', l: ar ? 'شقة' : 'Apartment' }, { v: 'villa', l: ar ? 'فيلا أو تاون هاوس' : 'Villa or townhouse' }, { v: 'any', l: ar ? 'أي حاجة مناسبة' : 'Whatever fits' },
        ] },
        { key: 'b', q: ar ? 'ميزانيتك قد إيه؟' : 'What is your budget?', opts: saleBudgets(lang) },
        need,
        area(lang, areas),
      ]
    case 'first':
      return [
        { key: 'r', q: ar ? 'محتاج كام أوضة نوم؟' : 'How many bedrooms?', opts: [
          { v: '0', l: ar ? 'استوديو' : 'Studio' }, { v: '1', l: ar ? 'أوضة واحدة' : '1 bedroom' }, { v: '2', l: ar ? 'أوضتين' : '2 bedrooms' },
        ] },
        { key: 'b', q: ar ? 'ميزانيتك قد إيه؟' : 'What is your budget?', opts: saleBudgets(lang).slice(0, 4) },
        when,
        need,
        area(lang, areas),
      ]
    case 'income':
      return [
        { key: 'b', q: ar ? 'هتستثمر بكام؟' : 'How much will you invest?', opts: saleBudgets(lang) },
        { key: 'c', q: ar ? 'عايز الإيجار يبدأ إمتى؟' : 'When should rent start?', opts: [
          { v: 'ready', l: ar ? 'على طول (جاهز)' : 'Right away (ready)' }, { v: 'any', l: ar ? 'ممكن أستنى' : 'I can wait' },
        ] },
        area(lang, areas, ar ? 'رشّحلي الأعلى عائد' : 'Show me the best yield'),
      ]
    case 'growth':
      return [
        { key: 'b', q: ar ? 'هتستثمر بكام؟' : 'How much will you invest?', opts: saleBudgets(lang) },
        { key: 'h', q: ar ? 'عايز تستلم إمتى؟' : 'When do you want handover?', opts: [
          { v: '1', l: ar ? 'خلال سنة' : 'Within a year' }, { v: '3', l: ar ? 'خلال 2 – 3 سنين' : 'In 2 – 3 years' }, { v: 'any', l: ar ? 'مش فارقة' : 'No preference' },
        ] },
        area(lang, areas),
      ]
    case 'golden':
      return [
        { key: 'b', q: ar ? 'ميزانيتك قد إيه؟' : 'What is your budget?', hint: ar ? 'الإقامة الذهبية 10 سنين محتاجة عقار بـ 2 مليون درهم أو أكتر' : 'The 10-year Golden Visa needs property worth AED 2M or more', opts: saleBudgets(lang, 2000000) },
        { key: 't', q: ar ? 'هتسكن فيه ولا هتأجّره؟' : 'Live in it or rent it out?', opts: [
          { v: 'live', l: ar ? 'هسكن فيه' : 'Live in it' }, { v: 'rent', l: ar ? 'هأجّره' : 'Rent it out' },
        ] },
        when,
        area(lang, areas),
      ]
    case 'tenant':
      return [
        { key: 'r', q: ar ? 'محتاج كام أوضة نوم؟' : 'How many bedrooms?', opts: [
          { v: '0', l: ar ? 'استوديو' : 'Studio' }, { v: '1', l: ar ? 'أوضة' : '1 bedroom' }, { v: '2', l: ar ? 'أوضتين' : '2 bedrooms' }, { v: '3', l: ar ? '3 أو أكتر' : '3 or more' },
        ] },
        { key: 'b', q: ar ? 'الإيجار في السنة قد إيه؟' : 'Yearly rent budget?', opts: [
          { v: '0-60000', l: ar ? 'لحد 60 ألف' : 'Up to 60k' }, { v: '60000-100000', l: ar ? '60 – 100 ألف' : '60k – 100k' }, { v: '100000-180000', l: ar ? '100 – 180 ألف' : '100k – 180k' }, { v: '180000-300000', l: ar ? '180 – 300 ألف' : '180k – 300k' }, { v: '300000-', l: ar ? 'أكتر من 300 ألف' : 'Over 300k' },
        ] },
        { key: 'f', q: ar ? 'مفروشة؟' : 'Furnished?', opts: [
          { v: 'yes', l: ar ? 'أيوه مفروشة' : 'Yes' }, { v: 'no', l: ar ? 'فاضية' : 'Unfurnished' }, { v: 'any', l: ar ? 'مش فارقة' : 'No preference' },
        ] },
        need,
        area(lang, areas),
      ]
  }
  return []
}

export const needLabel = (k: string, lang: L) => {
  const ar = lang !== 'en'
  const m: Record<string, [string, string]> = { school: ['مدرسة', 'School'], mosque: ['مسجد', 'Mosque'], park: ['حديقة', 'Park'], hospital: ['مستشفى', 'Hospital'], mall: ['مول', 'Mall'], metro: ['مترو', 'Metro'], beach: ['بحر', 'Beach'], university: ['جامعة', 'University'] }
  return m[k] ? m[k][ar ? 0 : 1] : k
}
