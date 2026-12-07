import { useCallback, useEffect, useMemo, useState } from "react";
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

const TABS: AnalyticsTab[] = ["viewed", "clicked", "completed", "abandoned"];

const TAB_LABELS: Record<AnalyticsTab, string> = {
  viewed: "Viewed",
  clicked: "Clicked",
  completed: "Completed",
  abandoned: "Abandoned",
};

const LOAD_ERROR_MESSAGE = "Analytics could not be loaded. Please try again.";
const UNAUTHORIZED_MESSAGE = "You are not authorised to view analytics.";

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

  if (event.eventType === "view") {
    return "viewed";
  }

  return "clicked";
}

function getTabCount(tab: AnalyticsTab, summary: AnalyticsSummary): number {
  if (tab === "viewed") {
    return summary.eventTypeCounts.view ?? 0;
  }

  if (tab === "clicked") {
    return summary.eventTypeCounts.click ?? 0;
  }

  return Object.entries(summary.eventCounts).reduce((total, [name, count]) => {
    const category = getEventCategory({
      name,
      eventType: "click",
    });

    return category === tab ? total + count : total;
  }, 0);
}

function getEventType(name: string): "view" | "click" {
  const isCompletedOrAbandoned =
    name.endsWith(".completed") || name.endsWith(".abandoned");

  if (isCompletedOrAbandoned) {
    return "click";
  }

  const isViewed = name.includes(".viewed") || name.endsWith(".view");

  if (isViewed) {
    return "view";
  }

  return "click";
}

function buildEventSummaries(
  summary: AnalyticsSummary,
  activeTab: AnalyticsTab,
): AnalyticsEvent[] {
  return Object.entries(summary.eventCounts)
    .map(([name, count]) => {
      const eventType = getEventType(name);

      return {
        name,
        eventType,
        count,
      };
    })
    .filter((event) => getEventCategory(event) === activeTab)
    .sort((first, second) => second.count - first.count);
}

function getEventDescription(event: AnalyticsEvent): string {
  if (event.eventType === "view") {
    return "Viewed event";
  }

  if (event.name.endsWith(".completed")) {
    return "Completed event";
  }

  if (event.name.endsWith(".abandoned")) {
    return "Abandoned event";
  }

  return "Clicked event";
}

function formatDate(value: string): string {
  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function StatCard({
  label,
  value,
}: {
  readonly label: string;
  readonly value: number;
}) {
  return (
    <article className="rounded-xl border border-gray-800 bg-gray-900 p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </p>

      <p className="mt-2 text-3xl font-bold text-white">{value}</p>
    </article>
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
  return (
    <div
      className="flex flex-wrap gap-2 border-b border-gray-800 pb-3"
      role="tablist"
      aria-label="Product analytics"
    >
      {TABS.map((tab) => {
        const active = activeTab === tab;

        return (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => {
              onChange(tab);
            }}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              active
                ? "bg-blue-600 text-white"
                : "bg-gray-900 text-gray-400 hover:bg-gray-800 hover:text-white"
            }`}
          >
            {TAB_LABELS[tab]}

            <span
              className={`ml-2 rounded-full px-2 py-0.5 text-xs ${
                active ? "bg-white/20 text-white" : "bg-gray-800 text-gray-400"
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
                {getEventDescription(event)}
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
      <h2 className="text-sm font-semibold text-white">Daily activity</h2>

      <p className="mt-1 text-xs text-gray-500">
        Visitor events during the last 30 days.
      </p>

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
                className="w-full rounded-t bg-blue-600"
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
        <span>{data.at(-1)?.date}</span>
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

  const loadSummary = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const eventSummaries = useMemo(() => {
    if (!summary) {
      return [];
    }

    return buildEventSummaries(summary, activeTab);
  }, [summary, activeTab]);

  const viewed = summary ? getTabCount("viewed", summary) : 0;

  const clicked = summary ? getTabCount("clicked", summary) : 0;

  const completed = summary ? getTabCount("completed", summary) : 0;

  const abandoned = summary ? getTabCount("abandoned", summary) : 0;

  return (
    <section aria-labelledby="analytics-heading">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 id="analytics-heading" className="text-2xl font-bold text-white">
            Product Analytics
          </h1>

          <p className="mt-1 text-sm text-gray-400">
            Viewed, clicked, completed and abandoned visitor journeys.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            void loadSummary();
          }}
          disabled={loading}
          className="rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {loading ? <LoadingState /> : null}

      {!loading && error ? (
        <div className="mt-6">
          <ErrorState
            message={error}
            onRetry={() => {
              void loadSummary();
            }}
          />
        </div>
      ) : null}

      {!loading && !error && summary ? (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Viewed" value={viewed} />
            <StatCard label="Clicked" value={clicked} />
            <StatCard label="Completed" value={completed} />
            <StatCard label="Abandoned" value={abandoned} />
          </div>

          <div className="rounded-xl border border-gray-800 bg-gray-950 p-4">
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
                <Metric label="Total events" value={summary.totalEvents} />
                <Metric
                  label="Unique events"
                  value={Object.keys(summary.eventCounts).length}
                />
                <Metric label="Viewed" value={viewed} />
                <Metric label="Clicked" value={clicked} />
                <Metric label="Completed" value={completed} />
                <Metric label="Abandoned" value={abandoned} />
              </div>
            </div>
          </div>

          <RecentEvents events={summary.recentEvents} />
        </div>
      ) : null}
    </section>
  );
}

function Metric({
  label,
  value,
}: {
  readonly label: string;
  readonly value: number;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-gray-400">{label}</span>
      <span className="font-semibold text-white">{value}</span>
    </div>
  );
}
