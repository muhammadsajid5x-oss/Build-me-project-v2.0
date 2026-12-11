import { Router } from "express";
import { and, desc, eq, ilike, or } from "drizzle-orm";

import { authenticate, authorize } from "../middleware/index.js";
import { PERMISSIONS } from "../permissions/index.js";

type BookingStatus = "pending_payment" | "paid" | "cancelled";

const router = Router();

const BOOKING_STATUSES = new Set<BookingStatus>([
  "pending_payment",
  "paid",
  "cancelled",
]);

const WORK_WITH_ME_SERVICES = new Set([
  "deliver-my-project",
  "mentor-me",
  "coffee-with-me",
]);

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

function isBookingStatus(value: unknown): value is BookingStatus {
  return (
    typeof value === "string" && BOOKING_STATUSES.has(value as BookingStatus)
  );
}

function getRouteId(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
}

function mapBooking(booking: {
  id: string;
  leadId: string;
  planId: string;
  service: string;
  planName: string;
  price: number;
  currency: string;
  billingPeriod: string;
  status: BookingStatus;
  createdAt: Date | string;
  updatedAt: Date | string;
  leadName: string | null;
  leadEmail: string | null;
  leadPhone: string | null;
}) {
  return {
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
    isWorkWithMe: WORK_WITH_ME_SERVICES.has(booking.service),
  };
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
          bookings: rows.map(mapBooking),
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
      const { db, bookings, leads } = await getDatabase();

      const id = getRouteId(request.params.id);

      if (!id) {
        response.status(400).json({
          error: "Booking ID is required.",
        });
        return;
      }

      const requestedStatus =
        typeof request.body?.status === "string"
          ? request.body.status.trim()
          : "";

      if (!isBookingStatus(requestedStatus)) {
        response.status(400).json({
          error: "Invalid booking status.",
        });
        return;
      }

      const rows = await db
        .update(bookings)
        .set({
          status: requestedStatus,
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, id))
        .returning({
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
        });

      const updatedBooking = rows[0];

      if (!updatedBooking) {
        response.status(404).json({
          error: "Booking not found.",
        });
        return;
      }

      const leadRows = await db
        .select({
          name: leads.name,
          email: leads.email,
          phone: leads.phone,
        })
        .from(leads)
        .where(eq(leads.id, updatedBooking.leadId))
        .limit(1);

      const lead = leadRows[0];

      response.status(200).json({
        data: {
          booking: mapBooking({
            ...updatedBooking,
            leadName: lead?.name ?? null,
            leadEmail: lead?.email ?? null,
            leadPhone: lead?.phone ?? null,
          }),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
