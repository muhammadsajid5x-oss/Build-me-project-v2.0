import { isUnauthorizedError } from "@build-me/utils";

import { apiClient } from "./apiClient";

export type AdminOverviewPageView = {
  id: string;
  path: string;
  createdAt: string;
};

export type AdminOverviewLead = {
  id: string;
  name: string;
  email: string;
  source: string;
  status: string;
  createdAt: string;
};

export type AdminOverviewBooking = {
  id: string;
  leadId: string;
  leadName: string;
  leadEmail: string;
  service: string;
  planName: string;
  price: number;
  currency: string;
  billingPeriod: string;
  status: "pending_payment" | "paid" | "cancelled";
  createdAt: string;
};

export type AdminOverviewFeedback = {
  id: string;
  referenceId: string;
  type: string;
  status: "pending" | "approved" | "rejected";
  name: string;
  rating: number | null;
  title: string | null;
  content: string;
  createdAt: string;
};

export type AdminOverview = {
  pageViews: {
    total: number;
  };
  recentPageViews: AdminOverviewPageView[];
  recentLeads: AdminOverviewLead[];
  recentBookings: AdminOverviewBooking[];
  recentFeedback: AdminOverviewFeedback[];
};

type AdminOverviewResponse = {
  data: AdminOverview;
};

const loadErrorMessage =
  "Admin overview could not be loaded. Please try again.";

const unauthorizedMessage =
  "You are not authorised to view the admin overview.";

export async function fetchAdminOverview(): Promise<{
  data: AdminOverview | null;
  error: string | null;
}> {
  try {
    const response = await apiClient.get<AdminOverviewResponse>(
      "api/v1/admin/overview",
    );

    return {
      data: response.data,
      error: null,
    };
  } catch (error) {
    return {
      data: null,
      error: isUnauthorizedError(error)
        ? unauthorizedMessage
        : loadErrorMessage,
    };
  }
}

export function formatOverviewDate(value: string): string {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatOverviewService(service: string): string {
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

export function formatOverviewStatus(status: string): string {
  return status
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}
