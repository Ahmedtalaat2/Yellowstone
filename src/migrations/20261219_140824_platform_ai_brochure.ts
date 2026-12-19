import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "projects" ADD COLUMN "ai_filled" jsonb;
  ALTER TABLE "projects" ADD COLUMN "ai_reviewed" boolean DEFAULT false;
  ALTER TABLE "_projects_v" ADD COLUMN "version_ai_filled" jsonb;
  ALTER TABLE "_projects_v" ADD COLUMN "version_ai_reviewed" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "projects" DROP COLUMN "ai_filled";
  ALTER TABLE "projects" DROP COLUMN "ai_reviewed";
  ALTER TABLE "_projects_v" DROP COLUMN "version_ai_filled";
  ALTER TABLE "_projects_v" DROP COLUMN "version_ai_reviewed";`)
}
