ALTER TABLE "leads" ALTER COLUMN "source" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "origin" text;--> statement-breakpoint

UPDATE "leads"
SET "origin" = CASE
  WHEN lower(trim("source")) LIKE '%audit%' THEN 'Ownership Audit'
  WHEN lower(trim("source")) LIKE '%learning%' THEN 'Learning Circle'
  WHEN lower(trim("source")) LIKE '%toolkit%' THEN 'Ownership Toolkit'
  WHEN lower(trim("source")) LIKE '%referral%' THEN 'Referral'
  WHEN lower(trim("source")) LIKE '%talk%' THEN 'Talk To Us'
  ELSE 'Talk To Us'
END
WHERE "origin" IS NULL;--> statement-breakpoint

ALTER TABLE "leads" ALTER COLUMN "origin" SET NOT NULL;--> statement-breakpoint
CREATE INDEX "leads_created_at_idx" ON "leads" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "leads_status_idx" ON "leads" USING btree ("status");--> statement-breakpoint
CREATE INDEX "leads_source_idx" ON "leads" USING btree ("source");--> statement-breakpoint
CREATE INDEX "leads_origin_idx" ON "leads" USING btree ("origin");--> statement-breakpoint
CREATE INDEX "leads_email_idx" ON "leads" USING btree ("email");