import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "projects_floor_plans" ADD COLUMN "label_en" varchar;
  ALTER TABLE "projects_highlights" ADD COLUMN "title_en" varchar;
  ALTER TABLE "projects_highlights" ADD COLUMN "text_en" varchar;
  ALTER TABLE "projects_amenities" ADD COLUMN "name_en" varchar;
  ALTER TABLE "projects_payment_plan" ADD COLUMN "label_en" varchar;
  ALTER TABLE "projects_nearby" ADD COLUMN "place_en" varchar;
  ALTER TABLE "projects" ADD COLUMN "handover_en" varchar;
  ALTER TABLE "projects" ADD COLUMN "title_en" varchar;
  ALTER TABLE "projects" ADD COLUMN "summary_en" varchar;
  ALTER TABLE "projects" ADD COLUMN "description_en" jsonb;
  ALTER TABLE "projects" ADD COLUMN "address_en" varchar;
  ALTER TABLE "projects" ADD COLUMN "seo_meta_title_en" varchar;
  ALTER TABLE "projects" ADD COLUMN "seo_meta_description_en" varchar;
  ALTER TABLE "_projects_v_version_floor_plans" ADD COLUMN "label_en" varchar;
  ALTER TABLE "_projects_v_version_highlights" ADD COLUMN "title_en" varchar;
  ALTER TABLE "_projects_v_version_highlights" ADD COLUMN "text_en" varchar;
  ALTER TABLE "_projects_v_version_amenities" ADD COLUMN "name_en" varchar;
  ALTER TABLE "_projects_v_version_payment_plan" ADD COLUMN "label_en" varchar;
  ALTER TABLE "_projects_v_version_nearby" ADD COLUMN "place_en" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_handover_en" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_title_en" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_summary_en" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_description_en" jsonb;
  ALTER TABLE "_projects_v" ADD COLUMN "version_address_en" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_seo_meta_title_en" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_seo_meta_description_en" varchar;
  ALTER TABLE "properties" ADD COLUMN "allowed_use_en" varchar;
  ALTER TABLE "properties" ADD COLUMN "seo_meta_title_en" varchar;
  ALTER TABLE "properties" ADD COLUMN "seo_meta_description_en" varchar;
  ALTER TABLE "_properties_v" ADD COLUMN "version_allowed_use_en" varchar;
  ALTER TABLE "_properties_v" ADD COLUMN "version_seo_meta_title_en" varchar;
  ALTER TABLE "_properties_v" ADD COLUMN "version_seo_meta_description_en" varchar;
  ALTER TABLE "areas_features" ADD COLUMN "name_en" varchar;
  ALTER TABLE "areas_services" ADD COLUMN "name_en" varchar;
  ALTER TABLE "areas" ADD COLUMN "name_en" varchar;
  ALTER TABLE "areas" ADD COLUMN "short_description_en" varchar;
  ALTER TABLE "areas" ADD COLUMN "description_en" jsonb;
  ALTER TABLE "areas" ADD COLUMN "seo_meta_title_en" varchar;
  ALTER TABLE "areas" ADD COLUMN "seo_meta_description_en" varchar;
  ALTER TABLE "developers" ADD COLUMN "name_en" varchar;
  ALTER TABLE "developers" ADD COLUMN "headquarters_en" varchar;
  ALTER TABLE "developers" ADD COLUMN "short_description_en" varchar;
  ALTER TABLE "developers" ADD COLUMN "description_en" jsonb;
  ALTER TABLE "developers" ADD COLUMN "seo_meta_title_en" varchar;
  ALTER TABLE "developers" ADD COLUMN "seo_meta_description_en" varchar;
  -- the English parts start with the English text already on the site
  UPDATE "projects_floor_plans" r SET "label_en" = l."label" FROM "projects_floor_plans_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "projects_highlights" r SET "title_en" = l."title", "text_en" = l."text" FROM "projects_highlights_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "projects_amenities" r SET "name_en" = l."name" FROM "projects_amenities_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "projects_payment_plan" r SET "label_en" = l."label" FROM "projects_payment_plan_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "projects_nearby" r SET "place_en" = l."place" FROM "projects_nearby_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "projects" r SET "handover_en" = l."handover", "title_en" = l."title", "summary_en" = l."summary", "description_en" = l."description", "address_en" = l."address", "seo_meta_title_en" = l."seo_meta_title", "seo_meta_description_en" = l."seo_meta_description" FROM "projects_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "_projects_v_version_floor_plans" r SET "label_en" = l."label" FROM "_projects_v_version_floor_plans_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "_projects_v_version_highlights" r SET "title_en" = l."title", "text_en" = l."text" FROM "_projects_v_version_highlights_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "_projects_v_version_amenities" r SET "name_en" = l."name" FROM "_projects_v_version_amenities_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "_projects_v_version_payment_plan" r SET "label_en" = l."label" FROM "_projects_v_version_payment_plan_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "_projects_v_version_nearby" r SET "place_en" = l."place" FROM "_projects_v_version_nearby_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "_projects_v" r SET "version_handover_en" = l."version_handover", "version_title_en" = l."version_title", "version_summary_en" = l."version_summary", "version_description_en" = l."version_description", "version_address_en" = l."version_address", "version_seo_meta_title_en" = l."version_seo_meta_title", "version_seo_meta_description_en" = l."version_seo_meta_description" FROM "_projects_v_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "properties" r SET "allowed_use_en" = l."allowed_use", "seo_meta_title_en" = l."seo_meta_title", "seo_meta_description_en" = l."seo_meta_description" FROM "properties_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "_properties_v" r SET "version_allowed_use_en" = l."version_allowed_use", "version_seo_meta_title_en" = l."version_seo_meta_title", "version_seo_meta_description_en" = l."version_seo_meta_description" FROM "_properties_v_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "areas_features" r SET "name_en" = l."name" FROM "areas_features_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "areas_services" r SET "name_en" = l."name" FROM "areas_services_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "areas" r SET "name_en" = l."name", "short_description_en" = l."short_description", "description_en" = l."description", "seo_meta_title_en" = l."seo_meta_title", "seo_meta_description_en" = l."seo_meta_description" FROM "areas_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';
  UPDATE "developers" r SET "name_en" = l."name", "headquarters_en" = l."headquarters", "short_description_en" = l."short_description", "description_en" = l."description", "seo_meta_title_en" = l."seo_meta_title", "seo_meta_description_en" = l."seo_meta_description" FROM "developers_locales" l WHERE l."_parent_id" = r."id" AND l."_locale" = 'en';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "projects_payment_plan" DROP COLUMN "label_en";
  ALTER TABLE "projects_highlights" DROP COLUMN "title_en";
  ALTER TABLE "projects_highlights" DROP COLUMN "text_en";
  ALTER TABLE "projects_floor_plans" DROP COLUMN "label_en";
  ALTER TABLE "projects_amenities" DROP COLUMN "name_en";
  ALTER TABLE "projects_nearby" DROP COLUMN "place_en";
  ALTER TABLE "projects" DROP COLUMN "handover_en";
  ALTER TABLE "projects" DROP COLUMN "title_en";
  ALTER TABLE "projects" DROP COLUMN "summary_en";
  ALTER TABLE "projects" DROP COLUMN "description_en";
  ALTER TABLE "projects" DROP COLUMN "address_en";
  ALTER TABLE "projects" DROP COLUMN "seo_meta_title_en";
  ALTER TABLE "projects" DROP COLUMN "seo_meta_description_en";
  ALTER TABLE "_projects_v_version_payment_plan" DROP COLUMN "label_en";
  ALTER TABLE "_projects_v_version_highlights" DROP COLUMN "title_en";
  ALTER TABLE "_projects_v_version_highlights" DROP COLUMN "text_en";
  ALTER TABLE "_projects_v_version_floor_plans" DROP COLUMN "label_en";
  ALTER TABLE "_projects_v_version_amenities" DROP COLUMN "name_en";
  ALTER TABLE "_projects_v_version_nearby" DROP COLUMN "place_en";
  ALTER TABLE "_projects_v" DROP COLUMN "version_handover_en";
  ALTER TABLE "_projects_v" DROP COLUMN "version_title_en";
  ALTER TABLE "_projects_v" DROP COLUMN "version_summary_en";
  ALTER TABLE "_projects_v" DROP COLUMN "version_description_en";
  ALTER TABLE "_projects_v" DROP COLUMN "version_address_en";
  ALTER TABLE "_projects_v" DROP COLUMN "version_seo_meta_title_en";
  ALTER TABLE "_projects_v" DROP COLUMN "version_seo_meta_description_en";
  ALTER TABLE "properties" DROP COLUMN "allowed_use_en";
  ALTER TABLE "properties" DROP COLUMN "seo_meta_title_en";
  ALTER TABLE "properties" DROP COLUMN "seo_meta_description_en";
  ALTER TABLE "_properties_v" DROP COLUMN "version_allowed_use_en";
  ALTER TABLE "_properties_v" DROP COLUMN "version_seo_meta_title_en";
  ALTER TABLE "_properties_v" DROP COLUMN "version_seo_meta_description_en";
  ALTER TABLE "areas_features" DROP COLUMN "name_en";
  ALTER TABLE "areas_services" DROP COLUMN "name_en";
  ALTER TABLE "areas" DROP COLUMN "name_en";
  ALTER TABLE "areas" DROP COLUMN "short_description_en";
  ALTER TABLE "areas" DROP COLUMN "description_en";
  ALTER TABLE "areas" DROP COLUMN "seo_meta_title_en";
  ALTER TABLE "areas" DROP COLUMN "seo_meta_description_en";
  ALTER TABLE "developers" DROP COLUMN "name_en";
  ALTER TABLE "developers" DROP COLUMN "headquarters_en";
  ALTER TABLE "developers" DROP COLUMN "short_description_en";
  ALTER TABLE "developers" DROP COLUMN "description_en";
  ALTER TABLE "developers" DROP COLUMN "seo_meta_title_en";
  ALTER TABLE "developers" DROP COLUMN "seo_meta_description_en";`)
}
