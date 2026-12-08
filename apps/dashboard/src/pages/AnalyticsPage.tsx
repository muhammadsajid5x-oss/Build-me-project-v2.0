import { useEffect, useMemo, useState } from "react";
import { isUnauthorizedError } from "@build-me/utils";

import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import { apiClient } from "../services/apiClient";

type AnalyticsCategory = "viewed" | "clicked" | "completed" | "abandoned";

type AnalyticsEvent = {
  name: string;
  eventType: string;
  createdAt: string;
};

export type AnalyticsSummary = {
  totalEvents: number;
  eventTypeCounts: Record<string, number>;
  eventCounts: Record<string, number>;
  dailyTotals: { date: string; count: number }[];
  recentEvents: AnalyticsEvent[];
};

const categories: {
  id: AnalyticsCategory;
  label: string;
}[] = [
  { id: "viewed", label: "Viewed" },
  { id: "clicked", label: "Clicked" },
  { id: "completed", label: "Completed" },
  { id: "abandoned", label: "Abandoned" },
];

const loadErrorMessage = "Analytics could not be loaded. Please try again.";
const unauthorizedMessage = "You are not authorised to view analytics.";

function formatLabel(name: string): string {
  return name
    .split(".")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getAnalyticsCategory(event: AnalyticsEvent): AnalyticsCategory | null {
  const name = event.name.toLowerCase();

  if (name.endsWith(".abandoned") || name.includes(".abandoned.")) {
    return "abandoned";
  }

  if (name.endsWith(".completed") || name.includes(".completed.")) {
    return "completed";
  }

  if (name.endsWith(".clicked") || name.endsWith(".click")) {
    return "clicked";
  }

  if (
    event.eventType === "view" ||
    name.endsWith(".viewed") ||
    name.endsWith(".view")
  ) {
    return "viewed";
  }

  return null;
}

function StatCard({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string | number;
}) {
  return (
    <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold text-white">{value}</p>
    </div>
  );
}

function BarChart({
  data,
}: {
  readonly data: { date: string; count: number }[];
}) {
  if (data.length === 0) {
    return (
      <div className="rounded-lg border border-gray-800 bg-gray-900 p-4 text-sm text-gray-400">
        No events recorded in the trailing 30 days.
      </div>
    );
  }

  const maxCount = Math.max(...data.map((day) => day.count), 1);

  return (
    <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
      <h3 className="text-sm font-semibold text-white">Daily events (30d)</h3>

      <div className="mt-3 flex h-40 items-end gap-1">
        {data.map((day) => {
          const height = (day.count / maxCount) * 100;

          return (
            <div
              key={day.date}
              className="group relative flex flex-1 items-end"
              title={`${day.date}: ${day.count}`}
            >
              <div
                className="w-full rounded-t bg-blue-600 transition-opacity group-hover:bg-blue-500"
                style={{
                  height: `${Math.max(height, 2)}%`,
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CategoryTabs({
  activeCategory,
  counts,
  onChange,
}: {
  readonly activeCategory: AnalyticsCategory;
  readonly counts: Record<AnalyticsCategory, number>;
  readonly onChange: (category: AnalyticsCategory) => void;
}) {
  return (
    <div
      className="flex min-w-0 gap-2 overflow-x-auto pb-1"
      role="tablist"
      aria-label="Analytics categories"
    >
      {categories.map((category) => {
        const active = activeCategory === category.id;

        return (
          <button
            key={category.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(category.id)}
            className={[
              "shrink-0 rounded-lg border px-4 py-2 text-sm font-medium transition-colors",
              active
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-gray-700 bg-gray-900 text-gray-300 hover:border-blue-500 hover:text-white",
            ].join(" ")}
          >
            {category.label}
            <span className="ml-2 rounded-full bg-black/20 px-2 py-0.5 text-xs">
              {counts[category.id]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function EventList({ events }: { readonly events: AnalyticsEvent[] }) {
  if (events.length === 0) {
    return (
      <p className="mt-3 text-sm text-gray-400">
        No events recorded for this category.
      </p>
    );
  }

  return (
    <ul className="mt-3 divide-y divide-gray-800">
      {events.map((event, index) => (
        <li
          key={`${event.name}-${event.createdAt}-${index}`}
          className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="text-sm text-gray-300">
            {formatLabel(event.name)}
          </span>

          <span className="text-xs text-gray-500">
            {event.eventType} · {new Date(event.createdAt).toLocaleString()}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function AnalyticsPage() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [activeCategory, setActiveCategory] =
    useState<AnalyticsCategory>("viewed");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.get<{
        data: AnalyticsSummary;
      }>("api/v1/analytics/summary");

      setSummary(response.data);
    } catch (error_) {
      setError(
        isUnauthorizedError(error_) ? unauthorizedMessage : loadErrorMessage,
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const categorizedEvents = useMemo(() => {
    const grouped: Record<AnalyticsCategory, AnalyticsEvent[]> = {
      viewed: [],
      clicked: [],
      completed: [],
      abandoned: [],
    };

    for (const event of summary?.recentEvents ?? []) {
      const category = getAnalyticsCategory(event);

      if (category) {
        grouped[category].push(event);
      }
    }

    return grouped;
  }, [summary]);

  const categoryCounts = useMemo(() => {
    const counts: Record<AnalyticsCategory, number> = {
      viewed: 0,
      clicked: 0,
      completed: 0,
      abandoned: 0,
    };

    for (const [name, count] of Object.entries(summary?.eventCounts ?? {})) {
      const category = getAnalyticsCategory({
        name,
        eventType: name.endsWith(".viewed") ? "view" : "click",
        createdAt: "",
      });

      if (category) {
        counts[category] += count;
      }
    }

    return counts;
  }, [summary]);

  const eventTypeCounts = summary?.eventTypeCounts ?? {};
  const totalViews = eventTypeCounts.view ?? 0;
  const totalClicks = eventTypeCounts.click ?? 0;

  const activeEvents = categorizedEvents[activeCategory];

  return (
    <section aria-labelledby="analytics-heading">
      <h1 id="analytics-heading" className="text-2xl font-bold text-white">
        Analytics
      </h1>

      <p className="mt-1 text-sm text-gray-400">
        Monitor visitor behaviour and feature outcomes across the Build Me
        platform.
      </p>

      {loading ? <LoadingState /> : null}

      {!loading && error ? (
        <ErrorState message={error} onRetry={loadSummary} />
      ) : null}

      {!loading && !error && summary ? (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total events" value={summary.totalEvents} />

            <StatCard label="Views" value={totalViews} />

            <StatCard label="Clicks" value={totalClicks} />

            <StatCard
              label="Unique events"
              value={Object.keys(summary.eventCounts).length}
            />
          </div>

          <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-white">
                Outcome analytics
              </h2>

              <p className="mt-1 text-sm text-gray-400">
                Track viewed, clicked, completed and abandoned visitor journeys.
              </p>
            </div>

            <CategoryTabs
              activeCategory={activeCategory}
              counts={categoryCounts}
              onChange={setActiveCategory}
            />

            <div className="mt-5 rounded-lg border border-gray-800 bg-black/20 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  {categories.find((category) => category.id === activeCategory)
                    ?.label ?? "Events"}
                </h3>

                <span className="text-sm font-semibold text-white">
                  {categoryCounts[activeCategory]}
                </span>
              </div>

              <EventList events={activeEvents} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <BarChart data={summary.dailyTotals} />

            <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
              <h3 className="text-sm font-semibold text-white">
                Event breakdown
              </h3>

              {Object.keys(summary.eventCounts).length === 0 ? (
                <p className="mt-3 text-sm text-gray-400">
                  No events recorded yet.
                </p>
              ) : (
                <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto">
                  {Object.entries(summary.eventCounts)
                    .sort((a, b) => b[1] - a[1])
                    .map(([name, count]) => (
                      <li
                        key={name}
                        className="flex items-center justify-between gap-4 text-sm"
                      >
                        <span className="text-gray-300">
                          {formatLabel(name)}
                        </span>

                        <span className="font-semibold text-white">
                          {count}
                        </span>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
            <h3 className="text-sm font-semibold text-white">Recent events</h3>

            {summary.recentEvents.length === 0 ? (
              <p className="mt-3 text-sm text-gray-400">
                No recent events recorded.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-gray-800">
                {summary.recentEvents.map((event, index) => (
                  <li
                    key={`${event.name}-${event.createdAt}-${index}`}
                    className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="text-sm text-gray-300">
                      {formatLabel(event.name)}
                    </span>

                    <span className="text-xs text-gray-500">
                      {event.eventType} ·{" "}
                      {new Date(event.createdAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
