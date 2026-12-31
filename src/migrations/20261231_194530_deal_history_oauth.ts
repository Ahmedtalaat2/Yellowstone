import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_deal_history_scope" AS ENUM('area', 'project');
  CREATE TYPE "public"."enum_deal_history_kind" AS ENUM('sale', 'rent');
  CREATE TABLE "deal_history" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"scope" "enum_deal_history_scope" NOT NULL,
  	"kind" "enum_deal_history_kind" NOT NULL,
  	"name_ar" varchar,
  	"name_en" varchar,
  	"area_key" varchar,
  	"area_name_ar" varchar,
  	"area_name_en" varchar,
  	"area_id" integer,
  	"project_id" integer,
  	"months" jsonb,
  	"deals" jsonb,
  	"deals12" numeric,
  	"last_month" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "deal_history_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "google_client_id" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "google_client_secret" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "apple_client_id" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "apple_team_id" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "apple_key_id" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "apple_private_key" varchar;
  ALTER TABLE "deal_history" ADD CONSTRAINT "deal_history_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "public"."areas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "deal_history" ADD CONSTRAINT "deal_history_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "deal_history_key_idx" ON "deal_history" USING btree ("key");
  CREATE INDEX "deal_history_scope_idx" ON "deal_history" USING btree ("scope");
  CREATE INDEX "deal_history_kind_idx" ON "deal_history" USING btree ("kind");
  CREATE INDEX "deal_history_area_key_idx" ON "deal_history" USING btree ("area_key");
  CREATE INDEX "deal_history_area_idx" ON "deal_history" USING btree ("area_id");
  CREATE INDEX "deal_history_project_idx" ON "deal_history" USING btree ("project_id");
  CREATE INDEX "deal_history_deals12_idx" ON "deal_history" USING btree ("deals12");
  CREATE INDEX "deal_history_updated_at_idx" ON "deal_history" USING btree ("updated_at");
  CREATE INDEX "deal_history_created_at_idx" ON "deal_history" USING btree ("created_at");
  CREATE UNIQUE INDEX "key_kind_idx" ON "deal_history" USING btree ("key","kind");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_deal_history_fk" FOREIGN KEY ("deal_history_id") REFERENCES "public"."deal_history"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_deal_history_id_idx" ON "payload_locked_documents_rels" USING btree ("deal_history_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "deal_history" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "deal_history" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_deal_history_fk";
  
  DROP INDEX "payload_locked_documents_rels_deal_history_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "deal_history_id";
  ALTER TABLE "site_settings" DROP COLUMN "google_client_id";
  ALTER TABLE "site_settings" DROP COLUMN "google_client_secret";
  ALTER TABLE "site_settings" DROP COLUMN "apple_client_id";
  ALTER TABLE "site_settings" DROP COLUMN "apple_team_id";
  ALTER TABLE "site_settings" DROP COLUMN "apple_key_id";
  ALTER TABLE "site_settings" DROP COLUMN "apple_private_key";
  DROP TYPE "public"."enum_deal_history_scope";
  DROP TYPE "public"."enum_deal_history_kind";`)
}
