import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";

import AppLayout from "../../src/layouts/AppLayout";
import {
  trackAnalyticsEvent,
  type AnalyticsEventName,
} from "../../src/analytics";

const originalFetch = globalThis.fetch;

afterEach(() => {
  vi.stubGlobal("fetch", originalFetch);
});

test("AppLayout tracks a page view with its route", async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal("fetch", fetchMock);

  try {
    render(
      <MemoryRouter initialEntries={["/route-test"]}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/route-test" element={<div>Route test</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    let pageViewRequest: [string, RequestInit] | undefined;

    await waitFor(() => {
      pageViewRequest = fetchMock.mock.calls.find(([url, options]) => {
        const body = (options as RequestInit | undefined)?.body;
        return (
          String(url).includes("/api/v1/analytics/events") &&
          typeof body === "string" &&
          (JSON.parse(body) as { name?: string }).name === "page.viewed"
        );
      }) as [string, RequestInit] | undefined;

      expect(pageViewRequest).toBeDefined();
    });

    expect(pageViewRequest?.[0]).toBe(
      "http://localhost:3000/api/v1/analytics/events",
    );
    expect(pageViewRequest?.[1]).toMatchObject({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "page.viewed",
        eventType: "view",
        path: "/route-test",
      }),
      keepalive: true,
    });
  } finally {
    vi.unstubAllGlobals();
  }
});

const unfinishedJourneys: {
  path: string;
  clicked: AnalyticsEventName;
  abandoned: AnalyticsEventName;
}[] = [
  {
    path: "/deliver-my-project",
    clicked: "deliver.my.project.clicked",
    abandoned: "deliver.my.project.abandoned",
  },
  {
    path: "/mentor-me",
    clicked: "mentor.me.clicked",
    abandoned: "mentor.me.abandoned",
  },
  {
    path: "/coffee-with-me",
    clicked: "coffee.with.me.clicked",
    abandoned: "coffee.with.me.abandoned",
  },
];

test.each(unfinishedJourneys)(
  "tracks one abandonment when leaving unfinished $path",
  async ({ path, clicked, abandoned }) => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    trackAnalyticsEvent({ name: clicked, eventType: "click" });

    try {
      render(
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route element={<AppLayout />}>
              <Route
                path={path}
                element={<Link to="/">Leave journey</Link>}
              />
              <Route path="/" element={<p>Home</p>} />
            </Route>
          </Routes>
        </MemoryRouter>,
      );

      fireEvent.click(screen.getByRole("link", { name: "Leave journey" }));

      await waitFor(() => {
        const names = fetchMock.mock.calls
          .filter(([url]) => String(url).includes("/api/v1/analytics/events"))
          .map(([, options]) => {
            const body = (options as RequestInit | undefined)?.body;
            return typeof body === "string"
              ? (JSON.parse(body) as { name?: string }).name
              : undefined;
          });

        expect(names.filter((name) => name === abandoned)).toHaveLength(1);
      });

      window.dispatchEvent(new Event("pagehide"));

      const abandonedCalls = fetchMock.mock.calls.filter(([, options]) => {
        const body = (options as RequestInit | undefined)?.body;
        return (
          typeof body === "string" &&
          (JSON.parse(body) as { name?: string }).name === abandoned
        );
      });
      expect(abandonedCalls).toHaveLength(1);
    } finally {
      vi.unstubAllGlobals();
    }
  },
);

test("does not abandon a completed journey on route exit", () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal("fetch", fetchMock);
  trackAnalyticsEvent({
    name: "deliver.my.project.clicked",
    eventType: "click",
  });
  trackAnalyticsEvent({
    name: "deliver.my.project.completed",
    eventType: "click",
  });

  try {
    render(
      <MemoryRouter initialEntries={["/deliver-my-project"]}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route
              path="/deliver-my-project"
              element={<Link to="/">Leave journey</Link>}
            />
            <Route path="/" element={<p>Home</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("link", { name: "Leave journey" }));
    window.dispatchEvent(new Event("pagehide"));

    const abandonedCalls = fetchMock.mock.calls.filter(([, options]) => {
      const body = (options as RequestInit | undefined)?.body;
      return (
        typeof body === "string" &&
        (JSON.parse(body) as { name?: string }).name ===
          "deliver.my.project.abandoned"
      );
    });
    expect(abandonedCalls).toHaveLength(0);
  } finally {
    vi.stubGlobal("fetch", originalFetch);
  }
});
