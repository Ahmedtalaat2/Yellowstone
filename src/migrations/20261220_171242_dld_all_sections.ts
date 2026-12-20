import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_dld_records_dataset" AS ENUM('project', 'broker', 'developer');
  CREATE TYPE "public"."enum_market_stock_kind" AS ENUM('land', 'building', 'unit');
  ALTER TYPE "public"."enum_market_stats_kind" ADD VALUE 'valuation';
  CREATE TABLE "dld_records" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"dataset" "enum_dld_records_dataset" NOT NULL,
  	"number" varchar NOT NULL,
  	"name_ar" varchar,
  	"name_en" varchar,
  	"text" jsonb,
  	"plain" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "market_stock" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"area_key" varchar NOT NULL,
  	"name_ar" varchar,
  	"name_en" varchar,
  	"area_id" integer,
  	"kind" "enum_market_stock_kind" NOT NULL,
  	"count" numeric NOT NULL,
  	"freehold" numeric,
  	"subs" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "dld_records_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "market_stock_id" integer;
  ALTER TABLE "market_stock" ADD CONSTRAINT "market_stock_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "public"."areas"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "dld_records_dataset_idx" ON "dld_records" USING btree ("dataset");
  CREATE INDEX "dld_records_number_idx" ON "dld_records" USING btree ("number");
  CREATE INDEX "dld_records_name_ar_idx" ON "dld_records" USING btree ("name_ar");
  CREATE INDEX "dld_records_name_en_idx" ON "dld_records" USING btree ("name_en");
  CREATE INDEX "dld_records_updated_at_idx" ON "dld_records" USING btree ("updated_at");
  CREATE INDEX "dld_records_created_at_idx" ON "dld_records" USING btree ("created_at");
  CREATE UNIQUE INDEX "dataset_number_idx" ON "dld_records" USING btree ("dataset","number");
  CREATE INDEX "market_stock_area_key_idx" ON "market_stock" USING btree ("area_key");
  CREATE INDEX "market_stock_area_idx" ON "market_stock" USING btree ("area_id");
  CREATE INDEX "market_stock_updated_at_idx" ON "market_stock" USING btree ("updated_at");
  CREATE INDEX "market_stock_created_at_idx" ON "market_stock" USING btree ("created_at");
  CREATE UNIQUE INDEX "areaKey_kind_idx" ON "market_stock" USING btree ("area_key","kind");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_dld_records_fk" FOREIGN KEY ("dld_records_id") REFERENCES "public"."dld_records"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_market_stock_fk" FOREIGN KEY ("market_stock_id") REFERENCES "public"."market_stock"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_dld_records_id_idx" ON "payload_locked_documents_rels" USING btree ("dld_records_id");
  CREATE INDEX "payload_locked_documents_rels_market_stock_id_idx" ON "payload_locked_documents_rels" USING btree ("market_stock_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "dld_records" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "market_stock" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "dld_records" CASCADE;
  DROP TABLE "market_stock" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_dld_records_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_market_stock_fk";
  
  ALTER TABLE "market_stats" ALTER COLUMN "kind" SET DATA TYPE text;
  DROP TYPE "public"."enum_market_stats_kind";
  CREATE TYPE "public"."enum_market_stats_kind" AS ENUM('sale', 'rent');
  ALTER TABLE "market_stats" ALTER COLUMN "kind" SET DATA TYPE "public"."enum_market_stats_kind" USING "kind"::"public"."enum_market_stats_kind";
  DROP INDEX "payload_locked_documents_rels_dld_records_id_idx";
  DROP INDEX "payload_locked_documents_rels_market_stock_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "dld_records_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "market_stock_id";
  DROP TYPE "public"."enum_dld_records_dataset";
  DROP TYPE "public"."enum_market_stock_kind";`)
}
