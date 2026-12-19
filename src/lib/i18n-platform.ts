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
  acct: {
    signIn: 'دخول', account: 'حسابي', title: 'سجّل دخولك بالبريد الإلكتروني', sub: 'سنرسل لك رمزاً من 6 أرقام، دون كلمة مرور.',
    saveTitle: 'احفظها في حسابك', saveSub: 'سجّل بالبريد الإلكتروني وسنبلغك عند تغيّر السعر أو طرح وحدات مشابهة.',
    email: 'البريد الإلكتروني', send: 'أرسل الرمز', code: 'الرمز', codeSent: (e: string) => `أرسلنا رمزاً من 6 أرقام إلى ${e}`, verify: 'دخول', resend: 'أرسل رمزاً جديداً', change: 'تغيير البريد', close: 'إغلاق',
    consent: 'أوافق على سياسة الخصوصية وعلى استلام رسائل حسب اهتماماتي', privacy: 'سياسة الخصوصية',
    errEmail: 'أدخل بريداً إلكترونياً صحيحاً.', errCode: 'الرمز غير صحيح، حاول مجدداً.', errExpired: 'انتهت صلاحية الرمز، اطلب رمزاً جديداً.', errMany: 'محاولات كثيرة، انتظر قليلاً.', errNet: 'حدثت مشكلة، حاول مجدداً.', errConsent: 'يلزم الموافقة على سياسة الخصوصية.',
    hello: (n: string) => `أهلاً${n ? ` ${n}` : ''}`, favs: 'المفضلة', noFavs: 'لم تحفظ أي وحدة أو مشروع بعد.', searches: 'عمليات البحث المحفوظة', noSearches: 'لا توجد عمليات بحث محفوظة. احفظ أي بحث من صفحة الوحدات.',
    emails: 'الرسائل', freq: { instant: 'فور حدوثها', weekly: 'مرة أسبوعياً', monthly: 'مرة شهرياً', off: 'إيقاف الرسائل' } as Record<string, string>,
    name: 'الاسم', phone: 'الموبايل (اختياري)', save: 'حفظ', saved: 'تم الحفظ ✓', logout: 'خروج', del: 'حذف حسابي وبياناتي', delSure: 'هل أنت متأكد؟ سيُحذف حسابك وجميع بياناتك.', delYes: 'نعم، احذف', no: 'لا',
    saveSearch: 'أبلغني عند طرح وحدات مشابهة', searchSaved: 'تم حفظ البحث ✓', unsubscribed: 'أوقفنا الرسائل. يمكنك تفعيلها من هنا في أي وقت.',
    continue: 'أكمل من حيث توقفت', newForYou: 'جديد في المناطق التي تتابعها', drops: 'انخفض سعر عقار أعجبك',
  },
  market: {
    nav: 'السوق', title: 'سوق عقارات دبي', sub: 'أرقام شهرية من بيانات دائرة الأراضي والأملاك في دبي، لكل منطقة.',
    sale: 'بيع', rent: 'إيجار', area: 'المنطقة', perSqft: 'درهم/قدم²', avgPrice: 'متوسط السعر', avgRent: 'متوسط الإيجار السنوي',
    mom: 'شهري', yoy: 'سنوي', deals: 'صفقات', volume: 'قيمة الصفقات', trend: '12 شهر', yield: 'العائد الإيجاري',
    sorts: { volume: 'الأكثر تداولاً', up: 'الأكثر ارتفاعاً', down: 'الأكثر انخفاضاً', yield: 'أعلى عائد' } as Record<string, string>,
    index: 'مؤشر السوق', month: 'آخر شهر', total: 'إجمالي الصفقات', source: 'المصدر: دائرة الأراضي والأملاك في دبي (بيانات مفتوحة)، أرقام مجمّعة شهرياً',
    empty: 'أرقام السوق ستظهر هنا فور تشغيل الربط مع بيانات دبي المفتوحة.', noArea: 'منطقة غير مضافة بعد',
    areaBlock: 'السوق في المنطقة', disclaimer: 'الأرقام للاسترشاد فقط وليست تقييماً لوحدة بعينها.',
  },
  map: {
    nav: 'الخريطة', title: 'خريطة المشاريع', sub: 'كل مشاريعنا على الخريطة. اختر مطوراً أو منطقة أو حالة.',
    all: 'الكل', developer: 'المطور', area: 'المنطقة', status: 'الحالة', count: (n: number) => `${n} مشروع على الخريطة`,
    open: 'عرض المشروع', devMap: 'مشاريع المطور على الخريطة', areaMap: 'مشاريع المنطقة على الخريطة', none: 'لا توجد مشاريع بموقع محدد بعد.',
  },
  privacyBar: { text: 'نستخدم إحصاءات بسيطة دون ملفات تعريف إعلانية لتحسين الموقع.', more: 'سياسة الخصوصية', ok: 'حسناً' },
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
  acct: {
    signIn: 'Sign in', account: 'My account', title: 'Sign in with your e-mail', sub: 'We send you a 6-digit code. No password.',
    saveTitle: 'Save it to your account', saveSub: 'Sign in with your e-mail and we tell you when the price changes or similar units come out.',
    email: 'E-mail', send: 'Send the code', code: 'Code', codeSent: (e: string) => `We sent a 6-digit code to ${e}`, verify: 'Sign in', resend: 'Send a new code', change: 'Change e-mail', close: 'Close',
    consent: 'I agree to the privacy policy and to e-mails about my interests', privacy: 'Privacy policy',
    errEmail: 'Enter a valid e-mail.', errCode: 'Wrong code, try again.', errExpired: 'The code expired, ask for a new one.', errMany: 'Too many tries, wait a little.', errNet: 'Something went wrong, try again.', errConsent: 'Please accept the privacy policy.',
    hello: (n: string) => `Hello${n ? ` ${n}` : ''}`, favs: 'Your favourites', noFavs: 'You have not saved any unit or project yet.', searches: 'Saved searches', noSearches: 'No saved searches. Save one from the units page.',
    emails: 'E-mails', freq: { instant: 'As it happens', weekly: 'Weekly', monthly: 'Monthly', off: 'Stop e-mails' },
    name: 'Name', phone: 'Phone (optional)', save: 'Save', saved: 'Saved ✓', logout: 'Sign out', del: 'Delete my account and data', delSure: 'Sure? Your account and all your data will be deleted.', delYes: 'Yes, delete', no: 'No',
    saveSearch: 'Tell me when similar units come out', searchSaved: 'Search saved ✓', unsubscribed: 'E-mails stopped. You can turn them back on here any time.',
    continue: 'Continue where you left off', newForYou: 'New in the areas you follow', drops: 'Price dropped on something you liked',
  },
  market: {
    nav: 'Market', title: 'Dubai property market', sub: 'Monthly figures per area from Dubai Land Department data.',
    sale: 'Sale', rent: 'Rent', area: 'Area', perSqft: 'AED/sqft', avgPrice: 'Average price', avgRent: 'Average annual rent',
    mom: 'Monthly', yoy: 'Yearly', deals: 'Deals', volume: 'Deal value', trend: '12 months', yield: 'Rental yield',
    sorts: { volume: 'Most traded', up: 'Top gainers', down: 'Top losers', yield: 'Highest yield' } as Record<string, string>,
    index: 'Market index', month: 'Latest month', total: 'Total deals', source: 'Source: Dubai Land Department (open data), summed monthly',
    empty: 'Market figures will appear here once the Dubai open data link is running.', noArea: 'Area not added yet',
    areaBlock: 'Market in this area', disclaimer: 'Figures are a guide only, not a valuation of any unit.',
  },
  map: {
    nav: 'Map', title: 'Projects map', sub: 'All our projects on the map. Pick a developer, area or status.',
    all: 'All', developer: 'Developer', area: 'Area', status: 'Status', count: (n: number) => `${n} projects on the map`,
    open: 'View project', devMap: "Developer's projects on the map", areaMap: 'Projects in this area on the map', none: 'No projects with a location yet.',
  },
  privacyBar: { text: 'We use simple analytics, with no advertising cookies, to improve the site.', more: 'Privacy policy', ok: 'OK' },
  wa: { unit: (t: string, ref?: string | null) => `Hello, I'm interested in “${t}”${ref ? ` (ref ${ref})` : ''}. Can you share more details?`, project: (t: string) => `Hello, I'm interested in “${t}”. Can you share more details?`, dev: (t: string) => `Hello, I'd like to know ${t}'s available projects.`, area: (t: string) => `Hello, I'm looking for a unit in ${t}.` },
}

export const tp2 = (lang: Lang) => (lang === 'en' ? en : ar)
