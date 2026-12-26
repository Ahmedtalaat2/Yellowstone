import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** The brokers uploaded from the DLD file are removed for good: the site lists only our own team (site settings). */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`DELETE FROM "dld_records" WHERE "dataset" = 'broker';`)
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // nothing to put back
}
