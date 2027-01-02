import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "properties_amenities" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "properties_amenities_locales" (
  	"name" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "properties_nearby" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"minutes" numeric
  );
  
  CREATE TABLE "properties_nearby_locales" (
  	"place" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "_properties_v_version_amenities" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_properties_v_version_amenities_locales" (
  	"name" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_properties_v_version_nearby" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"minutes" numeric,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_properties_v_version_nearby_locales" (
  	"place" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  ALTER TABLE "properties" ADD COLUMN "show_monthly" boolean DEFAULT false;
  ALTER TABLE "properties" ADD COLUMN "show_psf" boolean DEFAULT false;
  ALTER TABLE "properties" ADD COLUMN "show_area_compare" boolean DEFAULT false;
  ALTER TABLE "properties" ADD COLUMN "available_from" timestamp(3) with time zone;
  ALTER TABLE "properties" ADD COLUMN "floor_plan_id" integer;
  ALTER TABLE "_properties_v" ADD COLUMN "version_show_monthly" boolean DEFAULT false;
  ALTER TABLE "_properties_v" ADD COLUMN "version_show_psf" boolean DEFAULT false;
  ALTER TABLE "_properties_v" ADD COLUMN "version_show_area_compare" boolean DEFAULT false;
  ALTER TABLE "_properties_v" ADD COLUMN "version_available_from" timestamp(3) with time zone;
  ALTER TABLE "_properties_v" ADD COLUMN "version_floor_plan_id" integer;
  ALTER TABLE "properties_amenities" ADD CONSTRAINT "properties_amenities_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "properties_amenities_locales" ADD CONSTRAINT "properties_amenities_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."properties_amenities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "properties_nearby" ADD CONSTRAINT "properties_nearby_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "properties_nearby_locales" ADD CONSTRAINT "properties_nearby_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."properties_nearby"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_properties_v_version_amenities" ADD CONSTRAINT "_properties_v_version_amenities_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_properties_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_properties_v_version_amenities_locales" ADD CONSTRAINT "_properties_v_version_amenities_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_properties_v_version_amenities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_properties_v_version_nearby" ADD CONSTRAINT "_properties_v_version_nearby_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_properties_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_properties_v_version_nearby_locales" ADD CONSTRAINT "_properties_v_version_nearby_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_properties_v_version_nearby"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "properties_amenities_order_idx" ON "properties_amenities" USING btree ("_order");
  CREATE INDEX "properties_amenities_parent_id_idx" ON "properties_amenities" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "properties_amenities_locales_locale_parent_id_unique" ON "properties_amenities_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "properties_amenities_locales_parent_id_idx" ON "properties_amenities_locales" USING btree ("_parent_id");
  CREATE INDEX "properties_nearby_order_idx" ON "properties_nearby" USING btree ("_order");
  CREATE INDEX "properties_nearby_parent_id_idx" ON "properties_nearby" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "properties_nearby_locales_locale_parent_id_unique" ON "properties_nearby_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "properties_nearby_locales_parent_id_idx" ON "properties_nearby_locales" USING btree ("_parent_id");
  CREATE INDEX "_properties_v_version_amenities_order_idx" ON "_properties_v_version_amenities" USING btree ("_order");
  CREATE INDEX "_properties_v_version_amenities_parent_id_idx" ON "_properties_v_version_amenities" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_properties_v_version_amenities_locales_locale_parent_id_uni" ON "_properties_v_version_amenities_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_properties_v_version_amenities_locales_parent_id_idx" ON "_properties_v_version_amenities_locales" USING btree ("_parent_id");
  CREATE INDEX "_properties_v_version_nearby_order_idx" ON "_properties_v_version_nearby" USING btree ("_order");
  CREATE INDEX "_properties_v_version_nearby_parent_id_idx" ON "_properties_v_version_nearby" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_properties_v_version_nearby_locales_locale_parent_id_unique" ON "_properties_v_version_nearby_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_properties_v_version_nearby_locales_parent_id_idx" ON "_properties_v_version_nearby_locales" USING btree ("_parent_id");
  ALTER TABLE "properties" ADD CONSTRAINT "properties_floor_plan_id_media_id_fk" FOREIGN KEY ("floor_plan_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_properties_v" ADD CONSTRAINT "_properties_v_version_floor_plan_id_media_id_fk" FOREIGN KEY ("version_floor_plan_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "properties_floor_plan_idx" ON "properties" USING btree ("floor_plan_id");
  CREATE INDEX "_properties_v_version_version_floor_plan_idx" ON "_properties_v" USING btree ("version_floor_plan_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "properties_amenities" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "properties_amenities_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "properties_nearby" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "properties_nearby_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_properties_v_version_amenities" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_properties_v_version_amenities_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_properties_v_version_nearby" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_properties_v_version_nearby_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "properties_amenities" CASCADE;
  DROP TABLE "properties_amenities_locales" CASCADE;
  DROP TABLE "properties_nearby" CASCADE;
  DROP TABLE "properties_nearby_locales" CASCADE;
  DROP TABLE "_properties_v_version_amenities" CASCADE;
  DROP TABLE "_properties_v_version_amenities_locales" CASCADE;
  DROP TABLE "_properties_v_version_nearby" CASCADE;
  DROP TABLE "_properties_v_version_nearby_locales" CASCADE;
  ALTER TABLE "properties" DROP CONSTRAINT "properties_floor_plan_id_media_id_fk";
  
  ALTER TABLE "_properties_v" DROP CONSTRAINT "_properties_v_version_floor_plan_id_media_id_fk";
  
  DROP INDEX "properties_floor_plan_idx";
  DROP INDEX "_properties_v_version_version_floor_plan_idx";
  ALTER TABLE "properties" DROP COLUMN "show_monthly";
  ALTER TABLE "properties" DROP COLUMN "show_psf";
  ALTER TABLE "properties" DROP COLUMN "show_area_compare";
  ALTER TABLE "properties" DROP COLUMN "available_from";
  ALTER TABLE "properties" DROP COLUMN "floor_plan_id";
  ALTER TABLE "_properties_v" DROP COLUMN "version_show_monthly";
  ALTER TABLE "_properties_v" DROP COLUMN "version_show_psf";
  ALTER TABLE "_properties_v" DROP COLUMN "version_show_area_compare";
  ALTER TABLE "_properties_v" DROP COLUMN "version_available_from";
  ALTER TABLE "_properties_v" DROP COLUMN "version_floor_plan_id";`)
}
