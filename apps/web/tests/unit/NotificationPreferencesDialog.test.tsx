import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import NotificationPreferencesDialog from "../../src/components/NotificationPreferences/NotificationPreferencesDialog";

describe("NotificationPreferencesDialog", () => {
  beforeEach(() => {
    localStorage.clear();

    vi.stubGlobal("Notification", {
      permission: "granted",
      requestPermission: vi.fn().mockResolvedValue("granted"),
    });
  });

  it("saves notification preferences", async () => {
    render(<NotificationPreferencesDialog open onClose={vi.fn()} />);

    const guidesSwitch = await screen.findByRole("switch", {
      name: "Enable New guides and case studies notifications",
    });

    fireEvent.click(guidesSwitch);
    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    await waitFor(() => {
      expect(
        JSON.parse(
          localStorage.getItem("cupcommit-notification-preferences") ?? "{}",
        ),
      ).toMatchObject({
        push: false,
        guides: true,
        toolkit: false,
        learningCircle: false,
        offers: false,
      });
    });
  });
});
