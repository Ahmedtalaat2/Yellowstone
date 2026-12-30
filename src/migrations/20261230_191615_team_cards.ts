import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_brokers_languages" AS ENUM('ar', 'en', 'hi', 'ur', 'ru', 'fr', 'zh', 'fa', 'tr', 'de', 'es', 'it', 'pt', 'uk', 'tl', 'ml', 'bn');
  CREATE TABLE "brokers_languages" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_brokers_languages",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "brokers" ADD COLUMN "sort_order" numeric;
  ALTER TABLE "brokers_locales" ADD COLUMN "bio" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_portrait_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_portrait_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_portrait_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_portrait_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_portrait_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_portrait_filename" varchar;
  ALTER TABLE "brokers_languages" ADD CONSTRAINT "brokers_languages_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."brokers"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "brokers_languages_order_idx" ON "brokers_languages" USING btree ("order");
  CREATE INDEX "brokers_languages_parent_idx" ON "brokers_languages" USING btree ("parent_id");
  CREATE INDEX "media_sizes_portrait_sizes_portrait_filename_idx" ON "media" USING btree ("sizes_portrait_filename");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "brokers_languages" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "brokers_languages" CASCADE;
  DROP INDEX "media_sizes_portrait_sizes_portrait_filename_idx";
  ALTER TABLE "brokers" DROP COLUMN "sort_order";
  ALTER TABLE "brokers_locales" DROP COLUMN "bio";
  ALTER TABLE "media" DROP COLUMN "sizes_portrait_url";
  ALTER TABLE "media" DROP COLUMN "sizes_portrait_width";
  ALTER TABLE "media" DROP COLUMN "sizes_portrait_height";
  ALTER TABLE "media" DROP COLUMN "sizes_portrait_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_portrait_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_portrait_filename";
  DROP TYPE "public"."enum_brokers_languages";`)
}
