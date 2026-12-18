import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRefreshTokens1797276266118 implements MigrationInterface {
  name = 'AddRefreshTokens1797276266118';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "refresh_token_family_revocations" ("family_id" character varying(64) NOT NULL, "user_id" uuid, "expires_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_6f5f19c83131d7208b9de7185e9" PRIMARY KEY ("family_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_refresh_token_family_revocations_user_id" ON "refresh_token_family_revocations"  ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "refresh_tokens" ("id" character varying(64) NOT NULL, "family_id" character varying(64) NOT NULL, "user_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "family_expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "used_at" TIMESTAMP WITH TIME ZONE, "claims" jsonb, CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_refresh_tokens_family_id" ON "refresh_tokens"  ("family_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_refresh_tokens_user_id" ON "refresh_tokens"  ("user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_refresh_tokens_family_expires_at" ON "refresh_tokens"  ("family_expires_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_token_family_revocations" ADD CONSTRAINT "FK_0b9f0bbf23a8254e0e69e6565c2" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" ADD CONSTRAINT "FK_3ddc983c5f7bcf132fd8732c3f4" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_3ddc983c5f7bcf132fd8732c3f4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_token_family_revocations" DROP CONSTRAINT "FK_0b9f0bbf23a8254e0e69e6565c2"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_refresh_tokens_family_expires_at"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_refresh_tokens_user_id"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_refresh_tokens_family_id"`,
    );
    await queryRunner.query(`DROP TABLE "refresh_tokens"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_refresh_token_family_revocations_user_id"`,
    );
    await queryRunner.query(`DROP TABLE "refresh_token_family_revocations"`);
  }
}
