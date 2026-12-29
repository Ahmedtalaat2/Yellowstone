import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** New office hours (Mon-Sat 9-5, Sunday off). Only replaces the old standard text, never one the manager typed. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE "site_settings_locales" ALTER COLUMN "hours" SET DEFAULT 'الإثنين - السبت 9 ص - 5 م · الأحد إجازة';
  UPDATE "site_settings_locales" SET "hours" = 'الإثنين - السبت 9 ص - 5 م · الأحد إجازة' WHERE "hours" = 'الإثنين - الجمعة 10 ص - 7 م · السبت والأحد 10 ص - 1 م';
  UPDATE "site_settings_locales" SET "hours" = 'Mon - Sat 9 AM - 5 PM · Sunday off' WHERE "hours" = 'Mon - Fri 10 AM - 7 PM · Sat and Sun 10 AM - 1 PM';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE "site_settings_locales" ALTER COLUMN "hours" SET DEFAULT 'الإثنين - الجمعة 10 ص - 7 م · السبت والأحد 10 ص - 1 م';`)
}
