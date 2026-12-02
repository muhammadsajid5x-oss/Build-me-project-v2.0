CREATE TYPE "public"."talk_to_us_channel" AS ENUM('message', 'call', 'whatsapp');--> statement-breakpoint
CREATE TYPE "public"."talk_to_us_status" AS ENUM('pending', 'completed', 'failed');--> statement-breakpoint
CREATE TABLE "talk_to_us_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_id" text NOT NULL,
	"channel" "talk_to_us_channel" NOT NULL,
	"status" "talk_to_us_status" DEFAULT 'pending' NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"audience" text NOT NULL,
	"service_context" text NOT NULL,
	"subject" text,
	"message" text,
	"call_reason" text,
	"call_notes" text,
	"whatsapp_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "talk_to_us_requests_reference_id_unique" UNIQUE("reference_id")
);
--> statement-breakpoint
CREATE INDEX "talk_to_us_requests_created_at_idx" ON "talk_to_us_requests" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "talk_to_us_requests_channel_idx" ON "talk_to_us_requests" USING btree ("channel");--> statement-breakpoint
CREATE INDEX "talk_to_us_requests_status_idx" ON "talk_to_us_requests" USING btree ("status");