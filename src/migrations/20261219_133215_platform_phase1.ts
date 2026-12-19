import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_projects_category" AS ENUM('residential', 'commercial');
  CREATE TYPE "public"."enum__projects_v_version_category" AS ENUM('residential', 'commercial');
  CREATE TYPE "public"."enum_properties_category" AS ENUM('residential', 'commercial');
  CREATE TYPE "public"."enum_properties_zone" AS ENUM('freezone', 'mainland');
  CREATE TYPE "public"."enum__properties_v_version_category" AS ENUM('residential', 'commercial');
  CREATE TYPE "public"."enum__properties_v_version_zone" AS ENUM('freezone', 'mainland');
  CREATE TYPE "public"."enum_areas_services_kind" AS ENUM('school', 'university', 'mosque', 'hospital', 'park', 'mall', 'metro', 'beach');
  CREATE TYPE "public"."enum_price_history_kind" AS ENUM('project', 'property');
  CREATE TYPE "public"."enum_price_history_purpose" AS ENUM('sale', 'rent');
  ALTER TYPE "public"."enum_projects_property_types" ADD VALUE 'office';
  ALTER TYPE "public"."enum_projects_property_types" ADD VALUE 'shop';
  ALTER TYPE "public"."enum_projects_property_types" ADD VALUE 'warehouse';
  ALTER TYPE "public"."enum_projects_property_types" ADD VALUE 'factory';
  ALTER TYPE "public"."enum_projects_property_types" ADD VALUE 'land';
  ALTER TYPE "public"."enum_projects_units_type" ADD VALUE 'office';
  ALTER TYPE "public"."enum_projects_units_type" ADD VALUE 'shop';
  ALTER TYPE "public"."enum_projects_units_type" ADD VALUE 'warehouse';
  ALTER TYPE "public"."enum_projects_units_type" ADD VALUE 'factory';
  ALTER TYPE "public"."enum_projects_units_type" ADD VALUE 'land';
  ALTER TYPE "public"."enum_projects_build_status" ADD VALUE 'upcoming' BEFORE 'rent';
  ALTER TYPE "public"."enum__projects_v_version_property_types" ADD VALUE 'office';
  ALTER TYPE "public"."enum__projects_v_version_property_types" ADD VALUE 'shop';
  ALTER TYPE "public"."enum__projects_v_version_property_types" ADD VALUE 'warehouse';
  ALTER TYPE "public"."enum__projects_v_version_property_types" ADD VALUE 'factory';
  ALTER TYPE "public"."enum__projects_v_version_property_types" ADD VALUE 'land';
  ALTER TYPE "public"."enum__projects_v_version_units_type" ADD VALUE 'office';
  ALTER TYPE "public"."enum__projects_v_version_units_type" ADD VALUE 'shop';
  ALTER TYPE "public"."enum__projects_v_version_units_type" ADD VALUE 'warehouse';
  ALTER TYPE "public"."enum__projects_v_version_units_type" ADD VALUE 'factory';
  ALTER TYPE "public"."enum__projects_v_version_units_type" ADD VALUE 'land';
  ALTER TYPE "public"."enum_properties_type" ADD VALUE 'office';
  ALTER TYPE "public"."enum_properties_type" ADD VALUE 'shop';
  ALTER TYPE "public"."enum_properties_type" ADD VALUE 'warehouse';
  ALTER TYPE "public"."enum_properties_type" ADD VALUE 'factory';
  ALTER TYPE "public"."enum_properties_type" ADD VALUE 'land';
  ALTER TYPE "public"."enum__properties_v_version_type" ADD VALUE 'office';
  ALTER TYPE "public"."enum__properties_v_version_type" ADD VALUE 'shop';
  ALTER TYPE "public"."enum__properties_v_version_type" ADD VALUE 'warehouse';
  ALTER TYPE "public"."enum__properties_v_version_type" ADD VALUE 'factory';
  ALTER TYPE "public"."enum__properties_v_version_type" ADD VALUE 'land';
  CREATE TABLE "areas_services" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"kind" "enum_areas_services_kind" NOT NULL,
  	"minutes" numeric
  );
  
  CREATE TABLE "areas_services_locales" (
  	"name" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "price_history" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_price_history_kind" NOT NULL,
  	"ref_id" numeric NOT NULL,
  	"price" numeric NOT NULL,
  	"previous" numeric,
  	"purpose" "enum_price_history_purpose" DEFAULT 'sale',
  	"date" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "site_settings" ALTER COLUMN "phone" SET DEFAULT '+971 4 000 0000';
  ALTER TABLE "site_settings" ALTER COLUMN "phone2" SET DEFAULT '+971 50 000 0000';
  ALTER TABLE "site_settings" ALTER COLUMN "whatsapp" SET DEFAULT '971500000000';
  ALTER TABLE "site_settings" ALTER COLUMN "email" SET DEFAULT 'info@jisrix.com';
  ALTER TABLE "site_settings" ALTER COLUMN "instagram" SET DEFAULT '';
  ALTER TABLE "site_settings_locales" ALTER COLUMN "address" SET DEFAULT 'برج تجريبي، الدور 10، مكتب 1001، الخليج التجاري، دبي';
  ALTER TABLE "projects" ADD COLUMN "category" "enum_projects_category" DEFAULT 'residential';
  ALTER TABLE "projects" ADD COLUMN "completion_percent" numeric;
  ALTER TABLE "projects" ADD COLUMN "permit_number" varchar;
  ALTER TABLE "projects" ADD COLUMN "lat" numeric;
  ALTER TABLE "projects" ADD COLUMN "lng" numeric;
  ALTER TABLE "_projects_v" ADD COLUMN "version_category" "enum__projects_v_version_category" DEFAULT 'residential';
  ALTER TABLE "_projects_v" ADD COLUMN "version_completion_percent" numeric;
  ALTER TABLE "_projects_v" ADD COLUMN "version_permit_number" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_lat" numeric;
  ALTER TABLE "_projects_v" ADD COLUMN "version_lng" numeric;
  ALTER TABLE "properties" ADD COLUMN "category" "enum_properties_category" DEFAULT 'residential';
  ALTER TABLE "properties" ADD COLUMN "service_charge" numeric;
  ALTER TABLE "properties" ADD COLUMN "developer_id" integer;
  ALTER TABLE "properties" ADD COLUMN "permit_number" varchar;
  ALTER TABLE "properties" ADD COLUMN "lat" numeric;
  ALTER TABLE "properties" ADD COLUMN "lng" numeric;
  ALTER TABLE "properties" ADD COLUMN "cheques" numeric;
  ALTER TABLE "properties" ADD COLUMN "furnished" boolean;
  ALTER TABLE "properties" ADD COLUMN "zone" "enum_properties_zone";
  ALTER TABLE "properties" ADD COLUMN "power_kw" numeric;
  ALTER TABLE "properties" ADD COLUMN "ceiling_height" numeric;
  ALTER TABLE "properties" ADD COLUMN "loading_bays" numeric;
  ALTER TABLE "properties_locales" ADD COLUMN "allowed_use" varchar;
  ALTER TABLE "_properties_v" ADD COLUMN "version_category" "enum__properties_v_version_category" DEFAULT 'residential';
  ALTER TABLE "_properties_v" ADD COLUMN "version_service_charge" numeric;
  ALTER TABLE "_properties_v" ADD COLUMN "version_developer_id" integer;
  ALTER TABLE "_properties_v" ADD COLUMN "version_permit_number" varchar;
  ALTER TABLE "_properties_v" ADD COLUMN "version_lat" numeric;
  ALTER TABLE "_properties_v" ADD COLUMN "version_lng" numeric;
  ALTER TABLE "_properties_v" ADD COLUMN "version_cheques" numeric;
  ALTER TABLE "_properties_v" ADD COLUMN "version_furnished" boolean;
  ALTER TABLE "_properties_v" ADD COLUMN "version_zone" "enum__properties_v_version_zone";
  ALTER TABLE "_properties_v" ADD COLUMN "version_power_kw" numeric;
  ALTER TABLE "_properties_v" ADD COLUMN "version_ceiling_height" numeric;
  ALTER TABLE "_properties_v" ADD COLUMN "version_loading_bays" numeric;
  ALTER TABLE "_properties_v_locales" ADD COLUMN "version_allowed_use" varchar;
  ALTER TABLE "areas" ADD COLUMN "maps_link" varchar;
  ALTER TABLE "areas" ADD COLUMN "lat" numeric;
  ALTER TABLE "areas" ADD COLUMN "lng" numeric;
  ALTER TABLE "areas_locales" ADD COLUMN "short_description" varchar;
  ALTER TABLE "developers" ADD COLUMN "founded_year" numeric;
  ALTER TABLE "developers" ADD COLUMN "dld_number" varchar;
  ALTER TABLE "developers_locales" ADD COLUMN "short_description" varchar;
  ALTER TABLE "developers_locales" ADD COLUMN "headquarters" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "price_history_id" integer;
  ALTER TABLE "areas_services" ADD CONSTRAINT "areas_services_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."areas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "areas_services_locales" ADD CONSTRAINT "areas_services_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."areas_services"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "areas_services_order_idx" ON "areas_services" USING btree ("_order");
  CREATE INDEX "areas_services_parent_id_idx" ON "areas_services" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "areas_services_locales_locale_parent_id_unique" ON "areas_services_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "areas_services_locales_parent_id_idx" ON "areas_services_locales" USING btree ("_parent_id");
  CREATE INDEX "price_history_kind_idx" ON "price_history" USING btree ("kind");
  CREATE INDEX "price_history_ref_id_idx" ON "price_history" USING btree ("ref_id");
  CREATE INDEX "price_history_date_idx" ON "price_history" USING btree ("date");
  CREATE INDEX "price_history_updated_at_idx" ON "price_history" USING btree ("updated_at");
  CREATE INDEX "price_history_created_at_idx" ON "price_history" USING btree ("created_at");
  ALTER TABLE "properties" ADD CONSTRAINT "properties_developer_id_developers_id_fk" FOREIGN KEY ("developer_id") REFERENCES "public"."developers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_properties_v" ADD CONSTRAINT "_properties_v_version_developer_id_developers_id_fk" FOREIGN KEY ("version_developer_id") REFERENCES "public"."developers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_price_history_fk" FOREIGN KEY ("price_history_id") REFERENCES "public"."price_history"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "properties_developer_idx" ON "properties" USING btree ("developer_id");
  CREATE INDEX "_properties_v_version_version_developer_idx" ON "_properties_v" USING btree ("version_developer_id");
  CREATE INDEX "payload_locked_documents_rels_price_history_id_idx" ON "payload_locked_documents_rels" USING btree ("price_history_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "areas_services" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "areas_services_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "price_history" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "areas_services" CASCADE;
  DROP TABLE "areas_services_locales" CASCADE;
  DROP TABLE "price_history" CASCADE;
  ALTER TABLE "properties" DROP CONSTRAINT "properties_developer_id_developers_id_fk";
  
  ALTER TABLE "_properties_v" DROP CONSTRAINT "_properties_v_version_developer_id_developers_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_price_history_fk";
  
  ALTER TABLE "projects_property_types" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_projects_property_types";
  CREATE TYPE "public"."enum_projects_property_types" AS ENUM('apartment', 'villa', 'townhouse', 'penthouse', 'studio', 'commercial');
  ALTER TABLE "projects_property_types" ALTER COLUMN "value" SET DATA TYPE "public"."enum_projects_property_types" USING "value"::"public"."enum_projects_property_types";
  ALTER TABLE "projects_units" ALTER COLUMN "type" SET DATA TYPE text;
  DROP TYPE "public"."enum_projects_units_type";
  CREATE TYPE "public"."enum_projects_units_type" AS ENUM('apartment', 'villa', 'townhouse', 'penthouse', 'studio', 'commercial');
  ALTER TABLE "projects_units" ALTER COLUMN "type" SET DATA TYPE "public"."enum_projects_units_type" USING "type"::"public"."enum_projects_units_type";
  ALTER TABLE "projects" ALTER COLUMN "status" SET DATA TYPE text;
  ALTER TABLE "projects" ALTER COLUMN "status" SET DEFAULT 'offplan'::text;
  ALTER TABLE "_projects_v" ALTER COLUMN "version_status" SET DATA TYPE text;
  ALTER TABLE "_projects_v" ALTER COLUMN "version_status" SET DEFAULT 'offplan'::text;
  DROP TYPE "public"."enum_projects_build_status";
  CREATE TYPE "public"."enum_projects_build_status" AS ENUM('offplan', 'ready', 'rent');
  ALTER TABLE "projects" ALTER COLUMN "status" SET DEFAULT 'offplan'::"public"."enum_projects_build_status";
  ALTER TABLE "projects" ALTER COLUMN "status" SET DATA TYPE "public"."enum_projects_build_status" USING "status"::"public"."enum_projects_build_status";
  ALTER TABLE "_projects_v" ALTER COLUMN "version_status" SET DEFAULT 'offplan'::"public"."enum_projects_build_status";
  ALTER TABLE "_projects_v" ALTER COLUMN "version_status" SET DATA TYPE "public"."enum_projects_build_status" USING "version_status"::"public"."enum_projects_build_status";
  ALTER TABLE "_projects_v_version_property_types" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum__projects_v_version_property_types";
  CREATE TYPE "public"."enum__projects_v_version_property_types" AS ENUM('apartment', 'villa', 'townhouse', 'penthouse', 'studio', 'commercial');
  ALTER TABLE "_projects_v_version_property_types" ALTER COLUMN "value" SET DATA TYPE "public"."enum__projects_v_version_property_types" USING "value"::"public"."enum__projects_v_version_property_types";
  ALTER TABLE "_projects_v_version_units" ALTER COLUMN "type" SET DATA TYPE text;
  DROP TYPE "public"."enum__projects_v_version_units_type";
  CREATE TYPE "public"."enum__projects_v_version_units_type" AS ENUM('apartment', 'villa', 'townhouse', 'penthouse', 'studio', 'commercial');
  ALTER TABLE "_projects_v_version_units" ALTER COLUMN "type" SET DATA TYPE "public"."enum__projects_v_version_units_type" USING "type"::"public"."enum__projects_v_version_units_type";
  ALTER TABLE "properties" ALTER COLUMN "type" SET DATA TYPE text;
  ALTER TABLE "properties" ALTER COLUMN "type" SET DEFAULT 'apartment'::text;
  DROP TYPE "public"."enum_properties_type";
  CREATE TYPE "public"."enum_properties_type" AS ENUM('apartment', 'villa', 'townhouse', 'penthouse', 'studio', 'commercial');
  ALTER TABLE "properties" ALTER COLUMN "type" SET DEFAULT 'apartment'::"public"."enum_properties_type";
  ALTER TABLE "properties" ALTER COLUMN "type" SET DATA TYPE "public"."enum_properties_type" USING "type"::"public"."enum_properties_type";
  ALTER TABLE "_properties_v" ALTER COLUMN "version_type" SET DATA TYPE text;
  ALTER TABLE "_properties_v" ALTER COLUMN "version_type" SET DEFAULT 'apartment'::text;
  DROP TYPE "public"."enum__properties_v_version_type";
  CREATE TYPE "public"."enum__properties_v_version_type" AS ENUM('apartment', 'villa', 'townhouse', 'penthouse', 'studio', 'commercial');
  ALTER TABLE "_properties_v" ALTER COLUMN "version_type" SET DEFAULT 'apartment'::"public"."enum__properties_v_version_type";
  ALTER TABLE "_properties_v" ALTER COLUMN "version_type" SET DATA TYPE "public"."enum__properties_v_version_type" USING "version_type"::"public"."enum__properties_v_version_type";
  DROP INDEX "properties_developer_idx";
  DROP INDEX "_properties_v_version_version_developer_idx";
  DROP INDEX "payload_locked_documents_rels_price_history_id_idx";
  ALTER TABLE "site_settings" ALTER COLUMN "phone" SET DEFAULT '+971 56 120 9110';
  ALTER TABLE "site_settings" ALTER COLUMN "phone2" SET DEFAULT '+971 55 637 5710';
  ALTER TABLE "site_settings" ALTER COLUMN "whatsapp" SET DEFAULT '971561209110';
  ALTER TABLE "site_settings" ALTER COLUMN "email" SET DEFAULT 'info@yellowstonedxb.ae';
  ALTER TABLE "site_settings" ALTER COLUMN "instagram" SET DEFAULT 'https://www.instagram.com/yellowstone_dubai/';
  ALTER TABLE "site_settings_locales" ALTER COLUMN "address" SET DEFAULT 'Citybank Tower، الدور 12، مكتب 1201، مدينة دبي الطبية';
  ALTER TABLE "projects" DROP COLUMN "category";
  ALTER TABLE "projects" DROP COLUMN "completion_percent";
  ALTER TABLE "projects" DROP COLUMN "permit_number";
  ALTER TABLE "projects" DROP COLUMN "lat";
  ALTER TABLE "projects" DROP COLUMN "lng";
  ALTER TABLE "_projects_v" DROP COLUMN "version_category";
  ALTER TABLE "_projects_v" DROP COLUMN "version_completion_percent";
  ALTER TABLE "_projects_v" DROP COLUMN "version_permit_number";
  ALTER TABLE "_projects_v" DROP COLUMN "version_lat";
  ALTER TABLE "_projects_v" DROP COLUMN "version_lng";
  ALTER TABLE "properties" DROP COLUMN "category";
  ALTER TABLE "properties" DROP COLUMN "service_charge";
  ALTER TABLE "properties" DROP COLUMN "developer_id";
  ALTER TABLE "properties" DROP COLUMN "permit_number";
  ALTER TABLE "properties" DROP COLUMN "lat";
  ALTER TABLE "properties" DROP COLUMN "lng";
  ALTER TABLE "properties" DROP COLUMN "cheques";
  ALTER TABLE "properties" DROP COLUMN "furnished";
  ALTER TABLE "properties" DROP COLUMN "zone";
  ALTER TABLE "properties" DROP COLUMN "power_kw";
  ALTER TABLE "properties" DROP COLUMN "ceiling_height";
  ALTER TABLE "properties" DROP COLUMN "loading_bays";
  ALTER TABLE "properties_locales" DROP COLUMN "allowed_use";
  ALTER TABLE "_properties_v" DROP COLUMN "version_category";
  ALTER TABLE "_properties_v" DROP COLUMN "version_service_charge";
  ALTER TABLE "_properties_v" DROP COLUMN "version_developer_id";
  ALTER TABLE "_properties_v" DROP COLUMN "version_permit_number";
  ALTER TABLE "_properties_v" DROP COLUMN "version_lat";
  ALTER TABLE "_properties_v" DROP COLUMN "version_lng";
  ALTER TABLE "_properties_v" DROP COLUMN "version_cheques";
  ALTER TABLE "_properties_v" DROP COLUMN "version_furnished";
  ALTER TABLE "_properties_v" DROP COLUMN "version_zone";
  ALTER TABLE "_properties_v" DROP COLUMN "version_power_kw";
  ALTER TABLE "_properties_v" DROP COLUMN "version_ceiling_height";
  ALTER TABLE "_properties_v" DROP COLUMN "version_loading_bays";
  ALTER TABLE "_properties_v_locales" DROP COLUMN "version_allowed_use";
  ALTER TABLE "areas" DROP COLUMN "maps_link";
  ALTER TABLE "areas" DROP COLUMN "lat";
  ALTER TABLE "areas" DROP COLUMN "lng";
  ALTER TABLE "areas_locales" DROP COLUMN "short_description";
  ALTER TABLE "developers" DROP COLUMN "founded_year";
  ALTER TABLE "developers" DROP COLUMN "dld_number";
  ALTER TABLE "developers_locales" DROP COLUMN "short_description";
  ALTER TABLE "developers_locales" DROP COLUMN "headquarters";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "price_history_id";
  DROP TYPE "public"."enum_projects_category";
  DROP TYPE "public"."enum__projects_v_version_category";
  DROP TYPE "public"."enum_properties_category";
  DROP TYPE "public"."enum_properties_zone";
  DROP TYPE "public"."enum__properties_v_version_category";
  DROP TYPE "public"."enum__properties_v_version_zone";
  DROP TYPE "public"."enum_areas_services_kind";
  DROP TYPE "public"."enum_price_history_kind";
  DROP TYPE "public"."enum_price_history_purpose";`)
}
