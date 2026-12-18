import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import TalkToUs from "../../src/components/TalkToUs/TalkToUs";
import { trackAnalyticsEvent } from "../../src/analytics";

const originalFetch = globalThis.fetch;

function getEventNames(fetchMock: ReturnType<typeof vi.fn>): string[] {
  return fetchMock.mock.calls
    .filter((call) =>
      String(call[0]).includes("/api/v1/analytics/events"),
    )
    .map((call) => {
      const options = call[1] as { body?: string } | undefined;
      return typeof options?.body === "string"
        ? (JSON.parse(options.body) as { name: string }).name
        : "";
    });
}

describe("TalkToUs", () => {
  afterEach(() => {
    window.dispatchEvent(new Event("pagehide"));
    vi.stubGlobal("fetch", originalFetch);
  });

  it("opens when the launcher is clicked", () => {
    render(<TalkToUs />);

    fireEvent.click(screen.getByRole("button", { name: "Talk to Us" }));

    expect(
      screen.getByRole("dialog", { name: "Talk To Us" }),
    ).toBeInTheDocument();
  });

  it("tracks one abandonment when the user closes the unfinished journey", () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    render(<TalkToUs />);

    fireEvent.click(screen.getByRole("button", { name: "Talk to Us" }));
    fireEvent.click(screen.getByRole("button", { name: "Close Talk To Us" }));
    window.dispatchEvent(new Event("pagehide"));

    expect(
      getEventNames(fetchMock).filter((name) => name === "talk.to.us.abandoned"),
    ).toHaveLength(1);
  });

  it("does not abandon a completed journey on pagehide", () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    trackAnalyticsEvent({
      name: "talk.to.us.launcher.opened",
      eventType: "click",
    });
    trackAnalyticsEvent({
      name: "talk.to.us.submission.completed",
      eventType: "click",
    });
    window.dispatchEvent(new Event("pagehide"));

    expect(getEventNames(fetchMock)).not.toContain("talk.to.us.abandoned");
  });
});
