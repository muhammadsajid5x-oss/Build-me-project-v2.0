import { Router } from "express";
import { and, desc, eq } from "drizzle-orm";

import { authenticate, authorize } from "../middleware/index.js";
import { PERMISSIONS } from "../permissions/index.js";

const router = Router();

const RECENT_LIMIT = 100;

async function getDatabase() {
  const [{ db }, { leads }] = await Promise.all([
    import("../../../../database/dist/drizzle/client.js"),
    import("../../../../database/dist/schema/leads.js"),
  ]);

  return {
    db,
    leads,
  };
}

function toIsoDate(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString();
  }

  return new Date(value).toISOString();
}

router.get(
  "/",
  authenticate,
  authorize(PERMISSIONS.ADMIN),
  async (request, response, next) => {
    try {
      const { db, leads } = await getDatabase();

      const status =
        typeof request.query.status === "string"
          ? request.query.status.trim()
          : null;

      const source =
        typeof request.query.source === "string"
          ? request.query.source.trim()
          : null;

      const search =
        typeof request.query.search === "string"
          ? request.query.search.trim().toLowerCase()
          : null;

      const filters = [];

      if (status && status !== "all") {
        filters.push(
          eq(leads.status, status as (typeof leads.status.enumValues)[number]),
        );
      }

      if (source && source !== "all") {
        filters.push(eq(leads.source, source));
      }

      const rows = await db
        .select({
          id: leads.id,
          name: leads.name,
          email: leads.email,
          phone: leads.phone,
          source: leads.source,
          status: leads.status,
          createdAt: leads.createdAt,
          updatedAt: leads.updatedAt,
          projectDescription: leads.projectDescription,
          expectedOutcome: leads.expectedOutcome,
          timeline: leads.timeline,
          budget: leads.budget,
          mentoringArea: leads.mentoringArea,
          helpWith: leads.helpWith,
          experienceContext: leads.experienceContext,
          preferredFormat: leads.preferredFormat,
          availability: leads.availability,
          topic: leads.topic,
        })
        .from(leads)
        .where(filters.length > 0 ? and(...filters) : undefined)
        .orderBy(desc(leads.createdAt))
        .limit(RECENT_LIMIT);

      const filteredRows = search
        ? rows.filter((lead) => {
            return (
              lead.name.toLowerCase().includes(search) ||
              lead.email.toLowerCase().includes(search) ||
              (lead.source ?? "").toLowerCase().includes(search) ||
              (lead.topic ?? "").toLowerCase().includes(search)
            );
          })
        : rows;

      response.status(200).json({
        data: {
          leads: filteredRows.map((lead) => ({
            id: lead.id,
            name: lead.name,
            email: lead.email,
            phone: lead.phone,
            source: lead.source ?? "Unknown",
            status: lead.status,
            createdAt: toIsoDate(lead.createdAt),
            updatedAt: toIsoDate(lead.updatedAt),
            projectDescription: lead.projectDescription,
            expectedOutcome: lead.expectedOutcome,
            timeline: lead.timeline,
            budget: lead.budget,
            mentoringArea: lead.mentoringArea,
            helpWith: lead.helpWith,
            experienceContext: lead.experienceContext,
            preferredFormat: lead.preferredFormat,
            availability: lead.availability,
            topic: lead.topic,
          })),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
