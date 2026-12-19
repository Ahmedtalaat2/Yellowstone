import type { Lang } from './i18n'

/** Words for the platform parts (developer / area pages, filters, compare, costs, accounts, chat). */
const ar = {
  dev: {
    founded: 'سنة التأسيس', hq: 'المقر', dld: 'رقم التسجيل في دائرة الأراضي',
    delivered: 'مشاريع مسلّمة', ongoing: 'تحت الإنشاء', upcoming: 'قيد الإطلاق', avgDone: 'متوسط الإنجاز',
    areas: 'المناطق التي يعمل بها', projects: 'مشاريع المطوّر', units: 'الوحدات المتاحة من المطوّر', noUnits: 'لا توجد وحدات متاحة حالياً.',
    prices: 'تطور أسعار مشاريعه', tabs: { all: 'الكل', ready: 'مسلّمة', offplan: 'تحت الإنشاء', upcoming: 'قيد الإطلاق' },
  },
  area: {
    stats: 'المنطقة بالأرقام', projects: 'مشاريع', ready: 'جاهزة', offplan: 'تحت الإنشاء', upcoming: 'قيد الإطلاق',
    avgSale: 'متوسط سعر البيع', avgRent: 'متوسط الإيجار السنوي', change: 'تغيّر الأسعار',
    services: 'الخدمات في المنطقة', map: 'المنطقة على الخريطة', units: 'وحدات متاحة في المنطقة', min: 'دقيقة',
    kinds: { school: 'مدارس', university: 'جامعات', mosque: 'مساجد', hospital: 'مستشفيات وعيادات', park: 'مناطق خضراء', mall: 'مولات وسوبرماركت', metro: 'مواصلات', beach: 'شواطئ' } as Record<string, string>,
    sourceNote: 'محسوبة من الأسعار المنشورة على جسركس',
  },
  unit: {
    permit: 'رقم التصريح (تراخيصي)', permitHelp: 'يمكنك التحقق منه عبر خدمة «مضمون» من دائرة الأراضي والأملاك.',
    updated: 'آخر تحديث', golden: 'مؤهلة للإقامة الذهبية', goldenHelp: 'العقار بقيمة 2 مليون درهم أو أكثر يؤهل للإقامة الذهبية لمدة 10 سنوات.',
    total: 'التكلفة الكاملة التقريبية', price: 'سعر الوحدة', dld: 'رسوم دائرة الأراضي (4%)', totalSum: 'الإجمالي', totalNote: 'تُضاف رسوم إدارية بسيطة حسب نوع الصفقة. المصدر: دائرة الأراضي والأملاك.',
    service: 'رسوم الخدمة السنوية', perSqft: 'درهم/قدم²', sold: 'تم بيع هذه الوحدة', rented: 'تم تأجير هذه الوحدة', soldSub: 'شاهد وحدات مشابهة متاحة الآن بالأسفل.',
    similar: 'وحدات مشابهة', sameArea: 'في نفس المنطقة', map: 'المكان على الخريطة', cheques: 'عدد الشيكات', furnished: 'مفروشة',
    commercial: 'تفاصيل تجارية', zone: { freezone: 'فري زون', mainland: 'مين لاند' } as Record<string, string>, use: 'النشاط المسموح', power: 'الكهرباء', ceiling: 'ارتفاع السقف', loading: 'أماكن التحميل', kw: 'كيلووات', m: 'متر',
    compare: 'قارن', compared: 'ضمن المقارنة', call: 'اتصل', wa: 'واتساب', book: 'احجز معاينة',
  },
  filters: {
    title: 'فلتر', clear: 'مسح الكل', results: (n: number) => `${n} وحدة`, purpose: 'بيع أو إيجار', sale: 'للبيع', rent: 'للإيجار', any: 'الكل',
    category: 'سكني أو تجاري', residential: 'سكني', commercial: 'تجاري', type: 'النوع', area: 'المنطقة', developer: 'المطوّر',
    beds: 'الغرف', studio: 'استوديو', min: 'أقل سعر', max: 'أعلى سعر', apply: 'اعرض النتائج', sort: 'الترتيب',
    sorts: { new: 'الأحدث', low: 'الأرخص', high: 'الأغلى' } as Record<string, string>,
    empty: 'لا توجد وحدات بهذه الفلاتر.', emptyTry: (n: number, f: string) => `عند إزالة «${f}» ستظهر ${n} وحدة.`, emptyAsk: 'أو اسأل المساعد الذكي ليبحث لك.',
  },
  compare: {
    title: 'مقارنة الوحدات', empty: 'لم تضف وحدات للمقارنة بعد. اضغط «قارن» على أي وحدة (حتى 3).', remove: 'إزالة', bar: (n: number) => `${n} في المقارنة`, go: 'قارن الآن',
    rows: { price: 'السعر', size: 'المساحة', ppsf: 'سعر القدم', beds: 'الغرف', area: 'المنطقة', developer: 'المطوّر', status: 'الحالة', handover: 'التسليم', service: 'رسوم الخدمة' } as Record<string, string>,
  },
  wa: { unit: (t: string, ref?: string | null) => `مرحباً، أنا مهتم بالوحدة «${t}»${ref ? ` (رقم ${ref})` : ''}. أرجو إرسال التفاصيل.`, project: (t: string) => `مرحباً، أنا مهتم بمشروع «${t}». أرجو إرسال التفاصيل.`, dev: (t: string) => `مرحباً، أرغب في معرفة مشاريع ${t} المتاحة.`, area: (t: string) => `مرحباً، أبحث عن وحدة في ${t}.` },
}

const en: typeof ar = {
  dev: {
    founded: 'Founded', hq: 'Headquarters', dld: 'DLD registration no.',
    delivered: 'Delivered projects', ongoing: 'Under construction', upcoming: 'Upcoming', avgDone: 'Average completion',
    areas: 'Areas they build in', projects: 'Projects', units: 'Available units from this developer', noUnits: 'No units available right now.',
    prices: 'Their project prices over time', tabs: { all: 'All', ready: 'Delivered', offplan: 'Under construction', upcoming: 'Upcoming' },
  },
  area: {
    stats: 'The area in numbers', projects: 'Projects', ready: 'Ready', offplan: 'Under construction', upcoming: 'Upcoming',
    avgSale: 'Average sale price', avgRent: 'Average yearly rent', change: 'Price change',
    services: 'Services in the area', map: 'Area map', units: 'Available units in the area', min: 'min',
    kinds: { school: 'Schools', university: 'Universities', mosque: 'Mosques', hospital: 'Hospitals & clinics', park: 'Parks', mall: 'Malls & supermarkets', metro: 'Transport', beach: 'Beaches' },
    sourceNote: 'Based on prices published on Jisrix',
  },
  unit: {
    permit: 'Trakheesi permit no.', permitHelp: 'You can check it with the DLD “Madmoun” service.',
    updated: 'Last updated', golden: 'Golden Visa eligible', goldenHelp: 'A property worth AED 2M or more qualifies for the 10-year Golden Visa.',
    total: 'Approximate total cost', price: 'Unit price', dld: 'DLD fee (4%)', totalSum: 'Total', totalNote: 'Plus small admin fees depending on the deal. Source: Dubai Land Department.',
    service: 'Yearly service charge', perSqft: 'AED/sqft', sold: 'This unit is sold', rented: 'This unit is rented', soldSub: 'See similar units available now below.',
    similar: 'Similar units', sameArea: 'In the same area', map: 'Location', cheques: 'Cheques', furnished: 'Furnished',
    commercial: 'Commercial details', zone: { freezone: 'Free zone', mainland: 'Mainland' }, use: 'Allowed activity', power: 'Power', ceiling: 'Ceiling height', loading: 'Loading bays', kw: 'kW', m: 'm',
    compare: 'Compare', compared: 'In compare', call: 'Call', wa: 'WhatsApp', book: 'Book a viewing',
  },
  filters: {
    title: 'Filter', clear: 'Clear all', results: (n: number) => `${n} units`, purpose: 'Sale or rent', sale: 'For sale', rent: 'For rent', any: 'All',
    category: 'Residential or commercial', residential: 'Residential', commercial: 'Commercial', type: 'Type', area: 'Area', developer: 'Developer',
    beds: 'Beds', studio: 'Studio', min: 'Min price', max: 'Max price', apply: 'Show results', sort: 'Sort',
    sorts: { new: 'Newest', low: 'Lowest price', high: 'Highest price' },
    empty: 'No units match these filters.', emptyTry: (n: number, f: string) => `Remove “${f}” to see ${n} units.`, emptyAsk: 'Or ask the assistant to search for you.',
  },
  compare: {
    title: 'Compare units', empty: 'No units to compare yet. Tap “Compare” on any unit (up to 3).', remove: 'Remove', bar: (n: number) => `${n} in compare`, go: 'Compare now',
    rows: { price: 'Price', size: 'Size', ppsf: 'Price per sqft', beds: 'Beds', area: 'Area', developer: 'Developer', status: 'Status', handover: 'Handover', service: 'Service charge' },
  },
  wa: { unit: (t: string, ref?: string | null) => `Hello, I'm interested in “${t}”${ref ? ` (ref ${ref})` : ''}. Can you share more details?`, project: (t: string) => `Hello, I'm interested in “${t}”. Can you share more details?`, dev: (t: string) => `Hello, I'd like to know ${t}'s available projects.`, area: (t: string) => `Hello, I'm looking for a unit in ${t}.` },
}

export const tp2 = (lang: Lang) => (lang === 'en' ? en : ar)
