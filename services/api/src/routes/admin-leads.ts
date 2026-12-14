import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { Router } from "express";

import { authenticate, authorize } from "../middleware/index.js";
import { PERMISSIONS } from "../permissions/index.js";

type LeadStatus = "new" | "contacted" | "qualified" | "converted" | "lost";

type LeadOrigin =
  | "Work With Me"
  | "Ownership Audit"
  | "Ownership Toolkit"
  | "Learning Circle"
  | "Referral"
  | "Talk To Us";

const router = Router();

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

const LEAD_STATUSES = new Set<LeadStatus>([
  "new",
  "contacted",
  "qualified",
  "converted",
  "lost",
]);

const LEAD_ORIGINS = new Set<LeadOrigin>([
  "Work With Me",
  "Ownership Audit",
  "Ownership Toolkit",
  "Learning Circle",
  "Referral",
  "Talk To Us",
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

function isLeadOrigin(value: unknown): value is LeadOrigin {
  return typeof value === "string" && LEAD_ORIGINS.has(value as LeadOrigin);
}

function getRouteId(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
}

function parsePositiveInteger(
  value: unknown,
  fallback: number,
  maximum?: number,
): number {
  if (typeof value !== "string") {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return fallback;
  }

  if (maximum !== undefined) {
    return Math.min(parsed, maximum);
  }

  return parsed;
}

function mapLead(lead: {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  source: string;
  origin: string;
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
    source: lead.source,
    origin: lead.origin,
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

      const page = parsePositiveInteger(request.query.page, DEFAULT_PAGE);

      const pageSize = parsePositiveInteger(
        request.query.pageSize,
        DEFAULT_PAGE_SIZE,
        MAX_PAGE_SIZE,
      );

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
          ? request.query.search.trim()
          : null;

      const filters = [];

      if (status && status !== "all") {
        if (!isLeadStatus(status)) {
          response.status(400).json({
            error: "Invalid lead status.",
          });
          return;
        }

        filters.push(eq(leads.status, status));
      }

      if (source && source !== "all") {
        if (!isLeadOrigin(source)) {
          response.status(400).json({
            error: "Invalid lead source.",
          });
          return;
        }

        filters.push(eq(leads.origin, source));
      }

      if (search) {
        const searchPattern = `%${search}%`;

        filters.push(
          or(
            ilike(leads.name, searchPattern),
            ilike(leads.email, searchPattern),
            ilike(leads.phone, searchPattern),
            ilike(leads.source, searchPattern),
            ilike(leads.origin, searchPattern),
            ilike(leads.topic, searchPattern),
          ),
        );
      }

      const whereClause = filters.length > 0 ? and(...filters) : undefined;

      const offset = (page - 1) * pageSize;

      const [rows, totalRows] = await Promise.all([
        db
          .select({
            id: leads.id,
            name: leads.name,
            email: leads.email,
            phone: leads.phone,
            source: leads.source,
            origin: leads.origin,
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
          .where(whereClause)
          .orderBy(desc(leads.createdAt))
          .limit(pageSize)
          .offset(offset),

        db
          .select({
            count: sql<number>`count(*)`,
          })
          .from(leads)
          .where(whereClause),
      ]);

      const total = Number(totalRows[0]?.count ?? 0);
      const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize);

      response.status(200).json({
        data: {
          leads: rows.map(mapLead),
          pagination: {
            page,
            pageSize,
            total,
            totalPages,
            hasNextPage: page < totalPages,
            hasPreviousPage: page > 1 && totalPages > 0,
          },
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
          origin: leads.origin,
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
