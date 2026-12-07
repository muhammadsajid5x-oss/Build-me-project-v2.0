import { useCallback, useEffect, useState } from "react";

import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";

import {
  fetchAdminOverview,
  formatOverviewDate,
  formatOverviewService,
  formatOverviewStatus,
  type AdminOverview,
} from "../services/adminOverview";

type OverviewSection =
  | "page-summary"
  | "page-views"
  | "leads"
  | "bookings"
  | "feedback";

function StatCard({
  label,
  value,
  description,
  active,
  onClick,
}: {
  readonly label: string;
  readonly value: string | number;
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
        "w-full rounded-xl border p-5 text-left transition-all",
        "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-gray-950",
        active
          ? "border-blue-500 bg-blue-950/40 shadow-lg shadow-blue-950/20"
          : "border-gray-800 bg-gray-900 hover:border-blue-600 hover:bg-gray-900/80",
      ].join(" ")}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </p>

      <p className="mt-2 text-3xl font-bold text-white">{value}</p>

      <p className="mt-1 text-sm text-gray-400">{description}</p>

      <p className="mt-4 text-xs font-semibold text-blue-400">
        {active ? "Currently selected" : "View details →"}
      </p>
    </button>
  );
}

function SectionHeader({
  title,
  count,
}: {
  readonly title: string;
  readonly count: number;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <h2 className="text-lg font-bold text-white">{title}</h2>

      <span className="rounded-full bg-blue-700 px-3 py-1 text-xs font-bold text-white">
        {count}
      </span>
    </div>
  );
}

function formatRating(rating: number | null): string {
  if (rating === null) {
    return "No rating";
  }

  return `${"★".repeat(Math.max(0, Math.min(5, rating)))} ${rating}/5`;
}

function SectionButton({
  label,
  active,
  onClick,
}: {
  readonly label: string;
  readonly active: boolean;
  readonly onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        "rounded-lg border px-4 py-2 text-sm font-semibold transition-colors",
        "focus:outline-none focus:ring-2 focus:ring-blue-500",
        active
          ? "border-blue-500 bg-blue-700 text-white"
          : "border-gray-700 bg-gray-900 text-gray-300 hover:border-blue-600 hover:text-white",
      ].join(" ")}
    >
      {label}
    </button>
  );
}

export default function DashboardPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeSection, setActiveSection] =
    useState<OverviewSection>("page-summary");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);

    const result = await fetchAdminOverview();

    setOverview(result.data);
    setError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (loading) {
    return (
      <section aria-labelledby="dashboard-heading">
        <h1 id="dashboard-heading" className="text-2xl font-bold text-white">
          Admin Overview
        </h1>

        <p className="mt-1 text-sm text-gray-400">
          Current product activity at a glance.
        </p>

        <LoadingState />
      </section>
    );
  }

  if (error) {
    return (
      <section aria-labelledby="dashboard-heading">
        <h1 id="dashboard-heading" className="text-2xl font-bold text-white">
          Admin Overview
        </h1>

        <p className="mt-1 text-sm text-gray-400">
          Current product activity at a glance.
        </p>

        <div className="mt-6">
          <ErrorState
            message={error}
            onRetry={() => {
              void loadOverview();
            }}
          />
        </div>
      </section>
    );
  }

  if (!overview) {
    return (
      <section aria-labelledby="dashboard-heading">
        <h1 id="dashboard-heading" className="text-2xl font-bold text-white">
          Admin Overview
        </h1>

        <div className="mt-6">
          <EmptyState message="No overview data is available." />
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="dashboard-heading" className="space-y-8">
      <header>
        <h1 id="dashboard-heading" className="text-2xl font-bold text-white">
          Admin Overview
        </h1>

        <p className="mt-1 text-sm text-gray-400">
          Current product activity at a glance.
        </p>
      </header>

      {/* Clickable overview cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Page Views"
          value={overview.pageViews.total}
          description="Total recorded page views"
          active={activeSection === "page-summary"}
          onClick={() => {
            setActiveSection("page-summary");
          }}
        />

        <StatCard
          label="Latest Page Views"
          value={overview.recentPageViews.length}
          description="Most recent page views"
          active={activeSection === "page-views"}
          onClick={() => {
            setActiveSection("page-views");
          }}
        />

        <StatCard
          label="Latest Leads"
          value={overview.recentLeads.length}
          description="Most recent lead records"
          active={activeSection === "leads"}
          onClick={() => {
            setActiveSection("leads");
          }}
        />

        <StatCard
          label="Latest Bookings"
          value={overview.recentBookings.length}
          description="Most recent bookings"
          active={activeSection === "bookings"}
          onClick={() => {
            setActiveSection("bookings");
          }}
        />

        <StatCard
          label="Latest Feedback"
          value={overview.recentFeedback.length}
          description="Most recent feedback"
          active={activeSection === "feedback"}
          onClick={() => {
            setActiveSection("feedback");
          }}
        />
      </div>

      {/* Quick section navigation */}

      {/* Page view summary */}
      {activeSection === "page-summary" ? (
        <section
          aria-labelledby="page-view-summary-heading"
          className="rounded-xl border border-blue-900 bg-gray-900 p-6"
        >
          <div className="mb-6">
            <h2
              id="page-view-summary-heading"
              className="text-lg font-bold text-white"
            >
              Page View Summary
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              Overall page-view activity recorded by the product.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-gray-800 bg-gray-950 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Total Page Views
              </p>

              <p className="mt-2 text-3xl font-bold text-white">
                {overview.pageViews.total}
              </p>
            </div>

            <div className="rounded-xl border border-gray-800 bg-gray-950 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Latest Records
              </p>

              <p className="mt-2 text-3xl font-bold text-white">
                {overview.recentPageViews.length}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Displayed in the latest page views section.
              </p>
            </div>

            <div className="rounded-xl border border-gray-800 bg-gray-950 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Activity
              </p>

              <p className="mt-2 text-lg font-bold text-blue-400">
                {overview.pageViews.total > 0
                  ? "Activity recorded"
                  : "No activity yet"}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Based on recorded analytics events.
              </p>
            </div>
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={() => {
                setActiveSection("page-views");
              }}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              View Latest Page Views →
            </button>
          </div>
        </section>
      ) : null}

      {/* Latest page views */}
      {activeSection === "page-views" ? (
        <section aria-labelledby="latest-page-views-heading">
          <SectionHeader
            title="Latest Page Views"
            count={overview.recentPageViews.length}
          />

          {overview.recentPageViews.length === 0 ? (
            <EmptyState message="No page views have been recorded yet." />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-800 bg-gray-900">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Latest page views</caption>

                <thead>
                  <tr className="border-b border-gray-800">
                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Page
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Viewed
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {overview.recentPageViews.map((pageView) => (
                    <tr
                      key={pageView.id}
                      className="border-b border-gray-800 last:border-b-0"
                    >
                      <td className="px-4 py-3 font-medium text-white">
                        {pageView.path}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-gray-400">
                        {formatOverviewDate(pageView.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {/* Latest leads */}
      {activeSection === "leads" ? (
        <section aria-labelledby="latest-leads-heading">
          <SectionHeader
            title="Latest Leads"
            count={overview.recentLeads.length}
          />

          {overview.recentLeads.length === 0 ? (
            <EmptyState message="No leads have been recorded yet." />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-800 bg-gray-900">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Latest leads</caption>

                <thead>
                  <tr className="border-b border-gray-800">
                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Name
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Email
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Source
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Status
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Created
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {overview.recentLeads.map((lead) => (
                    <tr
                      key={lead.id}
                      className="border-b border-gray-800 last:border-b-0"
                    >
                      <td className="px-4 py-3 font-medium text-white">
                        {lead.name}
                      </td>

                      <td className="px-4 py-3 text-gray-300">{lead.email}</td>

                      <td className="px-4 py-3 text-gray-300">{lead.source}</td>

                      <td className="px-4 py-3">
                        <span className="rounded-full bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white">
                          {formatOverviewStatus(lead.status)}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-gray-400">
                        {formatOverviewDate(lead.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {/* Latest bookings */}
      {activeSection === "bookings" ? (
        <section aria-labelledby="latest-bookings-heading">
          <SectionHeader
            title="Latest Bookings"
            count={overview.recentBookings.length}
          />

          {overview.recentBookings.length === 0 ? (
            <EmptyState message="No bookings have been recorded yet." />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-800 bg-gray-900">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Latest bookings</caption>

                <thead>
                  <tr className="border-b border-gray-800">
                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Lead
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Service
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Plan
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Price
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Status
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Created
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {overview.recentBookings.map((booking) => (
                    <tr
                      key={booking.id}
                      className="border-b border-gray-800 last:border-b-0"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">
                          {booking.leadName}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {booking.leadEmail}
                        </p>
                      </td>

                      <td className="px-4 py-3 text-gray-300">
                        {formatOverviewService(booking.service)}
                      </td>

                      <td className="px-4 py-3 text-gray-300">
                        {booking.planName}
                      </td>

                      <td className="px-4 py-3 font-semibold text-white">
                        {new Intl.NumberFormat("en-US", {
                          style: "currency",
                          currency: booking.currency,
                          maximumFractionDigits: 0,
                        }).format(booking.price)}
                      </td>

                      <td className="px-4 py-3">
                        <span className="rounded-full bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white">
                          {formatOverviewStatus(booking.status)}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-gray-400">
                        {formatOverviewDate(booking.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {/* Latest feedback */}
      {activeSection === "feedback" ? (
        <section aria-labelledby="latest-feedback-heading">
          <SectionHeader
            title="Latest Feedback"
            count={overview.recentFeedback.length}
          />

          {overview.recentFeedback.length === 0 ? (
            <EmptyState message="No feedback has been submitted yet." />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-800 bg-gray-900">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Latest feedback</caption>

                <thead>
                  <tr className="border-b border-gray-800">
                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Reviewer
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Type
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Rating
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Status
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Feedback
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-gray-300"
                    >
                      Created
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {overview.recentFeedback.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-gray-800 last:border-b-0"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{item.name}</p>

                        {item.title ? (
                          <p className="mt-1 text-xs text-gray-500">
                            {item.title}
                          </p>
                        ) : null}
                      </td>

                      <td className="px-4 py-3 text-gray-300">
                        {formatOverviewStatus(item.type)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-blue-400">
                        {formatRating(item.rating)}
                      </td>

                      <td className="px-4 py-3">
                        <span className="rounded-full bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white">
                          {formatOverviewStatus(item.status)}
                        </span>
                      </td>

                      <td className="max-w-md px-4 py-3 text-gray-300">
                        <p className="line-clamp-2">{item.content}</p>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-gray-400">
                        {formatOverviewDate(item.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
    </section>
  );
}
