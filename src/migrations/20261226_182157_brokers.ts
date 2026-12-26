import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "brokers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"brn" varchar,
  	"phone" varchar,
  	"email" varchar,
  	"active" boolean DEFAULT true,
  	"photo_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "brokers_locales" (
  	"name" varchar NOT NULL,
  	"role" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "brokers_id" integer;
  ALTER TABLE "brokers" ADD CONSTRAINT "brokers_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "brokers_locales" ADD CONSTRAINT "brokers_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."brokers"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "brokers_active_idx" ON "brokers" USING btree ("active");
  CREATE INDEX "brokers_photo_idx" ON "brokers" USING btree ("photo_id");
  CREATE INDEX "brokers_updated_at_idx" ON "brokers" USING btree ("updated_at");
  CREATE INDEX "brokers_created_at_idx" ON "brokers" USING btree ("created_at");
  CREATE UNIQUE INDEX "brokers_locales_locale_parent_id_unique" ON "brokers_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "brokers_locales_parent_id_idx" ON "brokers_locales" USING btree ("_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_brokers_fk" FOREIGN KEY ("brokers_id") REFERENCES "public"."brokers"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_brokers_id_idx" ON "payload_locked_documents_rels" USING btree ("brokers_id");`)
  // whoever was already typed into Site settings > Team moves here, in the same order (created_at links the two inserts)
  await db.execute(sql`
  INSERT INTO "brokers" ("brn", "photo_id", "active", "created_at")
    SELECT "brn", "photo_id", true, date_trunc('second', now()) + "_order" * interval '1 millisecond' FROM "site_settings_team";
  INSERT INTO "brokers_locales" ("name", "role", "_locale", "_parent_id")
    SELECT l."name", l."role", l."_locale", b."id" FROM "site_settings_team" t
    JOIN "site_settings_team_locales" l ON l."_parent_id" = t."id"
    JOIN "brokers" b ON b."created_at" = date_trunc('second', now()) + t."_order" * interval '1 millisecond';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "brokers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "brokers_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "brokers" CASCADE;
  DROP TABLE "brokers_locales" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_brokers_fk";
  
  DROP INDEX "payload_locked_documents_rels_brokers_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "brokers_id";`)
}
