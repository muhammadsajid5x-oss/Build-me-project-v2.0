CREATE TYPE "public"."notification_type" AS ENUM(
  'info',
  'success',
  'warning',
  'error'
);--> statement-breakpoint

CREATE TABLE "notifications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "title" text NOT NULL,
  "message" text,
  "type" "notification_type" DEFAULT 'info' NOT NULL,
  "href" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint

CREATE INDEX "notifications_created_at_idx"
ON "notifications" USING btree ("created_at");
