import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "market_stats" ADD COLUMN "name_ar" varchar;
  ALTER TABLE "market_stats" ADD COLUMN "name_en" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "market_stats" DROP COLUMN "name_ar";
  ALTER TABLE "market_stats" DROP COLUMN "name_en";`)
}
