# Yellowstone Real Estate — Website + Admin

Next.js 16 + Payload CMS 3 (admin panel at `/admin`), Arabic-first (RTL) with English fields ready.

## Run locally
```bash
cp .env.example .env      # set PAYLOAD_SECRET and the seed admin email/password
npm install
npm run seed              # optional: creates the first admin + demo content (labelled "تجريبي")
npm run dev               # http://localhost:3000  ·  admin: http://localhost:3000/admin
```

## What the admin controls
- **المشاريع**: add / edit / hide / delete projects, gallery, video, brochure PDF, floor plans, payment plan, units, location, SEO. Drafts + publish.
- **المقالات والأخبار**: blog with categories, cover, rich text, related projects, scheduled publishing, SEO.
- **المناطق / المطوّرين**: each gets its own SEO page listing its projects.
- **الليدز**: every form on the site lands here (source, page, UTM). Status pipeline + assigned salesperson.
- **إعدادات الموقع**: phone, WhatsApp, RERA number, hero text, optional hero video, social links, GA4 + Meta Pixel IDs.

## n8n
Set `N8N_LEAD_WEBHOOK_URL` (and optional `N8N_WEBHOOK_SECRET`, sent as `x-webhook-secret`). Each new lead is POSTed as
`{ "event": "lead.created", "lead": {...} }`.

## Production notes
- SQLite is for local/dev. For production switch to Postgres (`@payloadcms/db-postgres`) and S3/Vercel Blob storage for media.
- Demo content has no prices or figures; delete it before launch and add official developer data only.
