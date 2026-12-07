import { apiClient } from "./apiClient";

export type LeadStatus =
  | "new"
  | "contacted"
  | "qualified"
  | "converted"
  | "lost";

export type LeadSource = "all" | "Ownership Audit" | "Talk To Us";

export interface AdminLead {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  source: string;
  status: LeadStatus;
  createdAt: string;
  updatedAt: string;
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
}

interface AdminLeadsResponse {
  data: {
    leads: AdminLead[];
  };
}

interface UpdateLeadStatusResponse {
  data: {
    lead: AdminLead;
  };
}

export interface FetchAdminLeadsParams {
  status?: LeadStatus | "all";
  source?: LeadSource;
  search?: string;
}

export async function fetchAdminLeads(
  params: FetchAdminLeadsParams = {},
): Promise<AdminLead[]> {
  const searchParams = new URLSearchParams();

  if (params.status && params.status !== "all") {
    searchParams.set("status", params.status);
  }

  if (params.source && params.source !== "all") {
    searchParams.set("source", params.source);
  }

  const search = params.search?.trim();

  if (search) {
    searchParams.set("search", search);
  }

  const queryString = searchParams.toString();

  const endpoint = queryString
    ? `/api/v1/admin/leads?${queryString}`
    : "/api/v1/admin/leads";

  const response = await apiClient.get<AdminLeadsResponse>(endpoint);

  return response.data.leads;
}

export async function updateAdminLeadStatus(
  id: string,
  status: LeadStatus,
): Promise<AdminLead> {
  const response = await apiClient.patch<UpdateLeadStatusResponse>(
    `/api/v1/admin/leads/${encodeURIComponent(id)}/status`,
    { status },
  );

  return response.data.lead;
}

export function formatLeadDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatLeadStatus(status: LeadStatus): string {
  const labels: Record<LeadStatus, string> = {
    new: "New",
    contacted: "Contacted",
    qualified: "Qualified",
    converted: "Converted",
    lost: "Lost",
  };

  return labels[status];
}
