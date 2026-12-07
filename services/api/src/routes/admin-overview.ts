import { Router } from "express";
import { desc, eq, count, sql } from "drizzle-orm";

import { authenticate, authorize } from "../middleware/index.js";
import { PERMISSIONS } from "../permissions/index.js";

const router = Router();

const PAGE_VIEW_EVENT = "page.viewed";
const RECENT_LIMIT = 10;

async function getDatabase() {
  const [{ db }, { analyticsEvents }, { leads }, { bookings }, { feedback }] =
    await Promise.all([
      import("../../../../database/dist/drizzle/client.js"),
      import("../../../../database/dist/schema/analytics-events.js"),
      import("../../../../database/dist/schema/leads.js"),
      import("../../../../database/dist/schema/bookings.js"),
      import("../../../../database/dist/schema/feedback.js"),
    ]);

  return {
    db,
    analyticsEvents,
    leads,
    bookings,
    feedback,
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
  async (_request, response, next) => {
    try {
      const { db, analyticsEvents, leads, bookings, feedback } =
        await getDatabase();

      const [
        pageViewSummary,
        recentPageViews,
        recentLeads,
        recentBookings,
        recentFeedback,
      ] = await Promise.all([
        db
          .select({
            total: count(),
          })
          .from(analyticsEvents)
          .where(eq(analyticsEvents.name, PAGE_VIEW_EVENT)),

        db
          .select({
            id: analyticsEvents.id,
            path: sql<string>`COALESCE(
              ${analyticsEvents.properties}->'data'->>'path',
              '/'
            )`,
            createdAt: analyticsEvents.timestamp,
          })
          .from(analyticsEvents)
          .where(eq(analyticsEvents.name, PAGE_VIEW_EVENT))
          .orderBy(desc(analyticsEvents.timestamp))
          .limit(RECENT_LIMIT),

        db
          .select({
            id: leads.id,
            name: leads.name,
            email: leads.email,
            source: leads.source,
            status: leads.status,
            createdAt: leads.createdAt,
          })
          .from(leads)
          .orderBy(desc(leads.createdAt))
          .limit(RECENT_LIMIT),

        db
          .select({
            id: bookings.id,
            leadId: bookings.leadId,
            service: bookings.service,
            planName: bookings.planName,
            price: bookings.price,
            currency: bookings.currency,
            billingPeriod: bookings.billingPeriod,
            status: bookings.status,
            createdAt: bookings.createdAt,
            leadName: leads.name,
            leadEmail: leads.email,
          })
          .from(bookings)
          .leftJoin(leads, eq(bookings.leadId, leads.id))
          .orderBy(desc(bookings.createdAt))
          .limit(RECENT_LIMIT),

        db
          .select({
            id: feedback.id,
            referenceId: feedback.referenceId,
            type: feedback.type,
            status: feedback.status,
            name: feedback.name,
            rating: feedback.rating,
            title: feedback.title,
            content: feedback.content,
            createdAt: feedback.createdAt,
          })
          .from(feedback)
          .orderBy(desc(feedback.createdAt))
          .limit(RECENT_LIMIT),
      ]);

      const totalPageViews = Number(pageViewSummary[0]?.total ?? 0);

      response.status(200).json({
        data: {
          pageViews: {
            total: totalPageViews,
          },

          recentPageViews: recentPageViews.map((item) => ({
            id: item.id,
            path: item.path || "/",
            createdAt: toIsoDate(item.createdAt),
          })),

          recentLeads: recentLeads.map((lead) => ({
            id: lead.id,
            name: lead.name,
            email: lead.email,
            source: lead.source ?? "Unknown",
            status: lead.status,
            createdAt: toIsoDate(lead.createdAt),
          })),

          recentBookings: recentBookings.map((booking) => ({
            id: booking.id,
            leadId: booking.leadId,
            leadName: booking.leadName ?? "Unknown",
            leadEmail: booking.leadEmail ?? "Unknown",
            service: booking.service,
            planName: booking.planName,
            price: booking.price,
            currency: booking.currency,
            billingPeriod: booking.billingPeriod,
            status: booking.status,
            createdAt: toIsoDate(booking.createdAt),
          })),

          recentFeedback: recentFeedback.map((item) => ({
            id: item.id,
            referenceId: item.referenceId,
            type: item.type,
            status: item.status,
            name: item.name,
            rating: item.rating,
            title: item.title,
            content: item.content,
            createdAt: toIsoDate(item.createdAt),
          })),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
