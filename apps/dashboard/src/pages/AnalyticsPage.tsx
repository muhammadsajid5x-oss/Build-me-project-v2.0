import { useEffect, useMemo, useRef, useState } from "react";
import { isUnauthorizedError } from "@build-me/utils";

import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import { apiClient } from "../services/apiClient";

type AnalyticsCategory =
  | "all"
  | "viewed"
  | "clicked"
  | "completed"
  | "abandoned";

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

type SortDirection = "newest" | "oldest" | "name";

type Metric = "all" | "views" | "clicks" | "unique" | "abandoned" | "completed";

const loadErrorMessage = "Analytics could not be loaded. Please try again.";

const unauthorizedMessage = "You are not authorised to view analytics.";

const categoryLabels: Record<AnalyticsCategory, string> = {
  all: "All Events",
  viewed: "Viewed",
  clicked: "Clicked",
  completed: "Completed",
  abandoned: "Abandoned",
};

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatEventName(name: string): string {
  return name
    .replaceAll(".", " ")
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return date.toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getDateValue(value: string): number {
  const date = new Date(value).getTime();

  return Number.isNaN(date) ? 0 : date;
}

function getEventCategory(
  event: AnalyticsEvent,
): Exclude<AnalyticsCategory, "all"> | null {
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

function getFeatureName(name: string): string {
  const firstPart = name.split(".")[0]?.trim();

  if (!firstPart) {
    return "Other";
  }

  return firstPart;
}

function getFeatureLabel(feature: string): string {
  return formatEventName(feature);
}

function getCompletedCount(summary: AnalyticsSummary): number {
  return Object.entries(summary.eventCounts).reduce((total, [name, count]) => {
    if (name.endsWith(".completed") || name.includes(".completed.")) {
      return total + count;
    }

    return total;
  }, 0);
}

function getAbandonedCount(summary: AnalyticsSummary): number {
  return Object.entries(summary.eventCounts).reduce((total, [name, count]) => {
    if (name.endsWith(".abandoned") || name.includes(".abandoned.")) {
      return total + count;
    }

    return total;
  }, 0);
}

function getUniqueEventCount(summary: AnalyticsSummary): number {
  const uniqueEvents = new Set<string>();

  for (const event of summary.recentEvents) {
    const eventName = event.name.trim();

    if (eventName) {
      uniqueEvents.add(eventName);
    }
  }

  return uniqueEvents.size;
}

function MetricCard({
  label,
  value,
  description,
  active,
  onClick,
}: {
  readonly label: string;
  readonly value: number;
  readonly description: string;
  readonly active: boolean;
  readonly onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        "w-full rounded-xl border p-5 text-left transition",
        "focus:outline-none focus:ring-2 focus:ring-blue-500",
        active
          ? "border-blue-500 bg-blue-950/50"
          : "border-gray-800 bg-gray-900 hover:border-blue-600",
      ].join(" ")}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </p>

      <p className="mt-2 text-3xl font-bold text-white">
        {formatNumber(value)}
      </p>

      <p className="mt-1 text-sm text-gray-400">{description}</p>

      <p className="mt-4 text-xs font-semibold text-blue-400">
        {active ? "Selected" : "View details →"}
      </p>
    </button>
  );
}

function FilterInput({
  label,
  value,
  placeholder,
  onChange,
}: {
  readonly label: string;
  readonly value: string;
  readonly placeholder: string;
  readonly onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </span>

      <input
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white placeholder:text-gray-600 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </label>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  readonly label: string;
  readonly value: string;
  readonly options: Array<{
    value: string;
    label: string;
  }>;
  readonly onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </span>

      <select
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function DateInput({
  label,
  value,
  onChange,
}: {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const openCalendar = () => {
    const input = inputRef.current;

    if (!input) {
      return;
    }

    try {
      input.showPicker();
    } catch {
      input.focus();
    }
  };

  return (
    <div className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </span>

      <div
        className="relative cursor-pointer"
        onClick={openCalendar}
        role="presentation"
      >
        <input
          ref={inputRef}
          type="date"
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          onClick={(event) => {
            event.stopPropagation();
            openCalendar();
          }}
          className="w-full cursor-pointer rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 pr-10 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <button
          type="button"
          aria-label={`Choose ${label.toLowerCase()}`}
          onClick={(event) => {
            event.stopPropagation();
            openCalendar();
          }}
          className="absolute right-0 top-0 flex h-full w-10 items-center justify-center text-gray-400 transition hover:text-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-5 w-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8 2v3m8-3v3M3.5 9.5h17M5 4.5h14A2.5 2.5 0 0 1 21.5 7v12A2.5 2.5 0 0 1 19 21.5H5A2.5 2.5 0 0 1 2.5 19V7A2.5 2.5 0 0 1 5 4.5Z"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}

function EventTable({ events }: { readonly events: AnalyticsEvent[] }) {
  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-gray-800 bg-gray-900 p-8 text-center">
        <p className="text-sm font-semibold text-gray-300">
          No analytics events match the selected filters.
        </p>

        <p className="mt-1 text-sm text-gray-500">
          Try changing the date, feature, outcome or search filters.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-800 bg-gray-900">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Detailed visitor analytics events</caption>

        <thead>
          <tr className="border-b border-gray-800">
            <th className="px-4 py-3 font-semibold text-gray-300">Event</th>
            <th className="px-4 py-3 font-semibold text-gray-300">Feature</th>
            <th className="px-4 py-3 font-semibold text-gray-300">Outcome</th>
            <th className="px-4 py-3 font-semibold text-gray-300">Date</th>
          </tr>
        </thead>

        <tbody>
          {events.map((event, index) => {
            const category = getEventCategory(event);
            const feature = getFeatureName(event.name);

            return (
              <tr
                key={`${event.name}-${event.createdAt}-${index}`}
                className="border-b border-gray-800 last:border-b-0 hover:bg-gray-800/50"
              >
                <td className="px-4 py-3 font-medium text-gray-200">
                  {formatEventName(event.name)}
                </td>

                <td className="px-4 py-3 text-gray-400">
                  {getFeatureLabel(feature)}
                </td>

                <td className="px-4 py-3">
                  <span className="inline-flex rounded-full bg-blue-950 px-2.5 py-1 text-xs font-semibold text-blue-300">
                    {category ? categoryLabels[category] : "Other"}
                  </span>
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-gray-500">
                  {formatDate(event.createdAt)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function DailyActivity({
  data,
}: {
  readonly data: { date: string; count: number }[];
}) {
  if (data.length === 0) {
    return (
      <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
        <h2 className="text-base font-semibold text-white">
          Visitor activity by date
        </h2>

        <p className="mt-3 text-sm text-gray-500">
          No activity recorded for the selected period.
        </p>
      </div>
    );
  }

  const maxCount = Math.max(...data.map((item) => item.count), 1);

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-white">
            Visitor activity by date
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Events recorded during the available analytics period.
          </p>
        </div>

        <span className="text-xs font-semibold text-gray-500">
          {formatNumber(data.reduce((total, item) => total + item.count, 0))}{" "}
          events
        </span>
      </div>

      <div className="mt-5 flex h-48 items-end gap-1 overflow-x-auto">
        {data.map((item) => {
          const height = (item.count / maxCount) * 100;

          return (
            <div
              key={item.date}
              className="group flex h-full min-w-3 flex-1 items-end"
              title={`${item.date}: ${item.count} events`}
            >
              <div
                className="w-full rounded-t bg-blue-600 transition-colors group-hover:bg-blue-500"
                style={{
                  height: `${Math.max(height, 3)}%`,
                }}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex justify-between text-xs text-gray-600">
        <span>{data[0]?.date ?? ""}</span>
        <span>{data[data.length - 1]?.date ?? ""}</span>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);

  const [selectedMetric, setSelectedMetric] = useState<Metric>("all");

  const [selectedOutcome, setSelectedOutcome] =
    useState<AnalyticsCategory>("all");

  const [selectedFeature, setSelectedFeature] = useState("all");

  const [search, setSearch] = useState("");

  const [sort, setSort] = useState<SortDirection>("newest");

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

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
    void loadSummary();
  }, []);

  const totalViews = summary?.eventTypeCounts.view ?? 0;

  const totalClicks = summary?.eventTypeCounts.click ?? 0;

  const totalCompleted = summary ? getCompletedCount(summary) : 0;

  const totalAbandoned = summary ? getAbandonedCount(summary) : 0;

  const uniqueEvents = summary ? getUniqueEventCount(summary) : 0;

  const features = useMemo(() => {
    const values = new Set<string>();

    for (const event of summary?.recentEvents ?? []) {
      values.add(getFeatureName(event.name));
    }

    return Array.from(values).sort((first, second) =>
      first.localeCompare(second),
    );
  }, [summary]);

  const filteredEvents = useMemo(() => {
    const events = summary?.recentEvents ?? [];

    const normalizedSearch = search.trim().toLowerCase();

    const fromTimestamp = dateFrom
      ? new Date(`${dateFrom}T00:00:00`).getTime()
      : null;

    const toTimestamp = dateTo
      ? new Date(`${dateTo}T23:59:59.999`).getTime()
      : null;

    const filtered = events.filter((event) => {
      const category = getEventCategory(event);
      const feature = getFeatureName(event.name);
      const timestamp = getDateValue(event.createdAt);

      if (selectedOutcome !== "all" && category !== selectedOutcome) {
        return false;
      }

      if (selectedFeature !== "all" && feature !== selectedFeature) {
        return false;
      }

      if (fromTimestamp !== null && timestamp < fromTimestamp) {
        return false;
      }

      if (toTimestamp !== null && timestamp > toTimestamp) {
        return false;
      }

      if (
        normalizedSearch &&
        ![event.name, event.eventType, feature, category ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(normalizedSearch)
      ) {
        return false;
      }

      if (selectedMetric === "views" && category !== "viewed") {
        return false;
      }

      if (selectedMetric === "clicks" && category !== "clicked") {
        return false;
      }

      if (selectedMetric === "completed" && category !== "completed") {
        return false;
      }

      if (selectedMetric === "abandoned" && category !== "abandoned") {
        return false;
      }

      if (selectedMetric === "unique" && !event.name.trim()) {
        return false;
      }

      return true;
    });

    const sorted = [...filtered].sort((first, second) => {
      if (sort === "name") {
        return first.name.localeCompare(second.name);
      }

      const firstDate = getDateValue(first.createdAt);
      const secondDate = getDateValue(second.createdAt);

      return sort === "newest"
        ? secondDate - firstDate
        : firstDate - secondDate;
    });

    if (selectedMetric !== "unique") {
      return sorted;
    }

    const uniqueByName = new Map<string, AnalyticsEvent>();

    for (const event of sorted) {
      const name = event.name.trim();

      if (!name || uniqueByName.has(name)) {
        continue;
      }

      uniqueByName.set(name, event);
    }

    return Array.from(uniqueByName.values());
  }, [
    dateFrom,
    dateTo,
    search,
    selectedFeature,
    selectedMetric,
    selectedOutcome,
    sort,
    summary,
  ]);

  const resetFilters = () => {
    setSelectedMetric("all");
    setSelectedOutcome("all");
    setSelectedFeature("all");
    setSearch("");
    setSort("newest");
    setDateFrom("");
    setDateTo("");
  };

  const selectMetric = (metric: Metric) => {
    setSelectedMetric(metric);

    if (metric === "views") {
      setSelectedOutcome("viewed");
    } else if (metric === "clicks") {
      setSelectedOutcome("clicked");
    } else if (metric === "completed") {
      setSelectedOutcome("completed");
    } else if (metric === "abandoned") {
      setSelectedOutcome("abandoned");
    } else {
      setSelectedOutcome("all");
    }
  };

  return (
    <section aria-labelledby="analytics-heading" className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 id="analytics-heading" className="text-2xl font-bold text-white">
            Product Analytics
          </h1>

          <p className="mt-1 max-w-3xl text-sm text-gray-400">
            Understand visitor behaviour across Build Me, including what
            visitors view, what they click, which journeys complete and where
            they abandon.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            void loadSummary();
          }}
          disabled={loading}
          className="rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm font-semibold text-gray-300 transition hover:border-blue-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Refresh
        </button>
      </header>

      {loading ? <LoadingState /> : null}

      {!loading && error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            void loadSummary();
          }}
        />
      ) : null}

      {!loading && !error && summary ? (
        <>
          <section aria-labelledby="product-metrics-heading">
            <div className="mb-4">
              <h2
                id="product-metrics-heading"
                className="text-base font-semibold text-white"
              >
                Product analytics
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Select any card to inspect the related visitor events.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <MetricCard
                label="Total events"
                value={summary.totalEvents}
                description="All tracked events"
                active={selectedMetric === "all"}
                onClick={() => {
                  selectMetric("all");
                }}
              />

              <MetricCard
                label="Views"
                value={totalViews}
                description="Visitor view events"
                active={selectedMetric === "views"}
                onClick={() => {
                  selectMetric("views");
                }}
              />

              <MetricCard
                label="Clicks"
                value={totalClicks}
                description="Visitor interaction events"
                active={selectedMetric === "clicks"}
                onClick={() => {
                  selectMetric("clicks");
                }}
              />

              <MetricCard
                label="Unique events"
                value={uniqueEvents}
                description="Distinct tracked event names"
                active={selectedMetric === "unique"}
                onClick={() => {
                  selectMetric("unique");
                }}
              />

              <MetricCard
                label="Abandoned"
                value={totalAbandoned}
                description="Abandoned visitor journeys"
                active={selectedMetric === "abandoned"}
                onClick={() => {
                  selectMetric("abandoned");
                }}
              />

              <MetricCard
                label="Completed"
                value={totalCompleted}
                description="Completed visitor journeys"
                active={selectedMetric === "completed"}
                onClick={() => {
                  selectMetric("completed");
                }}
              />
            </div>
          </section>

          <section
            aria-labelledby="detail-heading"
            className="rounded-xl border border-gray-800 bg-gray-950 p-5"
          >
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2
                  id="detail-heading"
                  className="text-base font-semibold text-white"
                >
                  Product events
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Search, filter and sort visitor behaviour across the product.
                </p>
              </div>

              <p className="text-sm font-semibold text-gray-400">
                {formatNumber(filteredEvents.length)} matching events
              </p>
            </div>

            <div className="mb-5 rounded-xl border border-gray-800 bg-gray-900 p-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <FilterInput
                  label="Search"
                  value={search}
                  placeholder="Search event or feature..."
                  onChange={setSearch}
                />

                <FilterSelect
                  label="Feature"
                  value={selectedFeature}
                  options={[
                    {
                      value: "all",
                      label: "All Features",
                    },
                    ...features.map((feature) => ({
                      value: feature,
                      label: getFeatureLabel(feature),
                    })),
                  ]}
                  onChange={setSelectedFeature}
                />

                <FilterSelect
                  label="Outcome"
                  value={selectedOutcome}
                  options={[
                    {
                      value: "all",
                      label: "All Outcomes",
                    },
                    {
                      value: "viewed",
                      label: "Viewed",
                    },
                    {
                      value: "clicked",
                      label: "Clicked",
                    },
                    {
                      value: "completed",
                      label: "Completed",
                    },
                    {
                      value: "abandoned",
                      label: "Abandoned",
                    },
                  ]}
                  onChange={(value) => {
                    setSelectedOutcome(value as AnalyticsCategory);
                    setSelectedMetric("all");
                  }}
                />

                <DateInput
                  label="From date"
                  value={dateFrom}
                  onChange={setDateFrom}
                />

                <DateInput
                  label="To date"
                  value={dateTo}
                  onChange={setDateTo}
                />

                <FilterSelect
                  label="Sort"
                  value={sort}
                  options={[
                    {
                      value: "newest",
                      label: "Newest first",
                    },
                    {
                      value: "oldest",
                      label: "Oldest first",
                    },
                    {
                      value: "name",
                      label: "Event A–Z",
                    },
                  ]}
                  onChange={(value) => {
                    setSort(value as SortDirection);
                  }}
                />

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="w-full rounded-lg border border-gray-700 px-3 py-2 text-sm font-semibold text-gray-300 transition hover:border-blue-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    Clear filters
                  </button>
                </div>
              </div>
            </div>

            <EventTable events={filteredEvents} />
          </section>

          <DailyActivity data={summary.dailyTotals} />
        </>
      ) : null}
    </section>
  );
}
