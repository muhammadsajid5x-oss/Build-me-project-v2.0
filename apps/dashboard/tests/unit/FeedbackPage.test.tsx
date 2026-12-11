import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock("../../src/services/apiClient", () => ({
  apiClient: {
    get: mocks.get,
  },
}));

import FeedbackPage from "../../src/pages/FeedbackPage";

const feedback = (id: string, status: "pending" | "approved" | "rejected") => ({
  id,
  referenceId: `FB-${id}`,
  type: "rate" as const,
  status,
  name: `${status} person`,
  email: `${status}@example.com`,
  role: null,
  company: null,
  location: null,
  source: "other" as const,
  tags: [],
  score: null,
  rating: null,
  communications: null,
  timelines: null,
  knowledge: null,
  value: null,
  title: null,
  content: "Feedback content",
  outcome: null,
  createdAt: "2026-10-01T10:00:00.000Z",
  updatedAt: "2026-10-01T10:00:00.000Z",
});

describe("FeedbackPage", () => {
  beforeEach(() => {
    mocks.get.mockResolvedValue({
      data: [
        feedback("11111111-1111-1111-1111-111111111111", "pending"),
        feedback("22222222-2222-2222-2222-222222222222", "approved"),
        feedback("33333333-3333-3333-3333-333333333333", "rejected"),
      ],
    });
  });

  it("only exposes Delete for pending feedback", async () => {
    render(<FeedbackPage />);

    expect(await screen.findAllByRole("button", { name: "Delete" })).toHaveLength(
      1,
    );
  });
});
