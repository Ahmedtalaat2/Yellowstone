export const langs = ['ar', 'en'] as const
export type Lang = (typeof langs)[number]
export const isLang = (v?: string | null): v is Lang => v === 'ar' || v === 'en'
export const asLang = (v?: string | null): Lang => (v === 'en' ? 'en' : 'ar')

/** Localized path: Arabic stays at the root, English lives under /en. */
export const lp = (lang: Lang, path: string) => {
  if (lang === 'ar') return path
  if (path === '/') return '/en'
  return `/en${path}`
}

/** Same page in the other language (for the switcher). */
export const switchPath = (path: string, to: Lang) => {
  const bare = path === '/en' ? '/' : path.startsWith('/en/') ? path.slice(3) : path
  return lp(to, bare)
}

const ar = {
  dir: 'rtl',
  brand: 'جسركس العقارية',
  nav: {
    home: 'الرئيسية', projects: 'المشاريع', units: 'الوحدات', offplan: 'على الخارطة', ready: 'جاهز للسكن', areas: 'المناطق',
    developers: 'المطوّرون', blog: 'المدونة', about: 'من نحن', contact: 'تواصل معنا', properties: 'العقارات', explore: 'المناطق والمطوّرون', market: 'تحليل السوق', company: 'عن جسركس', book: 'احجز استشارة', menu: 'القائمة',
    main: 'القائمة الرئيسية', mobile: 'قائمة الموبايل', switchTo: 'English', switchLabel: 'View the site in English',
  },
  footer: {
    about: 'شركة وساطة عقارية في دبي، نرافقك في البيع والشراء والتأجير والاستثمار بشفافية كاملة.',
    rera: 'رقم الترخيص (RERA):',
    projects: 'المشاريع', offplan: 'مشاريع على الخارطة', ready: 'عقارات جاهزة للسكن', villas: 'فلل', apartments: 'شقق', rent: 'للإيجار',
    company: 'الشركة', contact: 'تواصل معنا', rights: 'جميع الحقوق محفوظة.',
  },
  wa: { hello: 'مرحباً، أرغب في الاستفسار عن مشاريعكم', label: 'تواصل عبر واتساب', project: (t: string) => `مرحباً، أرغب في معرفة تفاصيل مشروع ${t}` },
  search: {
    tabsLabel: 'نوع البحث', all: 'الكل', offplan: 'على الخارطة', ready: 'جاهز للسكن', rent: 'للإيجار',
    location: 'الموقع', placeholder: 'موقع المنطقة أو المشروع', type: 'النوع', beds: 'الغرف', price: 'السعر', go: 'بحث',
    popular: 'الأكثر بحثاً', studio: 'استوديو',
    types: [['apartment', 'شقة'], ['villa', 'فيلا'], ['townhouse', 'تاون هاوس'], ['penthouse', 'بنتهاوس'], ['studio', 'استوديو'], ['commercial', 'تجاري']] as [string, string][],
    upTo: (n: number) => `حتى ${n} مليون`,
  },
  card: {
    featured: 'مميز', photos: (n: number) => `${n} ${n >= 3 && n <= 10 ? 'صور' : 'صورة'}`, from: 'يبدأ من', price: 'السعر', onRequest: 'عند الطلب',
    priceOnRequest: 'السعر عند الطلب', handover: 'التسليم', whatsapp: 'واتساب', call: 'اتصال', read: 'اقرأ المقال',
    like: (t: string) => `أعجبني ${t}`, unlike: (t: string) => `إلغاء الإعجاب بـ ${t}`,
  },
  form: {
    name: 'الاسم الكامل', nameL: 'الاسم', phone: 'رقم الجوال', budget: 'الميزانية',
    budgets: ['أقل من مليون درهم', '1 - 2 مليون درهم', '2 - 5 مليون درهم', 'أكثر من 5 مليون درهم'],
    area: 'المنطقة المفضلة', time: 'أفضل وقت للتواصل', times: ['صباحاً', 'بعد الظهر', 'مساءً'],
    email: 'البريد الإلكتروني (اختياري)', emailL: 'البريد الإلكتروني', message: 'كيف يمكننا مساعدتك؟', messageL: 'الرسالة',
    sending: 'جارٍ الإرسال…', err: 'تعذّر الإرسال، حاول مرة أخرى أو راسلنا على واتساب.', badPhone: 'اكتب رقم موبايل صحيح.',
    viewing: { btn: 'احجز معاينة خاصة', ok: 'تم استلام طلبك. سيتواصل معك أحد مستشارينا خلال وقت قصير.' },
    recommendations: { btn: 'أرسلوا لي الترشيحات', ok: 'شكراً لك! سنرسل لك أنسب المشاريع على واتساب قريباً.' },
    contact: { btn: 'إرسال', ok: 'تم إرسال رسالتك بنجاح، وسنعود إليك في أقرب وقت.' },
    brochure: { btn: 'أرسلوا لي البروشور', ok: 'تم! سيصلك البروشور وخطة السداد على واتساب.' },
  },
  calc: {
    title: 'حاسبة التمويل العقاري', price: 'سعر العقار (درهم)', pricePh: 'اكتب سعر الوحدة', down: 'الدفعة المقدمة',
    years: 'مدة التمويل', yearsN: (n: number) => `${n} سنة`, rate: 'نسبة الفائدة السنوية', monthly: 'القسط الشهري التقريبي',
    note: 'تقدير استرشادي فقط، والقيمة النهائية حسب البنك.',
  },
  units: { aed: 'درهم', sqft: 'قدم²', studio: 'استوديو', bed1: 'غرفة نوم', bed2: 'غرفتا نوم', beds: (n: number) => `${n} ${n >= 3 && n <= 10 ? 'غرف نوم' : 'غرفة نوم'}`, range: (a: string, b: number) => `${a} - ${b} غرف`, minutes: 'دقيقة' },
  home: {
    heroTitle: 'استثمارك في الإمارات', heroHi: 'يبدأ من هنا', heroAlt: 'أفق دبي وبرج خليفة وقت الغروب',
    featured: 'مشاريع مختارة', featuredSub: 'أبرز المشاريع في دبي، اخترناها لك بعناية.', unitsSub: 'وحدات جاهزة للبيع والإيجار، محدّثة باستمرار.', byAreaSub: 'اعرف كل منطقة: مشاريعها وأسعارها وخدماتها.', fromBlogSub: 'أخبار السوق ونصايح تساعدك تقرر صح.', allProjects: 'جميع المشاريع', empty: 'لا توجد مشاريع منشورة بعد. أضف أول مشروع من لوحة التحكم.',
    byArea: 'تصفّح حسب المنطقة', allAreas: 'جميع المناطق', discover: 'اكتشف المشاريع',
    whyTitle: 'لماذا نحن؟', visionTitle: 'رؤيتنا', vision: 'أن يكون كل قرار عقاري في الإمارات واضحًا ومطمئنًا.', visionSub: 'معلومة صحيحة، وسعر مفهوم، ومستشار يبقى معك حتى تستلم المفتاح.', visionMore: 'تعرّف على جسركس', whyTag: 'عقارك يستحق قرارًا مدروسًا، وشريكًا يعرف سوق الإمارات',
    why: [
      ['فهم حقيقي للسوق', 'نساعدك على فهم المناطق والأسعار والفرص العقارية في الإمارات العربية المتحدة، ونقدّم لك معلومات واضحة تساعدك على المقارنة واتخاذ قرار مدروس.'],
      ['حلول عقارية متكاملة', 'من شراء العقارات وبيعها إلى التأجير وإدارة الأملاك، نوفّر لك خدمات عقارية تغطي احتياجاتك في مكان واحد.'],
      ['اهتمام بأهدافك', 'لا نقدّم لك مجرد قائمة عقارات، بل نفهم ميزانيتك واحتياجاتك وهدفك، ثم نساعدك في الوصول إلى الخيارات الأقرب لما تبحث عنه.'],
      ['متابعة من البداية للنهاية', 'نتابع معك مراحل البحث والمعاينة والتفاوض وإتمام الإجراءات، لتكون على اطلاع بكل خطوة حتى اكتمال معاملتك العقارية.'],
    ],
    rera: 'رقم الترخيص RERA:',
    fromBlog: 'من المدونة', allPosts: 'جميع المقالات',
    leadTitle: 'لم تجد ما تبحث عنه؟', leadSub: 'أخبرنا بميزانيتك والمنطقة المفضلة، وسنرسل لك أنسب ثلاثة خيارات عبر واتساب.',
    leadNote: 'بياناتك تُستخدم فقط للتواصل معك بخصوص طلبك.',
  },
  list: {
    title: 'المشاريع العقارية', count: (n: number) => `${n} ${n >= 3 && n <= 10 ? 'مشاريع مطابقة' : 'مشروع مطابق'} لبحثك`, filter: 'تصفية النتائج', search: 'بحث',
    searchPh: 'مشروع، منطقة، مطوّر', status: 'الحالة', type: 'نوع العقار', area: 'المنطقة', allAreas: 'جميع المناطق',
    developer: 'المطوّر', allDevs: 'جميع المطوّرين', beds: 'غرف النوم', anyBeds: 'أي عدد', min: 'من (درهم)', max: 'إلى (درهم)',
    show: 'عرض النتائج', clear: 'مسح الفلاتر', showing: (a: number, b: number) => `عرض ${a} من ${b}`,
    newest: 'الأحدث', low: 'السعر: الأقل', high: 'السعر: الأعلى', none: 'لا توجد نتائج مطابقة',
    noneSub: 'جرّب تعديل الفلاتر، أو تواصل معنا وسنبحث لك عن الخيار المناسب.', pages: 'الصفحات',
    metaTitle: 'المشاريع العقارية في دبي والإمارات',
    metaDesc: 'ابحث في جميع المشاريع المتاحة: شقق وفلل وتاون هاوس على الخارطة وجاهزة للسكن، مع الأسعار وخطط السداد الرسمية.',
  },
  project: {
    in: (t: string, a: string) => `${t} في ${a}`, metaDesc: (t: string) => `تفاصيل مشروع ${t}: الأسعار، خطة السداد، المساقط والموقع.`,
    overview: 'نظرة عامة', payment: 'خطة السداد', units: 'الوحدات', plans: 'المساقط', amenities: 'المرافق', location: 'الموقع',
    by: 'بواسطة', askWa: 'استفسر عبر واتساب', photo: (t: string, i: number) => `${t} - صورة ${i}`,
    priceFrom: 'السعر يبدأ من', beds: 'غرف النوم', size: 'المساحة', handover: 'التسليم', ready: 'جاهز',
    about: 'عن المشروع', video: 'فيديو المشروع', planNote: 'حسب خطة السداد الرسمية المعلنة من المطوّر، وقد تتغير دون إشعار مسبق.',
    unitsTitle: 'الوحدات المتاحة', th: ['النوع', 'غرف النوم', 'المساحة', 'السعر يبدأ من'], askUnit: 'اطلب التفاصيل ←',
    unitMsg: (type: string, beds: string, t: string) => `مرحباً، أرغب في تفاصيل وحدة ${type} ${beds} غرف في مشروع ${t}`,
    plan: 'مسقط', amenTitle: 'المرافق والخدمات', mapOf: (t: string) => `موقع ${t}`,
    calcTitle: 'احسب دفعاتك', calcPrice: 'سعر الوحدة (درهم)', calcPh: 'اكتب سعر الوحدة التي تهمك', calcTotal: 'الإجمالي',
    planShort: 'خطة سداد', bookTitle: 'احجز معاينة أو اطلب عرض سعر', waBtn: 'تواصل عبر واتساب',
    brochure: 'البروشور وخطة السداد (PDF)', brochureSub: 'اكتب رقمك ليصلك الملف فوراً، ونرسل لك نسخة على واتساب.',
    similar: 'مشاريع مشابهة',
  },
  blog: {
    title: 'المدونة', sub: 'أخبار السوق، أدلة المناطق، ونصائح الشراء والاستثمار.', all: 'الكل', empty: 'لا توجد مقالات في هذا القسم بعد.',
    metaTitle: 'المدونة: أخبار وأدلة سوق العقارات في دبي', metaDesc: 'آخر أخبار سوق العقارات في الإمارات، أدلة المناطق، ونصائح الشراء والاستثمار من فريق جسركس.',
    team: 'فريق جسركس', related: 'مشاريع مرتبطة بالمقال', need: 'تحتاج استشارة مجانية؟', needSub: 'اترك بياناتك وسيتواصل معك أحد مستشارينا.',
    more: 'اقرأ أيضاً',
  },
  areas: {
    title: 'المناطق', sub: 'اختر المنطقة لتشاهد المشاريع المتاحة ودليلها الكامل.', empty: 'لم تتم إضافة مناطق بعد.',
    metaTitle: 'أفضل مناطق السكن والاستثمار في دبي والإمارات', metaDesc: 'دليل المناطق: تعرّف على أشهر المناطق في دبي والإمارات والمشاريع المتاحة في كل منطقة.',
    in: (a: string) => `عقارات في ${a}`, count: (n: number) => `${n} ${n >= 3 && n <= 10 ? 'مشاريع متاحة' : 'مشروع متاح'}`, guide: (a: string) => `دليل ${a}`,
    soon: 'مشاريع جديدة قريباً', soonSub: 'تواصل مع فريقنا لمعرفة الوحدات المتاحة حالياً، وسنرسل لك الخيارات المناسبة.',
    pageTitle: (a: string) => `عقارات للبيع في ${a}`, pageDesc: (a: string) => `اكتشف المشاريع والعقارات المتاحة في ${a}: شقق وفلل على الخارطة وجاهزة، مع الأسعار وخطط السداد.`,
  },
  devs: {
    title: 'المطوّرون العقاريون', sub: 'تصفّح مشاريع كل مطوّر في مكان واحد.', empty: 'لم تتم إضافة مطوّرين بعد.', view: 'عرض المشاريع ←',
    metaTitle: 'المطوّرون العقاريون في دبي والإمارات', metaDesc: 'مشاريع كبار المطوّرين العقاريين في الإمارات في مكان واحد.',
    of: (d: string) => `مشاريع ${d}`, pageDesc: (d: string) => `جميع مشاريع ${d} المتاحة مع الأسعار وخطط السداد الرسمية.`,
  },
  contact: {
    title: 'تواصل معنا', sub: 'فريقنا جاهز للرد على استفساراتك وترتيب معاينة في الوقت المناسب لك.',
    metaDesc: 'تواصل مع فريق جسركس العقارية في دبي لحجز معاينة أو استشارة مجانية.',
    wa: 'واتساب', waNow: 'راسلنا الآن', phone: 'الهاتف', email: 'البريد الإلكتروني', address: 'العنوان', hours: 'ساعات العمل',
    map: 'موقع المكتب', send: 'أرسل لنا رسالة', sendSub: 'نرد عادةً خلال ساعات العمل في نفس اليوم.',
  },
  about: {
    title: 'من نحن', metaDesc: 'تعرّف على جسركس العقارية في دبي: فريقنا وطريقة عملنا وترخيصنا العقاري.',
    intro: 'شركة وساطة عقارية في دبي، نساعدك على الشراء والبيع والتأجير والاستثمار بثقة ووضوح.',
    story: 'قصتنا', values: 'كيف نعمل', team: 'فريق العمل', teamSub: 'نرافقك من أول سؤال حتى استلام المفتاح.', teamAll: 'عرض الكل', teamMeet: 'تعرّف على فريقنا', teamLead: 'يرافقك فريقنا من أول سؤال حتى استلام المفتاح، ويساعدك على اختيار البيت أو الاستثمار المناسب لك.', speaks: 'يتحدث', licensed: 'شركة مرخّصة', rera: 'رقم التسجيل (RERA / ORN)',
    reraSub: 'مسجّلون لدى مؤسسة التنظيم العقاري في دبي.', cta: 'تريد التحدث مع أحد أعضاء الفريق؟', ctaSub: 'راسلنا على واتساب وسنرد عليك في أسرع وقت.', ctaBtn: 'تواصل عبر واتساب',
  },
  prop: {
    nav: 'الوحدات', title: 'وحدات للبيع والإيجار', sub: 'شقق وفلل وتاون هاوس متاحة الآن، بأسعار واضحة.',
    metaTitle: 'وحدات عقارية للبيع والإيجار في دبي', metaDesc: 'تصفّح الوحدات المتاحة للبيع والإيجار في دبي والإمارات: شقق وفلل وتاون هاوس مع السعر والمساحة وعدد الغرف.',
    count: (n: number) => `${n} ${n >= 3 && n <= 10 ? 'وحدات متاحة' : 'وحدة متاحة'}`, all: 'الكل', sale: 'للبيع', rent: 'للإيجار', ready: 'جاهزة', offplan: 'على الخارطة',
    none: 'لا توجد وحدات منشورة بعد', noneSub: 'تواصل معنا وسنرسل لك الوحدات المتاحة حالياً.',
    yearly: 'سنوياً', beds: 'غرف النوم', baths: 'الحمامات', size: 'المساحة', type: 'النوع', ref: 'رقم مرجعي',
    about: 'عن الوحدة', features: 'المميزات', location: 'الموقع', openMap: 'افتح على الخريطة', video: 'فيديو الوحدة',
    inProject: 'ضمن مشروع', ask: 'استفسر عبر واتساب', book: 'احجز معاينة لهذه الوحدة', similar: 'وحدات أخرى',
    latest: 'وحدات متاحة الآن', allUnits: 'جميع الوحدات', baths1: (n: number) => `${n} حمام`,
    avail: { available: 'متاحة', reserved: 'محجوزة', sold: 'تم البيع', rented: 'تم التأجير' } as Record<string, string>,
    wa: (t: string) => `مرحباً، أرغب في الاستفسار عن ${t}`,
  },
  nf: { title: 'الصفحة غير موجودة', sub: 'ربما تم نقل الصفحة أو حذفها.', btn: 'تصفّح المشاريع' },
  meta: {
    title: 'جسركس العقارية | عقارات دبي والإمارات', template: '%s | جسركس العقارية',
    desc: 'اكتشف أحدث المشاريع العقارية في دبي والإمارات من كبار المطوّرين: شقق وفلل على الخارطة وجاهزة للسكن، مع خطط سداد مرنة واستشارة مجانية.',
    og: 'ar_AE',
  },
}

export type Dict = typeof ar

const en: Dict = {
  dir: 'ltr',
  brand: 'Jisrix Real Estate',
  nav: {
    home: 'Home', projects: 'Projects', units: 'Units', offplan: 'Off-plan', ready: 'Ready to move', areas: 'Areas',
    developers: 'Developers', blog: 'Blog', about: 'About us', contact: 'Contact us', properties: 'Properties', explore: 'Areas & developers', market: 'Market insights', company: 'About Jisrix', book: 'Book a call', menu: 'Menu',
    main: 'Main menu', mobile: 'Mobile menu', switchTo: 'العربية', switchLabel: 'تصفّح الموقع بالعربي',
  },
  footer: {
    about: 'A real estate agency in Dubai. We help you buy, sell, rent and invest, with full clarity at every step.',
    rera: 'RERA licence no.:',
    projects: 'Projects', offplan: 'Off-plan projects', ready: 'Ready homes', villas: 'Villas', apartments: 'Apartments', rent: 'For rent',
    company: 'Company', contact: 'Contact us', rights: 'All rights reserved.',
  },
  wa: { hello: 'Hello, I would like to ask about your projects', label: 'Chat on WhatsApp', project: (t: string) => `Hello, I would like to know more about ${t}` },
  search: {
    tabsLabel: 'Search type', all: 'All', offplan: 'Off-plan', ready: 'Ready', rent: 'For rent',
    location: 'Location', placeholder: 'Area or project name', type: 'Type', beds: 'Beds', price: 'Price', go: 'Search',
    popular: 'Popular', studio: 'Studio',
    types: [['apartment', 'Apartment'], ['villa', 'Villa'], ['townhouse', 'Townhouse'], ['penthouse', 'Penthouse'], ['studio', 'Studio'], ['commercial', 'Commercial']],
    upTo: (n: number) => `Up to ${n}M`,
  },
  card: {
    featured: 'Featured', photos: (n: number) => `${n} ${n === 1 ? 'photo' : 'photos'}`, from: 'From', price: 'Price', onRequest: 'On request',
    priceOnRequest: 'Price on request', handover: 'Handover', whatsapp: 'WhatsApp', call: 'Call', read: 'Read more',
    like: (t: string) => `Like ${t}`, unlike: (t: string) => `Unlike ${t}`,
  },
  form: {
    name: 'Full name', nameL: 'Name', phone: 'Mobile number', budget: 'Budget',
    budgets: ['Under AED 1M', 'AED 1M - 2M', 'AED 2M - 5M', 'Over AED 5M'],
    area: 'Preferred area', time: 'Best time to call', times: ['Morning', 'Afternoon', 'Evening'],
    email: 'Email (optional)', emailL: 'Email', message: 'How can we help?', messageL: 'Message',
    sending: 'Sending…', err: 'Could not send. Please try again or message us on WhatsApp.', badPhone: 'Enter a valid mobile number.',
    viewing: { btn: 'Book a private viewing', ok: 'Thank you. One of our advisors will call you soon.' },
    recommendations: { btn: 'Send me options', ok: 'Thank you! We will send you the best matches on WhatsApp soon.' },
    contact: { btn: 'Send', ok: 'Your message was sent. We will get back to you soon.' },
    brochure: { btn: 'Send me the brochure', ok: 'Done! The brochure and payment plan are on their way to your WhatsApp.' },
  },
  calc: {
    title: 'Mortgage calculator', price: 'Property price (AED)', pricePh: 'Enter the price', down: 'Down payment',
    years: 'Loan term', yearsN: (n: number) => `${n} years`, rate: 'Interest rate (yearly)', monthly: 'Estimated monthly payment',
    note: 'This is only an estimate. The final amount depends on the bank.',
  },
  units: { aed: 'AED', sqft: 'sq ft', studio: 'Studio', bed1: '1 bedroom', bed2: '2 bedrooms', beds: (n: number) => `${n} bedrooms`, range: (a: string, b: number) => `${a} - ${b} beds`, minutes: 'min' },
  home: {
    heroTitle: 'Your UAE investment', heroHi: 'starts here', heroAlt: 'Dubai skyline and Burj Khalifa at sunset',
    featured: 'Featured projects', featuredSub: 'Standout Dubai projects, picked with care.', unitsSub: 'Units for sale and rent, kept up to date.', byAreaSub: 'Know each area: its projects, prices and services.', fromBlogSub: 'Market news and tips to help you decide.', allProjects: 'All projects', empty: 'No projects yet. Add the first one from the dashboard.',
    byArea: 'Browse by area', allAreas: 'All areas', discover: 'See projects',
    whyTitle: 'Why us?', visionTitle: 'Our vision', vision: 'To make every property decision in the UAE clear and worry-free.', visionSub: 'Accurate information, a price you understand, and an advisor who stays with you until you get the key.', visionMore: 'About Jisrix', whyTag: 'Your property deserves a smart choice and a partner who knows the UAE market',
    why: [
      ['We know the market', 'We help you understand areas, prices and good deals in the UAE, with clear facts so you can compare and choose with confidence.'],
      ['Everything in one place', 'Buying, selling, renting or managing a property. We cover all of it for you in one place.'],
      ['Your goals come first', 'We don’t just send a list. We learn your budget, needs and goals, then find the options that fit you best.'],
      ['With you to the end', 'We stay with you through the search, viewings, talks and paperwork, and keep you updated until the deal is done.'],
    ],
    rera: 'RERA licence no.:',
    fromBlog: 'From the blog', allPosts: 'All articles',
    leadTitle: 'Didn’t find what you want?', leadSub: 'Tell us your budget and preferred area, and we’ll send you the 3 best options on WhatsApp.',
    leadNote: 'We only use your details to contact you about your request.',
  },
  list: {
    title: 'Projects', count: (n: number) => `${n} ${n === 1 ? 'project matches' : 'projects match'} your search`, filter: 'Filter results', search: 'Search',
    searchPh: 'Project, area or developer', status: 'Status', type: 'Property type', area: 'Area', allAreas: 'All areas',
    developer: 'Developer', allDevs: 'All developers', beds: 'Bedrooms', anyBeds: 'Any', min: 'Min (AED)', max: 'Max (AED)',
    show: 'Show results', clear: 'Clear filters', showing: (a: number, b: number) => `Showing ${a} of ${b}`,
    newest: 'Newest', low: 'Price: low to high', high: 'Price: high to low', none: 'No matching results',
    noneSub: 'Try changing the filters, or contact us and we’ll find the right option for you.', pages: 'Pages',
    metaTitle: 'Property projects in Dubai and the UAE',
    metaDesc: 'Browse all available projects: apartments, villas and townhouses, off-plan and ready, with prices and payment plans.',
  },
  project: {
    in: (t: string, a: string) => `${t} in ${a}`, metaDesc: (t: string) => `${t}: prices, payment plan, floor plans and location.`,
    overview: 'Overview', payment: 'Payment plan', units: 'Units', plans: 'Floor plans', amenities: 'Amenities', location: 'Location',
    by: 'By', askWa: 'Ask on WhatsApp', photo: (t: string, i: number) => `${t} - photo ${i}`,
    priceFrom: 'Price from', beds: 'Bedrooms', size: 'Size', handover: 'Handover', ready: 'Ready',
    about: 'About the project', video: 'Project video', planNote: 'Based on the developer’s official payment plan. It may change without notice.',
    unitsTitle: 'Available units', th: ['Type', 'Bedrooms', 'Size', 'Price from'], askUnit: 'Ask for details →',
    unitMsg: (type: string, beds: string, t: string) => `Hello, I would like details on a ${beds}-bed ${type} in ${t}`,
    plan: 'Floor plan', amenTitle: 'Amenities and services', mapOf: (t: string) => `${t} location`,
    calcTitle: 'Work out your payments', calcPrice: 'Unit price (AED)', calcPh: 'Enter the unit price', calcTotal: 'Total',
    planShort: 'Payment plan', bookTitle: 'Book a viewing or ask for a price', waBtn: 'Chat on WhatsApp',
    brochure: 'Brochure and payment plan (PDF)', brochureSub: 'Enter your number to get the file now. We’ll also send a copy on WhatsApp.',
    similar: 'Similar projects',
  },
  blog: {
    title: 'Blog', sub: 'Market news, area guides, and tips for buying and investing.', all: 'All', empty: 'No articles in this section yet.',
    metaTitle: 'Blog: Dubai property news and guides', metaDesc: 'The latest UAE property news, area guides, and tips for buying and investing from the Jisrix team.',
    team: 'Jisrix team', related: 'Related projects', need: 'Need free advice?', needSub: 'Leave your details and one of our advisors will contact you.',
    more: 'Read next',
  },
  areas: {
    title: 'Areas', sub: 'Pick an area to see its projects and full guide.', empty: 'No areas added yet.',
    metaTitle: 'Best areas to live and invest in Dubai and the UAE', metaDesc: 'Area guide: learn about the top areas in Dubai and the UAE and the projects in each one.',
    in: (a: string) => `Properties in ${a}`, count: (n: number) => `${n} ${n === 1 ? 'project' : 'projects'} available`, guide: (a: string) => `${a} guide`,
    soon: 'New projects coming soon', soonSub: 'Contact our team to see the units available now, and we’ll send you the best options.',
    pageTitle: (a: string) => `Properties for sale in ${a}`, pageDesc: (a: string) => `See the projects and homes available in ${a}: apartments and villas, off-plan and ready, with prices and payment plans.`,
  },
  devs: {
    title: 'Developers', sub: 'See every developer’s projects in one place.', empty: 'No developers added yet.', view: 'See projects →',
    metaTitle: 'Property developers in Dubai and the UAE', metaDesc: 'Projects from top UAE developers, all in one place.',
    of: (d: string) => `${d} projects`, pageDesc: (d: string) => `All ${d} projects with prices and official payment plans.`,
  },
  contact: {
    title: 'Contact us', sub: 'Our team is ready to answer your questions and book a viewing at a time that suits you.',
    metaDesc: 'Contact the Jisrix Real Estate team in Dubai to book a viewing or a free consultation.',
    wa: 'WhatsApp', waNow: 'Message us now', phone: 'Phone', email: 'Email', address: 'Address', hours: 'Working hours',
    map: 'Office location', send: 'Send us a message', sendSub: 'We usually reply the same day during working hours.',
  },
  about: {
    title: 'About us', metaDesc: 'Meet Jisrix Real Estate in Dubai: our team, how we work and our license.',
    intro: 'A real estate agency in Dubai. We help you buy, sell, rent and invest with clarity and confidence.',
    story: 'Our story', values: 'How we work', team: 'Our team', teamSub: 'With you from your first question to your keys.', teamAll: 'View all', teamMeet: 'Meet our team', teamLead: 'Our team stays with you from your first question to your keys, and helps you choose the right home or investment.', speaks: 'Speaks', licensed: 'Licensed agency', rera: 'Registration (RERA / ORN)',
    reraSub: 'Registered with the Dubai Real Estate Regulatory Agency.', cta: 'Want to talk to our team?', ctaSub: 'Message us on WhatsApp and we will reply soon.', ctaBtn: 'Chat on WhatsApp',
  },
  prop: {
    nav: 'Units', title: 'Units for sale and rent', sub: 'Apartments, villas and townhouses you can get now, with clear prices.',
    metaTitle: 'Units for sale and rent in Dubai', metaDesc: 'See units for sale and rent in Dubai and the UAE: apartments, villas and townhouses with price, size and bedrooms.',
    count: (n: number) => `${n} ${n === 1 ? 'unit' : 'units'} available`, all: 'All', sale: 'For sale', rent: 'For rent', ready: 'Ready', offplan: 'Off-plan',
    none: 'No units yet', noneSub: 'Talk to us and we will send you the units we have now.',
    yearly: 'per year', beds: 'Bedrooms', baths: 'Bathrooms', size: 'Size', type: 'Type', ref: 'Ref. no.',
    about: 'About this unit', features: 'Features', location: 'Location', openMap: 'Open in maps', video: 'Video',
    inProject: 'Part of', ask: 'Ask on WhatsApp', book: 'Book a viewing for this unit', similar: 'More units',
    latest: 'Units available now', allUnits: 'All units', baths1: (n: number) => `${n} bath`,
    avail: { available: 'Available', reserved: 'Reserved', sold: 'Sold', rented: 'Rented' } as Record<string, string>,
    wa: (t: string) => `Hello, I would like to ask about ${t}`,
  },
  nf: { title: 'Page not found', sub: 'This page may have moved or been deleted.', btn: 'Browse projects' },
  meta: {
    title: 'Jisrix Real Estate | Dubai and UAE property', template: '%s | Jisrix Real Estate',
    desc: 'Find the latest property projects in Dubai and the UAE from top developers: apartments and villas, off-plan and ready, with easy payment plans and free advice.',
    og: 'en_AE',
  },
}

export const dicts: Record<Lang, Dict> = { ar, en }
export const t = (lang: Lang) => dicts[lang]
