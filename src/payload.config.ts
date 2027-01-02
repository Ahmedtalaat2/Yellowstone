import { addTeam } from './content-sync/team'
import { rebrand } from './content-sync/rebrand'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import { s3Storage } from '@payloadcms/storage-s3'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { ar } from '@payloadcms/translations/languages/ar'
import { en } from '@payloadcms/translations/languages/en'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { copyOldMedia } from './content-sync/copyMedia'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Projects } from './collections/Projects'
import { Areas } from './collections/Areas'
import { Developers } from './collections/Developers'
import { Posts } from './collections/Posts'
import { Brokers } from './collections/Brokers'
import { Leads } from './collections/Leads'
import { Properties } from './collections/Properties'
import { PageViews } from './collections/PageViews'
import { MarketStats } from './collections/MarketStats'
import { DldRecords } from './collections/DldRecords'
import { MarketStock } from './collections/MarketStock'
import { DevRequests } from './collections/DevRequests'
import { Messages } from './collections/Messages'
import { DealHistory } from './collections/DealHistory'
import { PriceHistory } from './collections/PriceHistory'
import { Members } from './collections/Members'
import { Consultations } from './collections/Consultations'
import { SiteSettings } from './globals/SiteSettings'
import { migrations } from './migrations'
import { importContent } from './content-sync/load'
import fs from 'node:fs'

const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || ''
const usePostgres = /^postgres(ql)?:/.test(dbUrl)

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

import { adminLayout } from './lib/adminLayout'
import { syncFromDubaiPulse } from './lib/dldSync'

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || '',
  // the site and admin only use the REST API
  graphQL: { disable: true },
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: '· Jisrix Admin' },
    avatar: 'default',
    theme: 'light',
    components: {
      graphics: { Logo: '/components/admin/Logo#Logo', Icon: '/components/admin/Logo#Icon' },
      beforeNav: ['/components/admin/NavBrand#NavBrand'],
      providers: ['/components/admin/PasswordEye#PasswordEye', '/components/admin/MobileBar#MobileBar', '/components/admin/DevMode#DevMode'],
      beforeNavLinks: ['/components/admin/NavHome#NavHome'],
      afterNavLinks: ['/components/admin/NavFooter#NavFooter'],
      afterLogin: ['/components/admin/RecoverLink#RecoverLink'],
      views: {
        dashboard: { Component: '/components/admin/Dashboard#Dashboard' },
        analytics: { Component: '/components/admin/Analytics#Analytics', path: '/analytics' },
        requests: { Component: '/components/admin/Requests#Requests', path: '/requests' },
        chats: { Component: '/components/admin/Chats#Chats', path: '/chats' },
        market: { Component: '/components/admin/MarketUpload#MarketUpload', path: '/market' },
      },
    },
  },
  i18n: {
    supportedLanguages: { ar, en },
    fallbackLanguage: 'ar',
    // the login box asks for the username (an e-mail still works there too)
    translations: {
      ar: { authentication: { emailOrUsername: 'اسم المستخدم' }, general: { untitled: 'بدون اسم', save: 'حفظ', noLabel: '—' }, version: { publishChanges: 'نشر', publish: 'نشر', saveDraft: 'حفظ مسودة' } },
      en: { authentication: { emailOrUsername: 'Username' }, general: { untitled: 'No name', noLabel: '—' }, version: { publishChanges: 'Publish', saveDraft: 'Save draft' } },
    },
  },
  localization: {
    locales: [
      { label: 'العربية', code: 'ar', rtl: true },
      { label: 'English', code: 'en' },
    ],
    defaultLocale: 'ar',
    fallback: true,
  },
  collections: [
    ...[Projects, Properties, Posts, Brokers, Areas, Developers].map((c) => adminLayout(c, { keep: c !== Posts && c !== Brokers })),
    // a client's status and owner come first
    ...[Leads, Consultations].map((c) => adminLayout(c, { first: true })),
    ...[Members, Media, Users].map((c) => adminLayout(c, { keep: true })),
    PageViews, PriceHistory, MarketStats, DldRecords, MarketStock, DevRequests, Messages, DealHistory],
  globals: [SiteSettings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  // Local dev: SQLite file. Production (Vercel): Postgres via DATABASE_URL / POSTGRES_URL.
  db: usePostgres
    ? postgresAdapter({
        // DATABASE_SSL=1: encrypt the link to the database (Coolify's Postgres uses its own self-signed certificate).
        pool: { connectionString: dbUrl, ...(process.env.DATABASE_SSL === '1' ? { ssl: { rejectUnauthorized: false } } : {}) },
        migrationDir: path.resolve(dirname, 'migrations'),
        // Coolify / any server: bring the database up to date when the app starts.
        prodMigrations: migrations,
      })
    : sqliteAdapter({ client: { url: dbUrl } }),
  sharp,
  // First start on a new server (Coolify + Supabase): copy everything from content/ into the empty database.
  onInit: async (payload) => {
    if (!usePostgres) return
    await rebrand(payload)
    if (process.env.NEXT_PHASE === 'phase-production-build') return
    // moving photos to new storage: copy in the background, never blocks the start
    void copyOldMedia(payload).catch((e) => payload.logger.error(`Media copy stopped: ${(e as Error).message}`))
    // market figures from Dubai Pulse: checked twice a day, pulled at most once a week (needs the key in site settings)
    const marketTick = () => void syncFromDubaiPulse(payload).catch(() => {})
    setTimeout(marketTick, 3 * 60_000)
    setInterval(marketTick, 12 * 3600_000).unref?.()
    // Manager account from the server settings (Coolify): ADMIN_EMAIL + ADMIN_PASSWORD.
    // Creates it, or resets its password and makes it manager again, on every start.
    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
    const adminPassword = process.env.ADMIN_PASSWORD || ''
    if (adminEmail && adminPassword) {
      try {
        const found = await payload.find({ collection: 'users', where: { email: { equals: adminEmail } }, limit: 1, overrideAccess: true })
        const data = { email: adminEmail, password: adminPassword, role: 'admin' as const }
        if (found.docs[0]) await payload.update({ collection: 'users', id: found.docs[0].id, data: { ...data, loginAttempts: 0, lockUntil: null } as any, overrideAccess: true })
        else await payload.create({ collection: 'users', data: { ...data, name: process.env.ADMIN_NAME || 'المدير' }, overrideAccess: true })
        payload.logger.info(`Manager account ready: ${adminEmail}`)
      } catch (e) {
        payload.logger.error(`Could not set up the manager account: ${(e as Error).message}`)
      }
    }
    const root = path.resolve(process.cwd(), process.env.CONTENT_DIR || 'content')
    if (!fs.existsSync(root)) return
    await addTeam(payload, root)
    const { totalDocs } = await payload.count({ collection: 'projects', overrideAccess: true })
    if (totalDocs > 0) return
    payload.logger.info('Empty database: loading content/ …')
    const r = await importContent(payload, root)
    payload.logger.info(`Loaded ${r.docs} items and ${r.images} images`)
  },
  plugins: [
    // Media goes to Vercel Blob when a token is present; otherwise local /media folder.
    vercelBlobStorage({
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      collections: { media: true },
      token: process.env.BLOB_READ_WRITE_TOKEN || '',
    }),
    // Media goes to Supabase Storage (S3-compatible) when S3_BUCKET is set.
    s3Storage({
      enabled: Boolean(process.env.S3_BUCKET),
      collections: { media: true },
      bucket: process.env.S3_BUCKET || '',
      config: {
        endpoint: process.env.S3_ENDPOINT,
        region: process.env.S3_REGION || 'us-east-1',
        forcePathStyle: true,
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
        },
      },
    }),
  ],
})
