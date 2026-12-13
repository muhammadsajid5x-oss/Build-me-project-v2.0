import { Router } from "express";
import { count, eq, gte } from "drizzle-orm";

import { getAdminUserSummary } from "../auth/admin-user.service.js";
import { authenticate, authorize } from "../middleware/index.js";
import { PERMISSIONS } from "../permissions/index.js";

const router = Router();

const PAGE_VIEW_EVENT = "page.viewed";

async function getDatabase() {
  const [
    { db },
    { analyticsEvents },
    { leads },
    { bookings },
    { feedback },
    { talkToUsRequests },
    { ownershipAudits },
    { ownershipToolkitAccesses },
  ] = await Promise.all([
    import("../../../../database/dist/drizzle/client.js"),
    import("../../../../database/dist/schema/analytics-events.js"),
    import("../../../../database/dist/schema/leads.js"),
    import("../../../../database/dist/schema/bookings.js"),
    import("../../../../database/dist/schema/feedback.js"),
    import("../../../../database/dist/schema/talk-to-us.js"),
    import("../../../../database/dist/schema/ownership-audits.js"),
    import("../../../../database/dist/schema/ownership-toolkit-accesses.js"),
  ]);

  return {
    db,
    analyticsEvents,
    leads,
    bookings,
    feedback,
    talkToUsRequests,
    ownershipAudits,
    ownershipToolkitAccesses,
  };
}

router.get(
  "/",
  authenticate,
  authorize(PERMISSIONS.ADMIN),
  async (_request, response, next) => {
    try {
      const {
        db,
        analyticsEvents,
        leads,
        bookings,
        feedback,
        talkToUsRequests,
        ownershipAudits,
        ownershipToolkitAccesses,
      } = await getDatabase();

      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const [
        pageViewCount,
        leadCount,
        bookingCount,
        feedbackCount,
        talkToUsCount,
        ownershipAuditCount,
        ownershipToolkitCount,
        ownershipLearningCircleCount,
        analyticsEventCount,
        userSummary,
      ] = await Promise.all([
        db
          .select({ total: count() })
          .from(analyticsEvents)
          .where(eq(analyticsEvents.name, PAGE_VIEW_EVENT)),

        db.select({ total: count() }).from(leads),

        db.select({ total: count() }).from(bookings),

        db.select({ total: count() }).from(feedback),

        db.select({ total: count() }).from(talkToUsRequests),

        db.select({ total: count() }).from(ownershipAudits),

        db.select({ total: count() }).from(ownershipToolkitAccesses),

        db
          .select({ total: count() })
          .from(leads)
          .where(eq(leads.source, "ownership-learning-circle")),

        db
          .select({ total: count() })
          .from(analyticsEvents)
          .where(gte(analyticsEvents.timestamp, thirtyDaysAgo)),

        getAdminUserSummary(),
      ]);

      response.status(200).json({
        data: {
          pageViews: {
            total: Number(pageViewCount[0]?.total ?? 0),
          },

          counts: {
            leads: Number(leadCount[0]?.total ?? 0),
            bookings: Number(bookingCount[0]?.total ?? 0),
            feedback: Number(feedbackCount[0]?.total ?? 0),
            talkToUs: Number(talkToUsCount[0]?.total ?? 0),

            quickWins:
              Number(ownershipAuditCount[0]?.total ?? 0) +
              Number(ownershipToolkitCount[0]?.total ?? 0) +
              Number(ownershipLearningCircleCount[0]?.total ?? 0),

            analyticsEvents: Number(analyticsEventCount[0]?.total ?? 0),

            users: userSummary.total,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
