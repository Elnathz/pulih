-- D-015: history is retained, but only one version is active for each purpose.
CREATE UNIQUE INDEX "consents_one_active_per_purpose"
ON "pulih_private"."consents" ("user_id", "purpose")
WHERE "revoked_at" IS NULL;
