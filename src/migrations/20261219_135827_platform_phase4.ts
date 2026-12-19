import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_market_stats_kind" AS ENUM('sale', 'rent');
  CREATE TABLE "market_stats" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"emirate" varchar DEFAULT 'dubai',
  	"area_key" varchar NOT NULL,
  	"area_id" integer,
  	"month" varchar NOT NULL,
  	"kind" "enum_market_stats_kind" NOT NULL,
  	"count" numeric NOT NULL,
  	"avg_price" numeric,
  	"avg_sqft" numeric,
  	"total" numeric,
  	"source" varchar DEFAULT 'DLD',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "areas" ADD COLUMN "dld_name" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "market_stats_id" integer;
  ALTER TABLE "market_stats" ADD CONSTRAINT "market_stats_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "public"."areas"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "market_stats_emirate_idx" ON "market_stats" USING btree ("emirate");
  CREATE INDEX "market_stats_area_key_idx" ON "market_stats" USING btree ("area_key");
  CREATE INDEX "market_stats_area_idx" ON "market_stats" USING btree ("area_id");
  CREATE INDEX "market_stats_month_idx" ON "market_stats" USING btree ("month");
  CREATE INDEX "market_stats_updated_at_idx" ON "market_stats" USING btree ("updated_at");
  CREATE INDEX "market_stats_created_at_idx" ON "market_stats" USING btree ("created_at");
  CREATE UNIQUE INDEX "areaKey_month_kind_idx" ON "market_stats" USING btree ("area_key","month","kind");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_market_stats_fk" FOREIGN KEY ("market_stats_id") REFERENCES "public"."market_stats"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_market_stats_id_idx" ON "payload_locked_documents_rels" USING btree ("market_stats_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "market_stats" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "market_stats" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_market_stats_fk";
  
  DROP INDEX "payload_locked_documents_rels_market_stats_id_idx";
  ALTER TABLE "areas" DROP COLUMN "dld_name";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "market_stats_id";
  DROP TYPE "public"."enum_market_stats_kind";`)
}
