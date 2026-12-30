import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "members" ADD COLUMN "chat_log" jsonb;
  ALTER TABLE "members" ADD COLUMN "chat_memory" varchar;
  ALTER TABLE "members" ADD COLUMN "chat_at" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "members" DROP COLUMN "chat_log";
  ALTER TABLE "members" DROP COLUMN "chat_memory";
  ALTER TABLE "members" DROP COLUMN "chat_at";`)
}
