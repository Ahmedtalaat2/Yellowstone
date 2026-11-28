import { getPayload } from 'payload'
import config from '@payload-config'

/** Adds simple English text (locale "en") to the sample content. Arabic stays untouched. */
const text = (t: string, format = 0) => ({ type: 'text', text: t, format, detail: 0, mode: 'normal', style: '', version: 1 })
const block = (type: string, children: any[], extra: any = {}) => ({ type, children, direction: 'ltr', format: '', indent: 0, version: 1, ...extra })
const rich = (src: string) => {
  const kids: any[] = []
  let list: any = null
  for (const raw of src.trim().split('\n')) {
    const line = raw.trim(); if (!line) continue
    if (line.startsWith('- ')) {
      if (!list) { list = block('list', [], { listType: 'bullet', start: 1, tag: 'ul' }); kids.push(list) }
      list.children.push(block('listitem', [text(line.slice(2))], { value: list.children.length + 1 }))
      continue
    }
    list = null
    if (line.startsWith('## ')) kids.push(block('heading', [text(line.slice(3))], { tag: 'h2' }))
    else kids.push(block('paragraph', [text(line)], { textFormat: 0, textStyle: '' }))
  }
  return { root: { type: 'root', children: kids, direction: 'ltr', format: '', indent: 0, version: 1 } }
}

const areas: Record<string, [string, string]> = {
  'business-bay': ['Business Bay', 'A modern business hub along the Dubai Water Canal, with offices, homes and hotels next to Downtown.\nGood for investors: prices are mid-range and many people who work nearby want to rent here.'],
  'palm-jumeirah': ['Palm Jumeirah', 'Dubai’s most famous island, with top hotels, private beaches, and luxury sea-view apartments and villas.\nA top address for luxury living, and homes here keep their value over time.'],
  'dubai-marina': ['Dubai Marina', 'A lively waterfront with more than 200 towers, a canal walk, restaurants and yacht berths.\nA favourite for young professionals and for investors who want steady rental income.'],
  'downtown-dubai': ['Downtown Dubai', 'The heart of Dubai, home to Burj Khalifa, Dubai Mall and the Dubai Fountain. Great for modern city living and short-term rentals.\nFurnished apartments are in high demand, and Sheikh Zayed Road and the Metro are close by.'],
  'dubai-hills-estate': ['Dubai Hills Estate', 'One of the most popular family areas in Dubai, with a golf course, large parks and Dubai Hills Mall, between Downtown and Dubai Marina.\nGreat if you want a villa or townhouse in a calm area, with schools and hospitals a few minutes away.'],
}
const devs: Record<string, [string, string]> = {
  'ofuq-developments': ['Ofuq Developments', 'A developer focused on waterfront projects and modern towers. It offers flexible payment plans that continue after handover, and adds green spaces and family facilities to every project.'],
  'madar-developments': ['Madar Developments', 'A Dubai developer with more than 15 years of work. It builds complete communities and luxury homes close to business districts, known for good finishing and on-time handover.'],
}

const projects: Record<string, any> = {
  'canal-view-residences': {
    title: 'Canal View Residences', handover: 'Q3 2027', address: 'Business Bay, Dubai',
    summary: 'Studios and apartments on the Dubai Water Canal in Business Bay, with a 60/40 payment plan.',
    description: 'Canal View Residences is a new tower on the Dubai Water Canal. You get quick access to business districts and a calm walk by the water.\nMid-range prices and strong rental demand in Business Bay make it a great first investment.',
    highlights: [['Canal views', 'From most units'], ['60/40 plan', 'During building and at handover'], ['Minutes', 'To Downtown']],
    amenities: ['Rooftop pool', 'Gym', 'Co-working space', 'BBQ area', '24/7 security'],
    paymentPlan: ['On booking', 'During construction', 'On handover'],
    nearby: ['Dubai Mall', 'DIFC', 'Dubai International Airport'],
  },
  'marsa-bay-residences': {
    title: 'Marsa Bay Residences', handover: 'Ready now', address: 'Dubai Marina Walk, Dubai',
    summary: 'Ready apartments with marina views, good for living or renting out.',
    description: 'Marsa Bay Residences is a finished tower on Dubai Marina Walk, with 1 to 3 bedroom apartments and views of the marina and the sea.\nIt is close to the Metro, the Tram and JBR Beach, and rental demand stays steady all year.',
    highlights: [['On the walk', 'Right on it'], ['Ready to move', 'Get the keys now'], ['3 minutes', 'To the Tram']],
    amenities: ['Pool', 'Gym', 'Sauna', 'Private parking', '24/7 security'],
    paymentPlan: ['On signing'],
    nearby: ['JBR Beach', 'Dubai Marina Mall', 'Palm Jumeirah', 'Al Maktoum International Airport'],
  },
  'green-oasis-townhouses': {
    title: 'Green Oasis Townhouses', handover: 'Q1 2029', address: 'Dubai Hills Estate, Dubai',
    summary: 'Family townhouses with 3 and 4 bedrooms, and a plan that runs 3 years after handover.',
    description: 'Green Oasis is a townhouse community built around a big central park, with safe play areas for kids and shaded walking paths.\nThe best part is the payment plan: only 50% until handover, and the rest over 3 years after. Easy for families and investors.',
    highlights: [['50% after handover', 'Over 3 years'], ['Central park', 'Big open space'], ['International schools', 'Minutes away']],
    amenities: ['Central park', 'Family pool', 'Sports courts', 'Kids play area', 'Shops and cafés', '24/7 security'],
    paymentPlan: ['On booking', 'During construction', 'After handover, over 3 years'],
    nearby: ['Dubai Hills Mall', 'Downtown Dubai', 'Dubai International Airport'],
  },
  'the-square-residence': {
    title: 'The Square Residence', handover: 'Ready now', address: 'Mohammed Bin Rashid Boulevard, Downtown Dubai',
    summary: 'Furnished, ready apartments in Downtown Dubai, a short walk from Dubai Mall and Burj Khalifa.',
    description: 'The Square Residence is a finished tower in Downtown Dubai, with studios, 1 and 2 bedroom apartments. All are fully furnished and ready.\nGreat for investors who want rent from day one, or for anyone who wants a modern home in the city centre.',
    highlights: [['Ready to move', 'Get the keys now'], ['Fully furnished', 'Modern interiors'], ['5 minutes', 'Walk to Dubai Mall']],
    amenities: ['Rooftop pool', 'Gym', 'Hotel-style lobby', 'Private parking', '24/7 security'],
    paymentPlan: ['On signing'],
    nearby: ['Dubai Mall', 'Burj Khalifa Metro', 'DIFC', 'Dubai International Airport'],
  },
  'laguna-residences': {
    title: 'Laguna Residences', handover: 'Q2 2028', address: 'East Crescent, Palm Jumeirah, Dubai',
    summary: 'Sea-view apartments and penthouses on Palm Jumeirah, with a private beach and hotel-level facilities.',
    description: 'Laguna Residences is two towers on the Palm Jumeirah waterfront, with open views of the sea and the Dubai skyline.\nUnits range from 1 bedroom apartments to 4 bedroom penthouses with a private terrace and pool, plus 24/7 reception and concierge.\nA good choice for luxury living or for short-term rentals, in one of the areas visitors love most.',
    highlights: [['Private beach', 'For residents only'], ['Sea views', 'From every unit'], ['Penthouses', 'With private pool and terrace']],
    amenities: ['Private beach', 'Infinity pool', 'Spa and wellness club', 'Concierge', 'Valet parking', 'Residents’ lounge'],
    paymentPlan: ['On booking', 'During construction', 'On handover'],
    nearby: ['Atlantis The Palm', 'Dubai Marina', 'Mall of the Emirates', 'Dubai International Airport'],
  },
  'serene-gardens-villas': {
    title: 'Serene Gardens Villas', handover: 'Q4 2028', address: 'Dubai Hills Estate, Dubai',
    summary: '3 to 5 bedroom villas and townhouses among gardens in Dubai Hills Estate, with luxury finishing and an easy plan until handover.',
    description: 'Serene Gardens is a calm community in Dubai Hills Estate, made for families who want space and privacy close to the city.\nThe villas sit around central gardens and walking paths. Each home has a private garden, covered parking and big windows that let in natural light.\nThe project qualifies for the Golden Visa, and it is minutes from Dubai Hills Mall, international schools and King’s College Hospital.',
    highlights: [['Private garden', 'For every villa and townhouse'], ['Golden Visa', 'For units from AED 2M'], ['15 minutes', 'To Downtown Dubai']],
    amenities: ['Family pool', 'Fully equipped gym', 'Walking and cycling track', 'Kids play area', 'Social club', '24/7 security'],
    paymentPlan: ['On booking', 'During construction', 'On handover'],
    nearby: ['Dubai Hills Mall', 'Downtown Dubai', 'Dubai International Airport', 'Dubai Marina'],
  },
}

const posts: Record<string, any> = {
  'family-communities-dubai': {
    title: 'Area guide: what makes a good family community in Dubai?',
    excerpt: 'Schools, parks and daily needs: what families look for when they choose where to live in Dubai.',
    content: `Choosing where your family lives is not only about the home. It is about daily life, from school to the park to the supermarket.
## What do families look for?
- International schools nearby
- Parks and safe spaces for kids
- Malls and daily services
- Easy access to main roads
## Communities worth a look
Dubai Hills Estate is one of the best choices, with green spaces, schools, a hospital, and a short drive to Downtown. Its townhouse projects give a good balance of space and price.
Looking for a family home? Tell us what you need and we will send you the right options.`,
  },
  'ready-vs-offplan': {
    title: 'Ready or off-plan: which one should you buy?',
    excerpt: 'A simple comparison of ready and off-plan homes: price, payment plan, return and handover time.',
    content: `One question we hear a lot: should I buy a ready home or an off-plan one? There is no single right answer. It depends on your goal and your budget.
## Ready homes
- You get the keys now and can live in it or rent it out right away
- You can see the home before you buy
- You usually pay the full price or use a bank loan
## Off-plan homes
- Lower price than ready homes in the same area
- Pay in parts while it is built, and sometimes after handover
- The value may go up before handover
## How to choose?
If you want rental income now, a ready home is better for you. If your cash is limited and you are thinking a few years ahead, off-plan with a trusted developer is a great choice. Contact us and we will suggest the best fit for your budget.`,
  },
  'first-property-dubai-guide': {
    title: 'Buying your first home in Dubai: the key steps',
    excerpt: 'Clear steps to buy your first home in Dubai: from setting a budget and picking an area to registering with the Dubai Land Department.',
    content: `Buying your first home in Dubai is a big step, but it is easier than it looks if you know the steps. Here is the path from idea to keys.
## 1. Set your goal and budget
Are you buying to live in or to invest? The answer decides the area and the type of home. Plan your full budget, and remember the Dubai Land Department fee of 4% of the price, plus agency and service fees.
## 2. Pick the right area
Each area has its own feel: Downtown and Dubai Marina for city life and strong rent, Dubai Hills Estate for families, and Business Bay for mid-range prices and good returns.
## 3. Ready or off-plan?
A ready home gives you a place to live or rent now. Off-plan gives you a lower price and a payment plan. Choose what fits your cash and your goals.
## 4. Booking and registration
- Sign the sale agreement
- Pay the booking deposit
- Register in the Oqood system for off-plan projects
- Get the title deed once you finish paying
The Yellowstone team is with you at every step, from choosing the project to getting your keys.`,
  },
}

const payload = await getPayload({ config })
const en = 'en' as const

await payload.updateGlobal({ slug: 'site-settings', locale: en, data: {
  heroTitle: 'Your UAE investment', heroHighlight: 'starts here',
  heroSubtitle: 'The latest projects from top developers, with easy payment plans and official details.',
  address: 'Citybank Tower, Floor 12, Office 1201, Dubai Healthcare City',
  hours: 'Mon - Fri 10 AM - 7 PM · Sat and Sun 10 AM - 1 PM',
} as never })

for (const [slug, [name, desc]] of Object.entries(areas)) {
  const r = await payload.find({ collection: 'areas', where: { slug: { equals: slug } }, limit: 1 })
  if (r.docs[0]) await payload.update({ collection: 'areas', id: r.docs[0].id, locale: en, data: { name, description: rich(desc) } as never })
}
for (const [slug, [name, desc]] of Object.entries(devs)) {
  const r = await payload.find({ collection: 'developers', where: { slug: { equals: slug } }, limit: 1 })
  if (r.docs[0]) await payload.update({ collection: 'developers', id: r.docs[0].id, locale: en, data: { name, description: rich(desc) } as never })
}
for (const [slug, e] of Object.entries(projects)) {
  const r = await payload.find({ collection: 'projects', where: { slug: { equals: slug } }, limit: 1, locale: 'ar', depth: 0, draft: true })
  const p: any = r.docs[0]; if (!p) continue
  const rows = (arr: any[] = [], map: (x: any, i: number) => any) => arr.map((x, i) => ({ ...x, ...map(x, i) }))
  await payload.update({ collection: 'projects', id: p.id, locale: en, data: {
    title: e.title, handover: e.handover, address: e.address, summary: e.summary, description: rich(e.description),
    highlights: rows(p.highlights, (_, i) => ({ title: e.highlights[i][0], text: e.highlights[i][1] })),
    amenities: rows(p.amenities, (_, i) => ({ name: e.amenities[i] })),
    paymentPlan: rows(p.paymentPlan, (_, i) => ({ label: e.paymentPlan[i] })),
    nearby: rows(p.nearby, (_, i) => ({ place: e.nearby[i] })),
    _status: 'published',
  } as never })
  console.log('project', slug)
}
for (const [slug, e] of Object.entries(posts)) {
  const r = await payload.find({ collection: 'posts', where: { slug: { equals: slug } }, limit: 1, draft: true })
  if (r.docs[0]) await payload.update({ collection: 'posts', id: r.docs[0].id, locale: en, data: { title: e.title, excerpt: e.excerpt, content: rich(e.content), _status: 'published' } as never })
  console.log('post', slug)
}
process.exit(0)
