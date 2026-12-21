import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "members" ADD COLUMN "notif_seen_at" timestamp(3) with time zone;
  ALTER TABLE "members_rels" ADD COLUMN "areas_id" integer;
  ALTER TABLE "members_rels" ADD COLUMN "developers_id" integer;
  ALTER TABLE "members_rels" ADD CONSTRAINT "members_rels_areas_fk" FOREIGN KEY ("areas_id") REFERENCES "public"."areas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "members_rels" ADD CONSTRAINT "members_rels_developers_fk" FOREIGN KEY ("developers_id") REFERENCES "public"."developers"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "members_rels_areas_id_idx" ON "members_rels" USING btree ("areas_id");
  CREATE INDEX "members_rels_developers_id_idx" ON "members_rels" USING btree ("developers_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "members_rels" DROP CONSTRAINT "members_rels_areas_fk";
  
  ALTER TABLE "members_rels" DROP CONSTRAINT "members_rels_developers_fk";
  
  DROP INDEX "members_rels_areas_id_idx";
  DROP INDEX "members_rels_developers_id_idx";
  ALTER TABLE "members" DROP COLUMN "notif_seen_at";
  ALTER TABLE "members_rels" DROP COLUMN "areas_id";
  ALTER TABLE "members_rels" DROP COLUMN "developers_id";`)
}
