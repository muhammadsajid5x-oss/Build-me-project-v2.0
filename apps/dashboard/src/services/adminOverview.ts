import { isUnauthorizedError } from "@build-me/utils";

import { apiClient } from "./apiClient";

export type AdminOverview = {
  pageViews: {
    total: number;
  };

  counts: {
    leads: number;
    bookings: number;
    feedback: number;
    talkToUs: number;
    quickWins: number;
    analyticsEvents: number;
    users: number;
  };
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
