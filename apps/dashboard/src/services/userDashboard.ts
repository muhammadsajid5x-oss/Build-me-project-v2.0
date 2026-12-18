import { apiClient } from "./apiClient";
import type { AdminOverview } from "./adminOverview";

export type UserDashboardProject = {
  id: string;
  name: string;
  description: string | null;
  status: "draft" | "active" | "completed" | "archived";
  createdAt: string;
  updatedAt: string;
};

export type UserDashboard = {
  overview: AdminOverview;
  profile: {
    displayName: string;
    bio: string | null;
  } | null;
  projects: UserDashboardProject[];
};

type UserDashboardResponse = {
  data: UserDashboard;
};

export async function fetchUserDashboard(): Promise<UserDashboard> {
  const response =
    await apiClient.get<UserDashboardResponse>("api/v1/dashboard");

  return response.data;
}
