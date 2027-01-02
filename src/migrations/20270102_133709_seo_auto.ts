import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "projects" ADD COLUMN "seo_auto" jsonb;
  ALTER TABLE "_projects_v" ADD COLUMN "version_seo_auto" jsonb;
  ALTER TABLE "properties" ADD COLUMN "seo_auto" jsonb;
  ALTER TABLE "_properties_v" ADD COLUMN "version_seo_auto" jsonb;
  ALTER TABLE "areas" ADD COLUMN "seo_auto" jsonb;
  ALTER TABLE "developers" ADD COLUMN "seo_auto" jsonb;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "projects" DROP COLUMN "seo_auto";
  ALTER TABLE "_projects_v" DROP COLUMN "version_seo_auto";
  ALTER TABLE "properties" DROP COLUMN "seo_auto";
  ALTER TABLE "_properties_v" DROP COLUMN "version_seo_auto";
  ALTER TABLE "areas" DROP COLUMN "seo_auto";
  ALTER TABLE "developers" DROP COLUMN "seo_auto";`)
}
