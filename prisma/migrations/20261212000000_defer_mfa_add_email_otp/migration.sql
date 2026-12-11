-- Forward migration: MFA was deferred before implementation. This drops schema-only
-- MFA tables and the unused session field. Inspect/backup any target data and verify
-- migration status before applying; this file has not been executed by this task.
DROP TABLE "mfa_recovery_codes";
DROP TABLE "mfa_credentials";

ALTER TABLE "sessions" DROP COLUMN "mfa_verified_at";

ALTER TYPE "verification_purpose" ADD VALUE 'email_change';

ALTER TABLE "verification_tokens"
  ADD COLUMN "target_email" VARCHAR(320),
  ADD COLUMN "attempt_count" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "max_attempts" INTEGER NOT NULL DEFAULT 5,
  ADD COLUMN "revoked_at" TIMESTAMPTZ(6);

DROP INDEX "verification_tokens_user_purpose_expires_idx";
CREATE INDEX "verification_tokens_user_purpose_target_expires_idx"
  ON "verification_tokens"("user_id", "purpose", "target_email", "expires_at");

ALTER TABLE "verification_tokens"
  DROP CONSTRAINT "verification_tokens_hash_sha256_hex_check",
  ADD CONSTRAINT "verification_tokens_hmac_sha256_hex_check"
    CHECK ("token_hash" ~ '^[a-f0-9]{64}$'),
  ADD CONSTRAINT "verification_tokens_attempt_bounds_check"
    CHECK ("attempt_count" >= 0 AND "max_attempts" > 0 AND "attempt_count" <= "max_attempts"),
  ADD CONSTRAINT "verification_tokens_revoked_after_issue_check"
    CHECK ("revoked_at" IS NULL OR "revoked_at" >= "issued_at"),
  ADD CONSTRAINT "verification_tokens_target_email_normalized_check"
    CHECK (
      "target_email" IS NULL OR (
        "target_email" <> '' AND
        "target_email" = lower(btrim("target_email")) AND
        "target_email" !~ '[[:space:]]'
      )
    );
