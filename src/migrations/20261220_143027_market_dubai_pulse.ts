import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ADD COLUMN "dld_api_key" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "dld_api_secret" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "dld_sync_status" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "dld_last_sync" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "dld_api_key";
  ALTER TABLE "site_settings" DROP COLUMN "dld_api_secret";
  ALTER TABLE "site_settings" DROP COLUMN "dld_sync_status";
  ALTER TABLE "site_settings" DROP COLUMN "dld_last_sync";`)
}
