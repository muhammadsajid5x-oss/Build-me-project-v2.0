import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const talkToUsChannelEnum = pgEnum("talk_to_us_channel", [
  "message",
  "call",
  "whatsapp",
]);

export const talkToUsStatusEnum = pgEnum("talk_to_us_status", [
  "pending",
  "completed",
  "failed",
]);

export const talkToUsRequests = pgTable(
  "talk_to_us_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    referenceId: text("reference_id").notNull().unique(),

    channel: talkToUsChannelEnum("channel").notNull(),

    status: talkToUsStatusEnum("status").default("pending").notNull(),

    name: text("name").notNull(),

    email: text("email").notNull(),

    audience: text("audience").notNull(),

    serviceContext: text("service_context").notNull(),

    subject: text("subject"),

    message: text("message"),

    callReason: text("call_reason"),

    callNotes: text("call_notes"),

    whatsappMessage: text("whatsapp_message"),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("talk_to_us_requests_created_at_idx").on(table.createdAt),
    index("talk_to_us_requests_channel_idx").on(table.channel),
    index("talk_to_us_requests_status_idx").on(table.status),
  ],
);
