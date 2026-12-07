import { useEffect, useMemo, useState } from "react";
import { isUnauthorizedError } from "@build-me/utils";

import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import { apiClient } from "../services/apiClient";

export type AnalyticsSummary = {
  totalEvents: number;
  eventTypeCounts: Record<string, number>;
  eventCounts: Record<string, number>;
  dailyTotals: { date: string; count: number }[];
  recentEvents: {
    name: string;
    eventType: string;
    createdAt: string;
  }[];
};

type AnalyticsTab = "viewed" | "clicked" | "completed" | "abandoned";

type AnalyticsEvent = {
  name: string;
  eventType: string;
  count: number;
};

const LOAD_ERROR_MESSAGE = "Analytics could not be loaded. Please try again.";

const UNAUTHORIZED_MESSAGE = "You are not authorised to view analytics.";

const TAB_LABELS: Record<AnalyticsTab, string> = {
  viewed: "Viewed",
  clicked: "Clicked",
  completed: "Completed",
  abandoned: "Abandoned",
};

function formatLabel(name: string): string {
  return name
    .split(".")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getEventCategory(
  event: Pick<AnalyticsEvent, "name" | "eventType">,
): AnalyticsTab {
  if (event.name.endsWith(".completed")) {
    return "completed";
  }

  if (event.name.endsWith(".abandoned")) {
    return "abandoned";
  }

  return event.eventType === "view" ? "viewed" : "clicked";
}

function getTabCount(tab: AnalyticsTab, summary: AnalyticsSummary): number {
  if (tab === "viewed") {
    return summary.eventTypeCounts.view ?? 0;
  }

  if (tab === "clicked") {
    return summary.eventTypeCounts.click ?? 0;
  }

  return Object.entries(summary.eventCounts).reduce(
    (total, [name, count]) =>
      getEventCategory({
        name,
        eventType: "click",
      }) === tab
        ? total + count
        : total,
    0,
  );
}

function buildEventSummaries(
  summary: AnalyticsSummary,
  activeTab: AnalyticsTab,
): AnalyticsEvent[] {
  return Object.entries(summary.eventCounts)
    .map(([name, count]) => ({
      name,
      eventType:
        name.endsWith(".completed") || name.endsWith(".abandoned")
          ? "click"
          : name.includes(".viewed") || name.endsWith(".view")
            ? "view"
            : "click",
      count,
    }))
    .filter((event) => getEventCategory(event) === activeTab)
    .sort((first, second) => second.count - first.count);
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
}

function StatCard({
  label,
  value,
}: {
  readonly label: string;
  readonly value: number;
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

function AnalyticsTabs({
  activeTab,
  summary,
  onChange,
}: {
  readonly activeTab: AnalyticsTab;
  readonly summary: AnalyticsSummary;
  readonly onChange: (tab: AnalyticsTab) => void;
}) {
  const tabs: AnalyticsTab[] = ["viewed", "clicked", "completed", "abandoned"];

  return (
    <div
      className="flex flex-wrap gap-2 border-b border-gray-800 pb-3"
      role="tablist"
      aria-label="Product analytics"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab;

        return (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              isActive
                ? "bg-blue-600 text-white"
                : "bg-gray-900 text-gray-400 hover:bg-gray-800 hover:text-white"
            }`}
          >
            {TAB_LABELS[tab]}
            <span
              className={`ml-2 rounded-full px-2 py-0.5 text-xs ${
                isActive
                  ? "bg-white/20 text-white"
                  : "bg-gray-800 text-gray-400"
              }`}
            >
              {getTabCount(tab, summary)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function EventSummaryList({ events }: { readonly events: AnalyticsEvent[] }) {
  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-gray-800 bg-gray-900 p-6">
        <p className="text-sm text-gray-400">
          No events recorded for this category in the last 30 days.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-800 bg-gray-900">
      <div className="border-b border-gray-800 p-4">
        <h2 className="text-sm font-semibold text-white">Event summaries</h2>
        <p className="mt-1 text-xs text-gray-500">
          Aggregated visitor activity for the selected category.
        </p>
      </div>

      <div className="divide-y divide-gray-800">
        {events.map((event) => (
          <div
            key={event.name}
            className="flex items-center justify-between gap-4 px-4 py-3"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-gray-200">
                {formatLabel(event.name)}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {event.eventType === "view" ? "Viewed event" : "Action event"}
              </p>
            </div>

            <span className="shrink-0 rounded-full bg-gray-800 px-3 py-1 text-sm font-semibold text-white">
              {event.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DailyEvents({
  data,
}: {
  readonly data: { date: string; count: number }[];
}) {
  if (data.length === 0) {
    return (
      <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
        <h2 className="text-sm font-semibold text-white">Daily activity</h2>
        <p className="mt-3 text-sm text-gray-400">
          No events recorded in the trailing 30 days.
        </p>
      </div>
    );
  }

  const maxCount = Math.max(...data.map((day) => day.count), 1);

  return (
    <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-white">Daily activity</h2>
          <p className="mt-1 text-xs text-gray-500">
            Visitor events during the last 30 days.
          </p>
        </div>
      </div>

      <div className="mt-5 flex h-40 items-end gap-1">
        {data.map((day) => {
          const height = (day.count / maxCount) * 100;

          return (
            <div
              key={day.date}
              className="group relative flex h-full flex-1 items-end"
              title={`${day.date}: ${day.count} events`}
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

      <div className="mt-3 flex justify-between text-xs text-gray-500">
        <span>{data[0]?.date}</span>
        <span>{data[data.length - 1]?.date}</span>
      </div>
    </div>
  );
}

function RecentEvents({
  events,
}: {
  readonly events: AnalyticsSummary["recentEvents"];
}) {
  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
        <h2 className="text-sm font-semibold text-white">Recent events</h2>
        <p className="mt-3 text-sm text-gray-400">No recent events recorded.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
      <h2 className="text-sm font-semibold text-white">Recent events</h2>

      <ul className="mt-3 divide-y divide-gray-800">
        {events.map((event, index) => (
          <li
            key={`${event.name}-${event.createdAt}-${index}`}
            className="flex items-center justify-between gap-4 py-3 text-sm"
          >
            <div className="min-w-0">
              <p className="truncate text-gray-300">
                {formatLabel(event.name)}
              </p>
              <p className="mt-1 text-xs text-gray-500">{event.eventType}</p>
            </div>

            <span className="shrink-0 text-xs text-gray-500">
              {formatDate(event.createdAt)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AnalyticsPage() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [activeTab, setActiveTab] = useState<AnalyticsTab>("viewed");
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
        isUnauthorizedError(error_) ? UNAUTHORIZED_MESSAGE : LOAD_ERROR_MESSAGE,
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSummary();
  }, []);

  const eventSummaries = useMemo(() => {
    if (!summary) {
      return [];
    }

    return buildEventSummaries(summary, activeTab);
  }, [summary, activeTab]);

  const viewedCount = summary?.eventTypeCounts.view ?? 0;
  const clickedCount = summary?.eventTypeCounts.click ?? 0;
  const completedCount = summary ? getTabCount("completed", summary) : 0;
  const abandonedCount = summary ? getTabCount("abandoned", summary) : 0;

  return (
    <section aria-labelledby="analytics-heading">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 id="analytics-heading" className="text-2xl font-bold text-white">
            Product Analytics
          </h1>

          <p className="mt-1 text-sm text-gray-400">
            Understand how visitors interact with the Build Me platform.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadSummary()}
          disabled={loading}
          className="rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm font-medium text-gray-300 transition-colors hover:bg-gray-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {loading ? <LoadingState /> : null}

      {!loading && error ? (
        <div className="mt-6">
          <ErrorState message={error} onRetry={loadSummary} />
        </div>
      ) : null}

      {!loading && !error && summary ? (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Viewed" value={viewedCount} />

            <StatCard label="Clicked" value={clickedCount} />

            <StatCard label="Completed" value={completedCount} />

            <StatCard label="Abandoned" value={abandonedCount} />
          </div>

          <div className="rounded-lg border border-gray-800 bg-gray-950 p-4">
            <AnalyticsTabs
              activeTab={activeTab}
              summary={summary}
              onChange={setActiveTab}
            />

            <div className="mt-4">
              <EventSummaryList events={eventSummaries} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <DailyEvents data={summary.dailyTotals} />

            <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
              <h2 className="text-sm font-semibold text-white">
                Product activity
              </h2>

              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">Total events</span>
                  <span className="font-semibold text-white">
                    {summary.totalEvents}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">
                    Unique event types
                  </span>
                  <span className="font-semibold text-white">
                    {Object.keys(summary.eventCounts).length}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">
                    Viewed / Clicked
                  </span>
                  <span className="font-semibold text-white">
                    {viewedCount} / {clickedCount}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">
                    Completed / Abandoned
                  </span>
                  <span className="font-semibold text-white">
                    {completedCount} / {abandonedCount}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <RecentEvents events={summary.recentEvents} />
        </div>
      ) : null}
    </section>
  );
}
