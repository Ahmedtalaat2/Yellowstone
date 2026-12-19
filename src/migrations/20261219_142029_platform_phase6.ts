import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_dev_requests_kind" AS ENUM('project', 'property', 'developer');
  CREATE TYPE "public"."enum_dev_requests_action" AS ENUM('create', 'update', 'delete');
  CREATE TYPE "public"."enum_dev_requests_status" AS ENUM('pending', 'approved', 'rejected');
  ALTER TYPE "public"."enum_users_role" ADD VALUE 'developer';
  CREATE TABLE "dev_requests" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_dev_requests_kind" NOT NULL,
  	"action" "enum_dev_requests_action" NOT NULL,
  	"target_id" numeric NOT NULL,
  	"title" varchar,
  	"developer_id" integer,
  	"requested_by_id" integer,
  	"changes" jsonb,
  	"locale" varchar,
  	"status" "enum_dev_requests_status" DEFAULT 'pending',
  	"reason" varchar,
  	"decided_by_id" integer,
  	"decided_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "messages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"thread_id" integer NOT NULL,
  	"from_id" integer,
  	"body" varchar,
  	"request_id" integer,
  	"seen_by_team" boolean DEFAULT false,
  	"seen_by_owner" boolean DEFAULT false,
  	"alerted" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "messages_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  ALTER TABLE "users" ADD COLUMN "developer_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "dev_requests_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "messages_id" integer;
  ALTER TABLE "dev_requests" ADD CONSTRAINT "dev_requests_developer_id_developers_id_fk" FOREIGN KEY ("developer_id") REFERENCES "public"."developers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "dev_requests" ADD CONSTRAINT "dev_requests_requested_by_id_users_id_fk" FOREIGN KEY ("requested_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "dev_requests" ADD CONSTRAINT "dev_requests_decided_by_id_users_id_fk" FOREIGN KEY ("decided_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "messages" ADD CONSTRAINT "messages_thread_id_users_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "messages" ADD CONSTRAINT "messages_from_id_users_id_fk" FOREIGN KEY ("from_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "messages" ADD CONSTRAINT "messages_request_id_dev_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."dev_requests"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "messages_rels" ADD CONSTRAINT "messages_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."messages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "messages_rels" ADD CONSTRAINT "messages_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "dev_requests_target_id_idx" ON "dev_requests" USING btree ("target_id");
  CREATE INDEX "dev_requests_developer_idx" ON "dev_requests" USING btree ("developer_id");
  CREATE INDEX "dev_requests_requested_by_idx" ON "dev_requests" USING btree ("requested_by_id");
  CREATE INDEX "dev_requests_status_idx" ON "dev_requests" USING btree ("status");
  CREATE INDEX "dev_requests_decided_by_idx" ON "dev_requests" USING btree ("decided_by_id");
  CREATE INDEX "dev_requests_updated_at_idx" ON "dev_requests" USING btree ("updated_at");
  CREATE INDEX "dev_requests_created_at_idx" ON "dev_requests" USING btree ("created_at");
  CREATE INDEX "messages_thread_idx" ON "messages" USING btree ("thread_id");
  CREATE INDEX "messages_from_idx" ON "messages" USING btree ("from_id");
  CREATE INDEX "messages_request_idx" ON "messages" USING btree ("request_id");
  CREATE INDEX "messages_seen_by_team_idx" ON "messages" USING btree ("seen_by_team");
  CREATE INDEX "messages_seen_by_owner_idx" ON "messages" USING btree ("seen_by_owner");
  CREATE INDEX "messages_updated_at_idx" ON "messages" USING btree ("updated_at");
  CREATE INDEX "messages_created_at_idx" ON "messages" USING btree ("created_at");
  CREATE INDEX "messages_rels_order_idx" ON "messages_rels" USING btree ("order");
  CREATE INDEX "messages_rels_parent_idx" ON "messages_rels" USING btree ("parent_id");
  CREATE INDEX "messages_rels_path_idx" ON "messages_rels" USING btree ("path");
  CREATE INDEX "messages_rels_media_id_idx" ON "messages_rels" USING btree ("media_id");
  ALTER TABLE "users" ADD CONSTRAINT "users_developer_id_developers_id_fk" FOREIGN KEY ("developer_id") REFERENCES "public"."developers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_dev_requests_fk" FOREIGN KEY ("dev_requests_id") REFERENCES "public"."dev_requests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_messages_fk" FOREIGN KEY ("messages_id") REFERENCES "public"."messages"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_developer_idx" ON "users" USING btree ("developer_id");
  CREATE INDEX "payload_locked_documents_rels_dev_requests_id_idx" ON "payload_locked_documents_rels" USING btree ("dev_requests_id");
  CREATE INDEX "payload_locked_documents_rels_messages_id_idx" ON "payload_locked_documents_rels" USING btree ("messages_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "dev_requests" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "messages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "messages_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "dev_requests" CASCADE;
  DROP TABLE "messages" CASCADE;
  DROP TABLE "messages_rels" CASCADE;
  ALTER TABLE "users" DROP CONSTRAINT "users_developer_id_developers_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_dev_requests_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_messages_fk";
  
  ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE text;
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'staff'::text;
  DROP TYPE "public"."enum_users_role";
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'staff');
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'staff'::"public"."enum_users_role";
  ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE "public"."enum_users_role" USING "role"::"public"."enum_users_role";
  DROP INDEX "users_developer_idx";
  DROP INDEX "payload_locked_documents_rels_dev_requests_id_idx";
  DROP INDEX "payload_locked_documents_rels_messages_id_idx";
  ALTER TABLE "users" DROP COLUMN "developer_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "dev_requests_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "messages_id";
  DROP TYPE "public"."enum_dev_requests_kind";
  DROP TYPE "public"."enum_dev_requests_action";
  DROP TYPE "public"."enum_dev_requests_status";`)
}
