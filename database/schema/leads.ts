import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const leadStatusEnum = pgEnum("lead_status", [
  "new",
  "contacted",
  "qualified",
  "converted",
  "lost",
]);

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    name: text("name").notNull(),

    email: text("email").notNull(),

    phone: text("phone"),

    source: text("source").notNull(),

    origin: text("origin").notNull(),

    status: leadStatusEnum("status").default("new").notNull(),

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

    projectDescription: text("project_description"),

    expectedOutcome: text("expected_outcome"),

    timeline: text("timeline"),

    budget: text("budget"),

    mentoringArea: text("mentoring_area"),

    helpWith: text("help_with"),

    experienceContext: text("experience_context"),

    preferredFormat: text("preferred_format"),

    availability: text("availability"),

    topic: text("topic"),
  },
  (table) => ({
    createdAtIdx: index("leads_created_at_idx").on(table.createdAt),
    statusIdx: index("leads_status_idx").on(table.status),
    sourceIdx: index("leads_source_idx").on(table.source),
    originIdx: index("leads_origin_idx").on(table.origin),
    emailIdx: index("leads_email_idx").on(table.email),
  }),
);
