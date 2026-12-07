import { Router } from "express";
import { and, desc, eq, ilike, or } from "drizzle-orm";

import { authenticate, authorize } from "../middleware/index.js";
import { PERMISSIONS } from "../permissions/index.js";

type BookingStatus = "pending_payment" | "paid" | "cancelled";

const router = Router();

const BOOKING_STATUSES: BookingStatus[] = [
  "pending_payment",
  "paid",
  "cancelled",
];

const WORK_WITH_ME_SERVICES = [
  "deliver-my-project",
  "mentor-me",
  "coffee-with-me",
];

async function getDatabase() {
  const [{ db }, { bookings }, { leads }] = await Promise.all([
    import("../../../../database/dist/drizzle/client.js"),
    import("../../../../database/dist/schema/bookings.js"),
    import("../../../../database/dist/schema/leads.js"),
  ]);

  return {
    db,
    bookings,
    leads,
  };
}

function toIsoDate(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString();
  }

  return new Date(value).toISOString();
}

function isBookingStatus(value: string): value is BookingStatus {
  return BOOKING_STATUSES.includes(value as BookingStatus);
}

router.get(
  "/",
  authenticate,
  authorize(PERMISSIONS.ADMIN),
  async (request, response, next) => {
    try {
      const { db, bookings, leads } = await getDatabase();

      const status =
        typeof request.query.status === "string"
          ? request.query.status.trim()
          : "all";

      const service =
        typeof request.query.service === "string"
          ? request.query.service.trim()
          : "all";

      const search =
        typeof request.query.search === "string"
          ? request.query.search.trim()
          : "";

      if (status !== "all" && !isBookingStatus(status)) {
        response.status(400).json({
          error: "Invalid booking status.",
        });
        return;
      }

      const filters = [];

      if (status !== "all") {
        filters.push(eq(bookings.status, status));
      }

      if (service !== "all") {
        filters.push(eq(bookings.service, service));
      }

      if (search) {
        filters.push(
          or(
            ilike(leads.name, `%${search}%`),
            ilike(leads.email, `%${search}%`),
            ilike(bookings.service, `%${search}%`),
            ilike(bookings.planName, `%${search}%`),
          ),
        );
      }

      const rows = await db
        .select({
          id: bookings.id,
          leadId: bookings.leadId,
          planId: bookings.planId,
          service: bookings.service,
          planName: bookings.planName,
          price: bookings.price,
          currency: bookings.currency,
          billingPeriod: bookings.billingPeriod,
          status: bookings.status,
          createdAt: bookings.createdAt,
          updatedAt: bookings.updatedAt,
          leadName: leads.name,
          leadEmail: leads.email,
          leadPhone: leads.phone,
        })
        .from(bookings)
        .leftJoin(leads, eq(bookings.leadId, leads.id))
        .where(filters.length > 0 ? and(...filters) : undefined)
        .orderBy(desc(bookings.createdAt));

      response.status(200).json({
        data: {
          bookings: rows.map((booking) => ({
            id: booking.id,
            leadId: booking.leadId,
            planId: booking.planId,
            service: booking.service,
            planName: booking.planName,
            price: booking.price,
            currency: booking.currency,
            billingPeriod: booking.billingPeriod,
            status: booking.status,
            createdAt: toIsoDate(booking.createdAt),
            updatedAt: toIsoDate(booking.updatedAt),
            leadName: booking.leadName ?? "Unknown",
            leadEmail: booking.leadEmail ?? "Unknown",
            leadPhone: booking.leadPhone,
            isWorkWithMe: WORK_WITH_ME_SERVICES.includes(booking.service),
          })),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
