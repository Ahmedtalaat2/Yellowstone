import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "developers" ADD COLUMN "cover_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "smtp_user" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "smtp_pass" varchar;
  ALTER TABLE "developers" ADD CONSTRAINT "developers_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "developers_cover_idx" ON "developers" USING btree ("cover_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "developers" DROP CONSTRAINT "developers_cover_id_media_id_fk";
  
  DROP INDEX "developers_cover_idx";
  ALTER TABLE "developers" DROP COLUMN "cover_id";
  ALTER TABLE "site_settings" DROP COLUMN "smtp_user";
  ALTER TABLE "site_settings" DROP COLUMN "smtp_pass";`)
}
