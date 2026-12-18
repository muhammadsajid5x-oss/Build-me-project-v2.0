import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  fetchAdminLeads: vi.fn(),
  fetchBookings: vi.fn(),
  fetchFeedback: vi.fn(),
  fetchOwnershipAuditRequests: vi.fn(),
  fetchOwnershipLearningCircleRequests: vi.fn(),
  fetchOwnershipToolkitAccesses: vi.fn(),
  fetchTalkToUsRequests: vi.fn(),
  get: vi.fn(),
}));

vi.mock("../../src/services/adminLeads", () => ({
  fetchAdminLeads: mocks.fetchAdminLeads,
  formatLeadDate: vi.fn(),
  formatLeadStatus: vi.fn(),
}));

vi.mock("../../src/services/apiClient", () => ({
  apiClient: { get: mocks.get },
}));

vi.mock("../../src/services/bookings", () => ({
  fetchBookings: mocks.fetchBookings,
}));

vi.mock("../../src/services/feedback", () => ({
  fetchFeedback: mocks.fetchFeedback,
  getFeedbackTypeLabel: vi.fn(),
}));

vi.mock("../../src/services/requests", () => ({
  fetchOwnershipAuditRequests: mocks.fetchOwnershipAuditRequests,
  fetchOwnershipLearningCircleRequests:
    mocks.fetchOwnershipLearningCircleRequests,
  fetchOwnershipToolkitAccesses: mocks.fetchOwnershipToolkitAccesses,
  formatCreatedAt: vi.fn(),
}));

vi.mock("../../src/services/talkToUs", () => ({
  fetchTalkToUsRequests: mocks.fetchTalkToUsRequests,
  getTalkToUsStatusLabel: vi.fn(),
}));

import DashboardPage from "../../src/pages/DashboardPage";

describe("DashboardPage overview errors", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fetchAdminLeads.mockRejectedValue(new Error("network down"));
    mocks.fetchBookings.mockResolvedValue({ data: [], error: null });
    mocks.fetchFeedback.mockResolvedValue({ data: [], error: null });
    mocks.fetchOwnershipAuditRequests.mockResolvedValue({
      data: [],
      error: null,
    });
    mocks.fetchOwnershipLearningCircleRequests.mockResolvedValue({
      data: [],
      error: null,
    });
    mocks.fetchOwnershipToolkitAccesses.mockResolvedValue({
      data: [],
      error: null,
    });
    mocks.fetchTalkToUsRequests.mockResolvedValue({ data: [], error: null });
    mocks.get.mockResolvedValue({
      data: {
        totalEvents: 0,
        eventTypeCounts: {},
        eventCounts: {},
        dailyTotals: [],
        recentEvents: [],
      },
    });
  });

  it("shows the Leads API error in the overview error state", async () => {
    render(<DashboardPage />);

    expect(
      await screen.findByText("Leads could not be loaded. Please try again."),
    ).toBeTruthy();
  });
});
