import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "projects" ADD COLUMN "likes" numeric DEFAULT 0;
  ALTER TABLE "_projects_v" ADD COLUMN "version_likes" numeric DEFAULT 0;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "projects" DROP COLUMN "likes";
  ALTER TABLE "_projects_v" DROP COLUMN "version_likes";`)
}
