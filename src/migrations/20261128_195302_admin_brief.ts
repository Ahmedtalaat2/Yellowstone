import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_properties_purpose" AS ENUM('sale', 'rent');
  CREATE TYPE "public"."enum_properties_completion" AS ENUM('ready', 'offplan');
  CREATE TYPE "public"."enum_properties_type" AS ENUM('apartment', 'villa', 'townhouse', 'penthouse', 'studio', 'commercial');
  CREATE TYPE "public"."enum_properties_availability" AS ENUM('available', 'reserved', 'sold', 'rented');
  CREATE TYPE "public"."enum_properties_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__properties_v_version_purpose" AS ENUM('sale', 'rent');
  CREATE TYPE "public"."enum__properties_v_version_completion" AS ENUM('ready', 'offplan');
  CREATE TYPE "public"."enum__properties_v_version_type" AS ENUM('apartment', 'villa', 'townhouse', 'penthouse', 'studio', 'commercial');
  CREATE TYPE "public"."enum__properties_v_version_availability" AS ENUM('available', 'reserved', 'sold', 'rented');
  CREATE TYPE "public"."enum__properties_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__properties_v_published_locale" AS ENUM('ar', 'en');
  CREATE TYPE "public"."enum_leads_service" AS ENUM('buy', 'invest', 'rent', 'sell', 'manage', 'advice');
  CREATE TABLE "properties_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer
  );
  
  CREATE TABLE "properties_features" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "properties_features_locales" (
  	"name" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "properties" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"purpose" "enum_properties_purpose" DEFAULT 'sale',
  	"completion" "enum_properties_completion" DEFAULT 'ready',
  	"type" "enum_properties_type" DEFAULT 'apartment',
  	"price" numeric,
  	"size" numeric,
  	"bedrooms" numeric,
  	"bathrooms" numeric,
  	"area_id" integer,
  	"project_id" integer,
  	"hero_image_id" integer,
  	"video_url" varchar,
  	"maps_link" varchar,
  	"seo_og_image_id" integer,
  	"slug" varchar,
  	"availability" "enum_properties_availability" DEFAULT 'available',
  	"ref_no" varchar,
  	"featured" boolean,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_properties_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "properties_locales" (
  	"title" varchar,
  	"summary" varchar,
  	"description" jsonb,
  	"address" varchar,
  	"seo_meta_title" varchar,
  	"seo_meta_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_properties_v_version_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_properties_v_version_features" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_properties_v_version_features_locales" (
  	"name" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_properties_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_purpose" "enum__properties_v_version_purpose" DEFAULT 'sale',
  	"version_completion" "enum__properties_v_version_completion" DEFAULT 'ready',
  	"version_type" "enum__properties_v_version_type" DEFAULT 'apartment',
  	"version_price" numeric,
  	"version_size" numeric,
  	"version_bedrooms" numeric,
  	"version_bathrooms" numeric,
  	"version_area_id" integer,
  	"version_project_id" integer,
  	"version_hero_image_id" integer,
  	"version_video_url" varchar,
  	"version_maps_link" varchar,
  	"version_seo_og_image_id" integer,
  	"version_slug" varchar,
  	"version_availability" "enum__properties_v_version_availability" DEFAULT 'available',
  	"version_ref_no" varchar,
  	"version_featured" boolean,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__properties_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__properties_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_properties_v_locales" (
  	"version_title" varchar,
  	"version_summary" varchar,
  	"version_description" jsonb,
  	"version_address" varchar,
  	"version_seo_meta_title" varchar,
  	"version_seo_meta_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "areas_features" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "areas_features_locales" (
  	"name" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "page_views" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"path" varchar NOT NULL,
  	"kind" varchar,
  	"ref_id" numeric,
  	"lang" varchar,
  	"source" varchar,
  	"visitor" varchar,
  	"day" varchar,
  	"device" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "leads" ALTER COLUMN "lead_status" SET DATA TYPE text;
  ALTER TABLE "leads" ALTER COLUMN "lead_status" SET DEFAULT 'new'::text;
  UPDATE "leads" SET "lead_status" = 'interested' WHERE "lead_status" = 'negotiation';
  DROP TYPE "public"."enum_leads_lead_status";
  CREATE TYPE "public"."enum_leads_lead_status" AS ENUM('new', 'contacted', 'interested', 'viewing', 'won', 'lost');
  ALTER TABLE "leads" ALTER COLUMN "lead_status" SET DEFAULT 'new'::"public"."enum_leads_lead_status";
  ALTER TABLE "leads" ALTER COLUMN "lead_status" SET DATA TYPE "public"."enum_leads_lead_status" USING "lead_status"::"public"."enum_leads_lead_status";
  ALTER TABLE "projects" ADD COLUMN "maps_link" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_maps_link" varchar;
  ALTER TABLE "leads" ADD COLUMN "service" "enum_leads_service";
  ALTER TABLE "leads" ADD COLUMN "property_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "properties_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "page_views_id" integer;
  ALTER TABLE "properties_gallery" ADD CONSTRAINT "properties_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "properties_gallery" ADD CONSTRAINT "properties_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "properties_features" ADD CONSTRAINT "properties_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "properties_features_locales" ADD CONSTRAINT "properties_features_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."properties_features"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "properties" ADD CONSTRAINT "properties_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "public"."areas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "properties" ADD CONSTRAINT "properties_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "properties" ADD CONSTRAINT "properties_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "properties" ADD CONSTRAINT "properties_seo_og_image_id_media_id_fk" FOREIGN KEY ("seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "properties_locales" ADD CONSTRAINT "properties_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_properties_v_version_gallery" ADD CONSTRAINT "_properties_v_version_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_properties_v_version_gallery" ADD CONSTRAINT "_properties_v_version_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_properties_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_properties_v_version_features" ADD CONSTRAINT "_properties_v_version_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_properties_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_properties_v_version_features_locales" ADD CONSTRAINT "_properties_v_version_features_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_properties_v_version_features"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_properties_v" ADD CONSTRAINT "_properties_v_parent_id_properties_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_properties_v" ADD CONSTRAINT "_properties_v_version_area_id_areas_id_fk" FOREIGN KEY ("version_area_id") REFERENCES "public"."areas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_properties_v" ADD CONSTRAINT "_properties_v_version_project_id_projects_id_fk" FOREIGN KEY ("version_project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_properties_v" ADD CONSTRAINT "_properties_v_version_hero_image_id_media_id_fk" FOREIGN KEY ("version_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_properties_v" ADD CONSTRAINT "_properties_v_version_seo_og_image_id_media_id_fk" FOREIGN KEY ("version_seo_og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_properties_v_locales" ADD CONSTRAINT "_properties_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_properties_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "areas_features" ADD CONSTRAINT "areas_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."areas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "areas_features_locales" ADD CONSTRAINT "areas_features_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."areas_features"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "properties_gallery_order_idx" ON "properties_gallery" USING btree ("_order");
  CREATE INDEX "properties_gallery_parent_id_idx" ON "properties_gallery" USING btree ("_parent_id");
  CREATE INDEX "properties_gallery_image_idx" ON "properties_gallery" USING btree ("image_id");
  CREATE INDEX "properties_features_order_idx" ON "properties_features" USING btree ("_order");
  CREATE INDEX "properties_features_parent_id_idx" ON "properties_features" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "properties_features_locales_locale_parent_id_unique" ON "properties_features_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "properties_features_locales_parent_id_idx" ON "properties_features_locales" USING btree ("_parent_id");
  CREATE INDEX "properties_area_idx" ON "properties" USING btree ("area_id");
  CREATE INDEX "properties_project_idx" ON "properties" USING btree ("project_id");
  CREATE INDEX "properties_hero_image_idx" ON "properties" USING btree ("hero_image_id");
  CREATE INDEX "properties_seo_seo_og_image_idx" ON "properties" USING btree ("seo_og_image_id");
  CREATE UNIQUE INDEX "properties_slug_idx" ON "properties" USING btree ("slug");
  CREATE INDEX "properties_updated_at_idx" ON "properties" USING btree ("updated_at");
  CREATE INDEX "properties_created_at_idx" ON "properties" USING btree ("created_at");
  CREATE INDEX "properties__status_idx" ON "properties" USING btree ("_status");
  CREATE UNIQUE INDEX "properties_locales_locale_parent_id_unique" ON "properties_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "properties_locales_parent_id_idx" ON "properties_locales" USING btree ("_parent_id");
  CREATE INDEX "_properties_v_version_gallery_order_idx" ON "_properties_v_version_gallery" USING btree ("_order");
  CREATE INDEX "_properties_v_version_gallery_parent_id_idx" ON "_properties_v_version_gallery" USING btree ("_parent_id");
  CREATE INDEX "_properties_v_version_gallery_image_idx" ON "_properties_v_version_gallery" USING btree ("image_id");
  CREATE INDEX "_properties_v_version_features_order_idx" ON "_properties_v_version_features" USING btree ("_order");
  CREATE INDEX "_properties_v_version_features_parent_id_idx" ON "_properties_v_version_features" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_properties_v_version_features_locales_locale_parent_id_uniq" ON "_properties_v_version_features_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_properties_v_version_features_locales_parent_id_idx" ON "_properties_v_version_features_locales" USING btree ("_parent_id");
  CREATE INDEX "_properties_v_parent_idx" ON "_properties_v" USING btree ("parent_id");
  CREATE INDEX "_properties_v_version_version_area_idx" ON "_properties_v" USING btree ("version_area_id");
  CREATE INDEX "_properties_v_version_version_project_idx" ON "_properties_v" USING btree ("version_project_id");
  CREATE INDEX "_properties_v_version_version_hero_image_idx" ON "_properties_v" USING btree ("version_hero_image_id");
  CREATE INDEX "_properties_v_version_seo_version_seo_og_image_idx" ON "_properties_v" USING btree ("version_seo_og_image_id");
  CREATE INDEX "_properties_v_version_version_slug_idx" ON "_properties_v" USING btree ("version_slug");
  CREATE INDEX "_properties_v_version_version_updated_at_idx" ON "_properties_v" USING btree ("version_updated_at");
  CREATE INDEX "_properties_v_version_version_created_at_idx" ON "_properties_v" USING btree ("version_created_at");
  CREATE INDEX "_properties_v_version_version__status_idx" ON "_properties_v" USING btree ("version__status");
  CREATE INDEX "_properties_v_created_at_idx" ON "_properties_v" USING btree ("created_at");
  CREATE INDEX "_properties_v_updated_at_idx" ON "_properties_v" USING btree ("updated_at");
  CREATE INDEX "_properties_v_snapshot_idx" ON "_properties_v" USING btree ("snapshot");
  CREATE INDEX "_properties_v_published_locale_idx" ON "_properties_v" USING btree ("published_locale");
  CREATE INDEX "_properties_v_latest_idx" ON "_properties_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_properties_v_locales_locale_parent_id_unique" ON "_properties_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_properties_v_locales_parent_id_idx" ON "_properties_v_locales" USING btree ("_parent_id");
  CREATE INDEX "areas_features_order_idx" ON "areas_features" USING btree ("_order");
  CREATE INDEX "areas_features_parent_id_idx" ON "areas_features" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "areas_features_locales_locale_parent_id_unique" ON "areas_features_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "areas_features_locales_parent_id_idx" ON "areas_features_locales" USING btree ("_parent_id");
  CREATE INDEX "page_views_path_idx" ON "page_views" USING btree ("path");
  CREATE INDEX "page_views_kind_idx" ON "page_views" USING btree ("kind");
  CREATE INDEX "page_views_ref_id_idx" ON "page_views" USING btree ("ref_id");
  CREATE INDEX "page_views_source_idx" ON "page_views" USING btree ("source");
  CREATE INDEX "page_views_visitor_idx" ON "page_views" USING btree ("visitor");
  CREATE INDEX "page_views_day_idx" ON "page_views" USING btree ("day");
  CREATE INDEX "page_views_updated_at_idx" ON "page_views" USING btree ("updated_at");
  CREATE INDEX "page_views_created_at_idx" ON "page_views" USING btree ("created_at");
  ALTER TABLE "leads" ADD CONSTRAINT "leads_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_properties_fk" FOREIGN KEY ("properties_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_page_views_fk" FOREIGN KEY ("page_views_id") REFERENCES "public"."page_views"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "leads_property_idx" ON "leads" USING btree ("property_id");
  CREATE INDEX "payload_locked_documents_rels_properties_id_idx" ON "payload_locked_documents_rels" USING btree ("properties_id");
  CREATE INDEX "payload_locked_documents_rels_page_views_id_idx" ON "payload_locked_documents_rels" USING btree ("page_views_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "properties_gallery" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "properties_features" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "properties_features_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "properties" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "properties_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_properties_v_version_gallery" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_properties_v_version_features" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_properties_v_version_features_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_properties_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_properties_v_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "areas_features" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "areas_features_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "page_views" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "properties_gallery" CASCADE;
  DROP TABLE "properties_features" CASCADE;
  DROP TABLE "properties_features_locales" CASCADE;
  DROP TABLE "properties" CASCADE;
  DROP TABLE "properties_locales" CASCADE;
  DROP TABLE "_properties_v_version_gallery" CASCADE;
  DROP TABLE "_properties_v_version_features" CASCADE;
  DROP TABLE "_properties_v_version_features_locales" CASCADE;
  DROP TABLE "_properties_v" CASCADE;
  DROP TABLE "_properties_v_locales" CASCADE;
  DROP TABLE "areas_features" CASCADE;
  DROP TABLE "areas_features_locales" CASCADE;
  DROP TABLE "page_views" CASCADE;
  ALTER TABLE "leads" DROP CONSTRAINT "leads_property_id_properties_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_properties_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_page_views_fk";
  
  ALTER TABLE "leads" ALTER COLUMN "lead_status" SET DATA TYPE text;
  ALTER TABLE "leads" ALTER COLUMN "lead_status" SET DEFAULT 'new'::text;
  UPDATE "leads" SET "lead_status" = 'negotiation' WHERE "lead_status" = 'interested';
  DROP TYPE "public"."enum_leads_lead_status";
  CREATE TYPE "public"."enum_leads_lead_status" AS ENUM('new', 'contacted', 'viewing', 'negotiation', 'won', 'lost');
  ALTER TABLE "leads" ALTER COLUMN "lead_status" SET DEFAULT 'new'::"public"."enum_leads_lead_status";
  ALTER TABLE "leads" ALTER COLUMN "lead_status" SET DATA TYPE "public"."enum_leads_lead_status" USING "lead_status"::"public"."enum_leads_lead_status";
  DROP INDEX "leads_property_idx";
  DROP INDEX "payload_locked_documents_rels_properties_id_idx";
  DROP INDEX "payload_locked_documents_rels_page_views_id_idx";
  ALTER TABLE "projects" DROP COLUMN "maps_link";
  ALTER TABLE "_projects_v" DROP COLUMN "version_maps_link";
  ALTER TABLE "leads" DROP COLUMN "service";
  ALTER TABLE "leads" DROP COLUMN "property_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "properties_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "page_views_id";
  DROP TYPE "public"."enum_properties_purpose";
  DROP TYPE "public"."enum_properties_completion";
  DROP TYPE "public"."enum_properties_type";
  DROP TYPE "public"."enum_properties_availability";
  DROP TYPE "public"."enum_properties_status";
  DROP TYPE "public"."enum__properties_v_version_purpose";
  DROP TYPE "public"."enum__properties_v_version_completion";
  DROP TYPE "public"."enum__properties_v_version_type";
  DROP TYPE "public"."enum__properties_v_version_availability";
  DROP TYPE "public"."enum__properties_v_version_status";
  DROP TYPE "public"."enum__properties_v_published_locale";
  DROP TYPE "public"."enum_leads_service";`)
}
