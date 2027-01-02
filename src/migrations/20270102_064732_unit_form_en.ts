import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "properties_features" ADD COLUMN "name_en" varchar;
  ALTER TABLE "properties_amenities" ADD COLUMN "name_en" varchar;
  ALTER TABLE "properties_nearby" ADD COLUMN "place_en" varchar;
  ALTER TABLE "properties" ADD COLUMN "title_en" varchar;
  ALTER TABLE "properties" ADD COLUMN "summary_en" varchar;
  ALTER TABLE "properties" ADD COLUMN "description_en" jsonb;
  ALTER TABLE "properties" ADD COLUMN "address_en" varchar;
  ALTER TABLE "_properties_v_version_features" ADD COLUMN "name_en" varchar;
  ALTER TABLE "_properties_v_version_amenities" ADD COLUMN "name_en" varchar;
  ALTER TABLE "_properties_v_version_nearby" ADD COLUMN "place_en" varchar;
  ALTER TABLE "_properties_v" ADD COLUMN "version_title_en" varchar;
  ALTER TABLE "_properties_v" ADD COLUMN "version_summary_en" varchar;
  ALTER TABLE "_properties_v" ADD COLUMN "version_description_en" jsonb;
  ALTER TABLE "_properties_v" ADD COLUMN "version_address_en" varchar;
  -- the English part starts with the English text the units already have
  UPDATE "properties" p SET "title_en" = l."title", "summary_en" = l."summary", "description_en" = l."description", "address_en" = l."address"
    FROM "properties_locales" l WHERE l."_parent_id" = p."id" AND l."_locale" = 'en';
  UPDATE "_properties_v" v SET "version_title_en" = l."version_title", "version_summary_en" = l."version_summary", "version_description_en" = l."version_description", "version_address_en" = l."version_address"
    FROM "_properties_v_locales" l WHERE l."_parent_id" = v."id" AND l."_locale" = 'en';
  UPDATE "properties_features" r SET "name_en" = l."name" FROM "properties_features_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "properties_amenities" r SET "name_en" = l."name" FROM "properties_amenities_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "properties_nearby" r SET "place_en" = l."place" FROM "properties_nearby_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "_properties_v_version_features" r SET "name_en" = l."name" FROM "_properties_v_version_features_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "_properties_v_version_amenities" r SET "name_en" = l."name" FROM "_properties_v_version_amenities_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "_properties_v_version_nearby" r SET "place_en" = l."place" FROM "_properties_v_version_nearby_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "properties_features" DROP COLUMN "name_en";
  ALTER TABLE "properties_amenities" DROP COLUMN "name_en";
  ALTER TABLE "properties_nearby" DROP COLUMN "place_en";
  ALTER TABLE "properties" DROP COLUMN "title_en";
  ALTER TABLE "properties" DROP COLUMN "summary_en";
  ALTER TABLE "properties" DROP COLUMN "description_en";
  ALTER TABLE "properties" DROP COLUMN "address_en";
  ALTER TABLE "_properties_v_version_features" DROP COLUMN "name_en";
  ALTER TABLE "_properties_v_version_amenities" DROP COLUMN "name_en";
  ALTER TABLE "_properties_v_version_nearby" DROP COLUMN "place_en";
  ALTER TABLE "_properties_v" DROP COLUMN "version_title_en";
  ALTER TABLE "_properties_v" DROP COLUMN "version_summary_en";
  ALTER TABLE "_properties_v" DROP COLUMN "version_description_en";
  ALTER TABLE "_properties_v" DROP COLUMN "version_address_en";`)
}
