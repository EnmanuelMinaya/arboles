import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1796329104841 implements MigrationInterface {
    name = 'InitialSchema1796329104841'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "processed_visit_events" ("user_id" uuid NOT NULL, "client_event_id" uuid NOT NULL, "tree_id" uuid NOT NULL, "occurred_at" TIMESTAMP WITH TIME ZONE NOT NULL, "processed_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_7f32e9b05e8a37498d5315fb673" PRIMARY KEY ("user_id", "client_event_id"))`);
        await queryRunner.query(`CREATE INDEX "idx_processed_visit_events_tree_id" ON "processed_visit_events"  ("tree_id") `);
        await queryRunner.query(`CREATE TABLE "user_achievements" ("user_id" uuid NOT NULL, "achievement_id" uuid NOT NULL, "unlocked_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a103993b75768d942744e4b3b40" PRIMARY KEY ("user_id", "achievement_id"))`);
        await queryRunner.query(`CREATE INDEX "idx_user_achievements_achievement_id" ON "user_achievements"  ("achievement_id") `);
        await queryRunner.query(`CREATE TABLE "user_tree_visits" ("user_id" uuid NOT NULL, "tree_id" uuid NOT NULL, "first_visited_at" TIMESTAMP WITH TIME ZONE NOT NULL, "last_visited_at" TIMESTAMP WITH TIME ZONE NOT NULL, "visit_count" integer NOT NULL DEFAULT '1', CONSTRAINT "chk_user_tree_visits_count" CHECK ("visit_count" >= 1), CONSTRAINT "chk_user_tree_visits_dates" CHECK ("first_visited_at" <= "last_visited_at"), CONSTRAINT "PK_7f75bc651f8154127f5bf36d678" PRIMARY KEY ("user_id", "tree_id"))`);
        await queryRunner.query(`CREATE INDEX "idx_user_tree_visits_tree_id" ON "user_tree_visits"  ("tree_id") `);
        await queryRunner.query(`CREATE INDEX "idx_user_tree_visits_user_last_visited" ON "user_tree_visits"  ("user_id", "last_visited_at") `);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "google_sub" character varying(255) NOT NULL, "email" character varying(320) NOT NULL, "name" character varying(200) NOT NULL, "is_admin" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_users_google_sub" ON "users"  ("google_sub") `);
        await queryRunner.query(`CREATE TYPE "public"."tree_report_type" AS ENUM('bad_reception', 'wrong_location', 'removed', 'wrong_species', 'other')`);
        await queryRunner.query(`CREATE TYPE "public"."tree_report_status" AS ENUM('open', 'resolved', 'dismissed')`);
        await queryRunner.query(`CREATE TABLE "tree_reports" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "tree_id" uuid NOT NULL, "user_id" uuid NOT NULL, "type" "public"."tree_report_type" NOT NULL, "comment" text, "status" "public"."tree_report_status" NOT NULL DEFAULT 'open', "resolved_by" uuid, "resolved_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "chk_tree_reports_comment_length" CHECK ("comment" IS NULL OR char_length("comment") <= 1000), CONSTRAINT "PK_bb952eba247af14c148f3c905b2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_tree_reports_user_id" ON "tree_reports"  ("user_id") `);
        await queryRunner.query(`CREATE INDEX "idx_tree_reports_resolved_by" ON "tree_reports"  ("resolved_by") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_tree_reports_open_bad_reception" ON "tree_reports"  ("tree_id", "user_id") WHERE "type" = 'bad_reception' AND "status" = 'open'`);
        await queryRunner.query(`CREATE INDEX "idx_tree_reports_status_created" ON "tree_reports"  ("status", "created_at") `);
        await queryRunner.query(`CREATE INDEX "idx_tree_reports_tree_type_status" ON "tree_reports"  ("tree_id", "type", "status") `);
        await queryRunner.query(`CREATE TYPE "public"."device_check_override" AS ENUM('none', 'force_on', 'force_off')`);
        await queryRunner.query(`CREATE TABLE "trees" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "species_id" uuid NOT NULL, "location" geography(Point,4326) NOT NULL, "device_check_override" "public"."device_check_override" NOT NULL DEFAULT 'none', "allow_device_check" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_916905d3ddf29a431776817cd8d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_trees_species_id" ON "trees"  ("species_id") `);
        await queryRunner.query(`CREATE INDEX "idx_trees_location" ON "trees" USING gist ("location") `);
        await queryRunner.query(`CREATE TABLE "species" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "latin_name" character varying(200) NOT NULL, "name_en" character varying(200) NOT NULL, "name_es" character varying(200) NOT NULL, "icon_url" character varying(2048), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_ae6a87f2423ba6c25dc43c32770" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_species_latin_name" ON "species"  ("latin_name") `);
        await queryRunner.query(`CREATE TABLE "achievements" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "species_id" uuid NOT NULL, "required_count" integer NOT NULL, "name_en" character varying(200) NOT NULL, "name_es" character varying(200) NOT NULL, "description_en" text NOT NULL, "description_es" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "uq_achievements_species_required_count" UNIQUE ("species_id", "required_count"), CONSTRAINT "chk_achievements_required_count" CHECK ("required_count" >= 1), CONSTRAINT "PK_1bc19c37c6249f70186f318d71d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "processed_visit_events" ADD CONSTRAINT "FK_469bde3bf26aaa4485c08c17884" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "processed_visit_events" ADD CONSTRAINT "FK_473d58975ca0f273717f3cda56d" FOREIGN KEY ("tree_id") REFERENCES "trees"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_achievements" ADD CONSTRAINT "FK_c755e3741cd46fc5ae3ef06592c" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_achievements" ADD CONSTRAINT "FK_36b4a912357ad1342b735d4d4c8" FOREIGN KEY ("achievement_id") REFERENCES "achievements"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_tree_visits" ADD CONSTRAINT "FK_007ba65b25bbb0f2f928abb43ef" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_tree_visits" ADD CONSTRAINT "FK_6be55fd9ad02403c704dbce8b50" FOREIGN KEY ("tree_id") REFERENCES "trees"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "tree_reports" ADD CONSTRAINT "FK_00563e79bb29839244070b53fdf" FOREIGN KEY ("tree_id") REFERENCES "trees"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "tree_reports" ADD CONSTRAINT "FK_f00e04992e97dac27b53eb35b65" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "tree_reports" ADD CONSTRAINT "FK_ea495ca36fd4daf963a158d6731" FOREIGN KEY ("resolved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "trees" ADD CONSTRAINT "FK_41436f38e263db78b2bc439d079" FOREIGN KEY ("species_id") REFERENCES "species"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "achievements" ADD CONSTRAINT "FK_830ccc406781bae40ae44206d00" FOREIGN KEY ("species_id") REFERENCES "species"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "achievements" DROP CONSTRAINT "FK_830ccc406781bae40ae44206d00"`);
        await queryRunner.query(`ALTER TABLE "trees" DROP CONSTRAINT "FK_41436f38e263db78b2bc439d079"`);
        await queryRunner.query(`ALTER TABLE "tree_reports" DROP CONSTRAINT "FK_ea495ca36fd4daf963a158d6731"`);
        await queryRunner.query(`ALTER TABLE "tree_reports" DROP CONSTRAINT "FK_f00e04992e97dac27b53eb35b65"`);
        await queryRunner.query(`ALTER TABLE "tree_reports" DROP CONSTRAINT "FK_00563e79bb29839244070b53fdf"`);
        await queryRunner.query(`ALTER TABLE "user_tree_visits" DROP CONSTRAINT "FK_6be55fd9ad02403c704dbce8b50"`);
        await queryRunner.query(`ALTER TABLE "user_tree_visits" DROP CONSTRAINT "FK_007ba65b25bbb0f2f928abb43ef"`);
        await queryRunner.query(`ALTER TABLE "user_achievements" DROP CONSTRAINT "FK_36b4a912357ad1342b735d4d4c8"`);
        await queryRunner.query(`ALTER TABLE "user_achievements" DROP CONSTRAINT "FK_c755e3741cd46fc5ae3ef06592c"`);
        await queryRunner.query(`ALTER TABLE "processed_visit_events" DROP CONSTRAINT "FK_473d58975ca0f273717f3cda56d"`);
        await queryRunner.query(`ALTER TABLE "processed_visit_events" DROP CONSTRAINT "FK_469bde3bf26aaa4485c08c17884"`);
        await queryRunner.query(`DROP TABLE "achievements"`);
        await queryRunner.query(`DROP INDEX "public"."uq_species_latin_name"`);
        await queryRunner.query(`DROP TABLE "species"`);
        await queryRunner.query(`DROP INDEX "public"."idx_trees_location"`);
        await queryRunner.query(`DROP INDEX "public"."idx_trees_species_id"`);
        await queryRunner.query(`DROP TABLE "trees"`);
        await queryRunner.query(`DROP TYPE "public"."device_check_override"`);
        await queryRunner.query(`DROP INDEX "public"."idx_tree_reports_tree_type_status"`);
        await queryRunner.query(`DROP INDEX "public"."idx_tree_reports_status_created"`);
        await queryRunner.query(`DROP INDEX "public"."uq_tree_reports_open_bad_reception"`);
        await queryRunner.query(`DROP INDEX "public"."idx_tree_reports_resolved_by"`);
        await queryRunner.query(`DROP INDEX "public"."idx_tree_reports_user_id"`);
        await queryRunner.query(`DROP TABLE "tree_reports"`);
        await queryRunner.query(`DROP TYPE "public"."tree_report_status"`);
        await queryRunner.query(`DROP TYPE "public"."tree_report_type"`);
        await queryRunner.query(`DROP INDEX "public"."uq_users_google_sub"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP INDEX "public"."idx_user_tree_visits_user_last_visited"`);
        await queryRunner.query(`DROP INDEX "public"."idx_user_tree_visits_tree_id"`);
        await queryRunner.query(`DROP TABLE "user_tree_visits"`);
        await queryRunner.query(`DROP INDEX "public"."idx_user_achievements_achievement_id"`);
        await queryRunner.query(`DROP TABLE "user_achievements"`);
        await queryRunner.query(`DROP INDEX "public"."idx_processed_visit_events_tree_id"`);
        await queryRunner.query(`DROP TABLE "processed_visit_events"`);
    }

}
