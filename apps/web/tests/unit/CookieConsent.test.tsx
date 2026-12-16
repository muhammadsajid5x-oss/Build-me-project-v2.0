import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import CookieConsent from "../../src/components/CookieConsent/CookieConsent";
import {
  COOKIE_CONSENT_STORAGE_KEY,
  getCookieConsent,
  hasAnalyticsConsent,
  resetCookieConsent,
} from "../../src/services/cookieConsent";

const originalFetch = globalThis.fetch;

describe("CookieConsent", () => {
  beforeEach(() => {
    localStorage.clear();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
      }),
    );
  });

  afterEach(() => {
    resetCookieConsent();
    vi.stubGlobal("fetch", originalFetch);
  });

  it("shows the banner when consent does not exist", async () => {
    render(<CookieConsent />);

    expect(
      await screen.findByRole("dialog", { name: /cookie preferences/i }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Accept all" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Reject non-essential" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Manage preferences" }),
    ).toBeInTheDocument();
  });

  it("stores accepted consent with analytics enabled", async () => {
    render(<CookieConsent />);

    fireEvent.click(await screen.findByRole("button", { name: "Accept all" }));

    await waitFor(() => {
      expect(getCookieConsent()).toMatchObject({
        status: "accepted",
        preferences: {
          analytics: true,
        },
      });
    });

    expect(hasAnalyticsConsent()).toBe(true);

    expect(
      screen.queryByRole("button", { name: "Accept all" }),
    ).not.toBeInTheDocument();
  });

  it("stores rejected consent with analytics disabled", async () => {
    render(<CookieConsent />);

    fireEvent.click(
      await screen.findByRole("button", {
        name: "Reject non-essential",
      }),
    );

    await waitFor(() => {
      expect(getCookieConsent()).toMatchObject({
        status: "rejected",
        preferences: {
          analytics: false,
        },
      });
    });

    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("does not show the banner when valid consent already exists", async () => {
    localStorage.setItem(
      COOKIE_CONSENT_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        status: "accepted",
        preferences: {
          analytics: true,
        },
        updatedAt: new Date().toISOString(),
      }),
    );

    render(<CookieConsent />);

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "Accept all" }),
      ).not.toBeInTheDocument();
    });
  });
});
