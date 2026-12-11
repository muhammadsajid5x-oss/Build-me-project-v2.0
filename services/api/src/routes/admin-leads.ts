import { Router } from "express";
import { and, desc, eq } from "drizzle-orm";

import { authenticate, authorize } from "../middleware/index.js";
import { PERMISSIONS } from "../permissions/index.js";

type LeadStatus = "new" | "contacted" | "qualified" | "converted" | "lost";

const router = Router();

const RECENT_LIMIT = 100;

const LEAD_STATUSES = new Set<LeadStatus>([
  "new",
  "contacted",
  "qualified",
  "converted",
  "lost",
]);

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

function isLeadStatus(value: unknown): value is LeadStatus {
  return typeof value === "string" && LEAD_STATUSES.has(value as LeadStatus);
}

function getRouteId(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
}

function mapLead(lead: {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  source: string | null;
  status: LeadStatus;
  createdAt: Date | string;
  updatedAt: Date | string;
  projectDescription: string | null;
  expectedOutcome: string | null;
  timeline: string | null;
  budget: string | null;
  mentoringArea: string | null;
  helpWith: string | null;
  experienceContext: string | null;
  preferredFormat: string | null;
  availability: string | null;
  topic: string | null;
}) {
  return {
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
  };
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
          leads: filteredRows.map(mapLead),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

router.patch(
  "/:id/status",
  authenticate,
  authorize(PERMISSIONS.ADMIN),
  async (request, response, next) => {
    try {
      const { db, leads } = await getDatabase();

      const id = getRouteId(request.params.id);

      if (!id) {
        response.status(400).json({
          error: "Lead ID is required.",
        });
        return;
      }

      const requestedStatus =
        typeof request.body?.status === "string"
          ? request.body.status.trim()
          : "";

      if (!isLeadStatus(requestedStatus)) {
        response.status(400).json({
          error: "Invalid lead status.",
        });
        return;
      }

      const rows = await db
        .update(leads)
        .set({
          status: requestedStatus,
          updatedAt: new Date(),
        })
        .where(eq(leads.id, id))
        .returning({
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
        });

      const updatedLead = rows[0];

      if (!updatedLead) {
        response.status(404).json({
          error: "Lead not found.",
        });
        return;
      }

      response.status(200).json({
        data: {
          lead: mapLead(updatedLead),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
