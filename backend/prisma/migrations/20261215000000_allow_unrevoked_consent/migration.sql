-- New consent records have not been revoked yet.
ALTER TABLE "Consent" ALTER COLUMN "revoked_at" DROP NOT NULL;
