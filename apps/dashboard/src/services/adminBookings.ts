import { apiClient } from "./apiClient";

export type BookingStatus = "pending_payment" | "paid" | "cancelled";

export type AdminBooking = {
  id: string;
  leadId: string;
  planId: string;
  service: string;
  planName: string;
  price: number;
  currency: string;
  billingPeriod: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
  leadName: string;
  leadEmail: string;
  leadPhone: string | null;
  isWorkWithMe: boolean;
};

type AdminBookingsResponse = {
  data: {
    bookings: AdminBooking[];
  };
};

type UpdateBookingStatusResponse = {
  data: {
    booking: AdminBooking;
  };
};

export type FetchAdminBookingsParams = {
  status?: BookingStatus | "all";
  service?: string;
  search?: string;
};

export async function fetchAdminBookings(
  params: FetchAdminBookingsParams = {},
): Promise<AdminBooking[]> {
  const searchParams = new URLSearchParams();

  if (params.status && params.status !== "all") {
    searchParams.set("status", params.status);
  }

  if (params.service && params.service !== "all") {
    searchParams.set("service", params.service);
  }

  const search = params.search?.trim();

  if (search) {
    searchParams.set("search", search);
  }

  const queryString = searchParams.toString();

  const endpoint = queryString
    ? `/api/v1/admin/bookings?${queryString}`
    : "/api/v1/admin/bookings";

  const response = await apiClient.get<AdminBookingsResponse>(endpoint);

  return response.data.bookings;
}

export async function updateAdminBookingStatus(
  id: string,
  status: BookingStatus,
): Promise<AdminBooking> {
  const response = await apiClient.patch<UpdateBookingStatusResponse>(
    `/api/v1/admin/bookings/${encodeURIComponent(id)}/status`,
    { status },
  );

  return response.data.booking;
}

export function formatBookingDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatBookingService(service: string): string {
  switch (service) {
    case "deliver-my-project":
      return "Deliver My Project";

    case "mentor-me":
      return "Mentor Me";

    case "coffee-with-me":
      return "Coffee With Me";

    default:
      return service;
  }
}

export function formatBillingPeriod(period: string): string {
  switch (period) {
    case "one_time":
      return "One time";

    case "monthly":
      return "Monthly";

    default:
      return period;
  }
}

export function formatBookingStatus(status: BookingStatus): string {
  switch (status) {
    case "pending_payment":
      return "Pending Payment";

    case "paid":
      return "Paid";

    case "cancelled":
      return "Cancelled";

    default:
      return status;
  }
}

export function formatBookingPrice(price: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return `${currency} ${price}`;
  }
}
