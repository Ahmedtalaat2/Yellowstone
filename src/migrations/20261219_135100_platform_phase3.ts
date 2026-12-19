import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_members_email_frequency" AS ENUM('instant', 'weekly', 'monthly', 'off');
  CREATE TYPE "public"."enum_members_lang" AS ENUM('ar', 'en');
  CREATE TYPE "public"."enum_consultations_mode" AS ENUM('call', 'video', 'office', 'viewing');
  CREATE TYPE "public"."enum_consultations_status" AS ENUM('upcoming', 'done', 'cancelled', 'noshow');
  CREATE TYPE "public"."enum_consultations_source" AS ENUM('site', 'chat', 'staff');
  ALTER TYPE "public"."enum_users_permissions" ADD VALUE 'clients' BEFORE 'settings';
  CREATE TABLE "members_saved_searches" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"query" varchar,
  	"last_sent_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "members_visitor_ids" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"vid" varchar
  );
  
  CREATE TABLE "members" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL,
  	"name" varchar,
  	"phone" varchar,
  	"score" numeric DEFAULT 0,
  	"last_seen" timestamp(3) with time zone,
  	"email_frequency" "enum_members_email_frequency" DEFAULT 'weekly',
  	"lang" "enum_members_lang" DEFAULT 'ar',
  	"last_digest_at" timestamp(3) with time zone,
  	"lead_id" integer,
  	"blocked" boolean,
  	"interests" jsonb,
  	"otp_hash" varchar,
  	"otp_expires" timestamp(3) with time zone,
  	"otp_tries" numeric,
  	"unsubscribe_token" varchar,
  	"consent_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "members_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"properties_id" integer,
  	"projects_id" integer
  );
  
  CREATE TABLE "consultations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"phone" varchar,
  	"email" varchar,
  	"starts_at" timestamp(3) with time zone NOT NULL,
  	"minutes" numeric DEFAULT 30,
  	"mode" "enum_consultations_mode" DEFAULT 'call',
  	"project_id" integer,
  	"property_id" integer,
  	"topic" varchar,
  	"chat_summary" varchar,
  	"status" "enum_consultations_status" DEFAULT 'upcoming',
  	"advisor_id" integer,
  	"source" "enum_consultations_source" DEFAULT 'site',
  	"member_id" integer,
  	"lead_id" integer,
  	"notes" varchar,
  	"calendar_event_id" varchar,
  	"manage_token" varchar,
  	"reminder_sent_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "page_views" ADD COLUMN "seconds" numeric;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "members_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "consultations_id" integer;
  ALTER TABLE "payload_preferences_rels" ADD COLUMN "members_id" integer;
  ALTER TABLE "members_saved_searches" ADD CONSTRAINT "members_saved_searches_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "members_visitor_ids" ADD CONSTRAINT "members_visitor_ids_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "members" ADD CONSTRAINT "members_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "members_rels" ADD CONSTRAINT "members_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "members_rels" ADD CONSTRAINT "members_rels_properties_fk" FOREIGN KEY ("properties_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "members_rels" ADD CONSTRAINT "members_rels_projects_fk" FOREIGN KEY ("projects_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "consultations" ADD CONSTRAINT "consultations_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "consultations" ADD CONSTRAINT "consultations_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "consultations" ADD CONSTRAINT "consultations_advisor_id_users_id_fk" FOREIGN KEY ("advisor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "consultations" ADD CONSTRAINT "consultations_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "consultations" ADD CONSTRAINT "consultations_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "members_saved_searches_order_idx" ON "members_saved_searches" USING btree ("_order");
  CREATE INDEX "members_saved_searches_parent_id_idx" ON "members_saved_searches" USING btree ("_parent_id");
  CREATE INDEX "members_visitor_ids_order_idx" ON "members_visitor_ids" USING btree ("_order");
  CREATE INDEX "members_visitor_ids_parent_id_idx" ON "members_visitor_ids" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "members_email_idx" ON "members" USING btree ("email");
  CREATE INDEX "members_score_idx" ON "members" USING btree ("score");
  CREATE INDEX "members_last_seen_idx" ON "members" USING btree ("last_seen");
  CREATE INDEX "members_lead_idx" ON "members" USING btree ("lead_id");
  CREATE INDEX "members_unsubscribe_token_idx" ON "members" USING btree ("unsubscribe_token");
  CREATE INDEX "members_updated_at_idx" ON "members" USING btree ("updated_at");
  CREATE INDEX "members_created_at_idx" ON "members" USING btree ("created_at");
  CREATE INDEX "members_rels_order_idx" ON "members_rels" USING btree ("order");
  CREATE INDEX "members_rels_parent_idx" ON "members_rels" USING btree ("parent_id");
  CREATE INDEX "members_rels_path_idx" ON "members_rels" USING btree ("path");
  CREATE INDEX "members_rels_properties_id_idx" ON "members_rels" USING btree ("properties_id");
  CREATE INDEX "members_rels_projects_id_idx" ON "members_rels" USING btree ("projects_id");
  CREATE INDEX "consultations_starts_at_idx" ON "consultations" USING btree ("starts_at");
  CREATE INDEX "consultations_project_idx" ON "consultations" USING btree ("project_id");
  CREATE INDEX "consultations_property_idx" ON "consultations" USING btree ("property_id");
  CREATE INDEX "consultations_status_idx" ON "consultations" USING btree ("status");
  CREATE INDEX "consultations_advisor_idx" ON "consultations" USING btree ("advisor_id");
  CREATE INDEX "consultations_member_idx" ON "consultations" USING btree ("member_id");
  CREATE INDEX "consultations_lead_idx" ON "consultations" USING btree ("lead_id");
  CREATE INDEX "consultations_manage_token_idx" ON "consultations" USING btree ("manage_token");
  CREATE INDEX "consultations_updated_at_idx" ON "consultations" USING btree ("updated_at");
  CREATE INDEX "consultations_created_at_idx" ON "consultations" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_members_fk" FOREIGN KEY ("members_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_consultations_fk" FOREIGN KEY ("consultations_id") REFERENCES "public"."consultations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_members_fk" FOREIGN KEY ("members_id") REFERENCES "public"."members"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_members_id_idx" ON "payload_locked_documents_rels" USING btree ("members_id");
  CREATE INDEX "payload_locked_documents_rels_consultations_id_idx" ON "payload_locked_documents_rels" USING btree ("consultations_id");
  CREATE INDEX "payload_preferences_rels_members_id_idx" ON "payload_preferences_rels" USING btree ("members_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "members_saved_searches" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "members_visitor_ids" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "members" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "members_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "consultations" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "members_saved_searches" CASCADE;
  DROP TABLE "members_visitor_ids" CASCADE;
  DROP TABLE "members" CASCADE;
  DROP TABLE "members_rels" CASCADE;
  DROP TABLE "consultations" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_members_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_consultations_fk";
  
  ALTER TABLE "payload_preferences_rels" DROP CONSTRAINT "payload_preferences_rels_members_fk";
  
  ALTER TABLE "users_permissions" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_users_permissions";
  CREATE TYPE "public"."enum_users_permissions" AS ENUM('projects', 'properties', 'posts', 'catalog', 'media', 'leads_all', 'leads_own', 'settings');
  ALTER TABLE "users_permissions" ALTER COLUMN "value" SET DATA TYPE "public"."enum_users_permissions" USING "value"::"public"."enum_users_permissions";
  DROP INDEX "payload_locked_documents_rels_members_id_idx";
  DROP INDEX "payload_locked_documents_rels_consultations_id_idx";
  DROP INDEX "payload_preferences_rels_members_id_idx";
  ALTER TABLE "page_views" DROP COLUMN "seconds";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "members_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "consultations_id";
  ALTER TABLE "payload_preferences_rels" DROP COLUMN "members_id";
  DROP TYPE "public"."enum_members_email_frequency";
  DROP TYPE "public"."enum_members_lang";
  DROP TYPE "public"."enum_consultations_mode";
  DROP TYPE "public"."enum_consultations_status";
  DROP TYPE "public"."enum_consultations_source";`)
}
