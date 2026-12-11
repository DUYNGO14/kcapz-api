-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "auth_provider" ADD VALUE 'facebook';
ALTER TYPE "auth_provider" ADD VALUE 'github';
ALTER TYPE "auth_provider" ADD VALUE 'apple';

-- AlterEnum
ALTER TYPE "user_status" ADD VALUE 'deleted';

-- AlterTable
ALTER TABLE "auth_accounts" ADD COLUMN     "provider_email" VARCHAR(320);
