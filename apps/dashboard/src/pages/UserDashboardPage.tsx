import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import { useAuth } from "../auth/AuthContext";
import {
  fetchUserDashboard,
  type UserDashboard,
} from "../services/userDashboard";

type DashboardSection =
  | "quick-wins"
  | "leads"
  | "bookings"
  | "feedback"
  | "talk-to-us"
  | "analytics"
  | "users";

function getDisplayName(
  dashboard: UserDashboard,
  metadataName: unknown,
  email?: string,
): string {
  if (dashboard.profile?.displayName.trim()) {
    return dashboard.profile.displayName.trim();
  }

  if (typeof metadataName === "string" && metadataName.trim()) {
    return metadataName.trim();
  }

  return email ?? "there";
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString();
}

export default function UserDashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<UserDashboard | null>(null);
  const [selectedSection, setSelectedSection] =
    useState<DashboardSection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setDashboard(await fetchUserDashboard());
    } catch {
      setDashboard(null);
      setError("Your dashboard data could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const projectCounts = useMemo(() => {
    const projects = dashboard?.projects ?? [];

    return {
      total: projects.length,
      active: projects.filter((project) => project.status === "active").length,
      completed: projects.filter((project) => project.status === "completed")
        .length,
    };
  }, [dashboard?.projects]);

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  if (!dashboard) {
    return <EmptyState message="Your dashboard data is not available." />;
  }

  const displayName = getDisplayName(
    dashboard,
    user?.user_metadata?.name,
    user?.email,
  );
  const cards: Array<{
    section: DashboardSection;
    label: string;
    value: number;
    description: string;
  }> = [
    {
      section: "quick-wins",
      label: "Get Quick Wins",
      value: dashboard.overview.counts.quickWins,
      description: "Audit, Learning Circle & Toolkit",
    },
    {
      section: "leads",
      label: "Leads",
      value: dashboard.overview.counts.leads,
      description: "Captured leads",
    },
    {
      section: "bookings",
      label: "Bookings",
      value: dashboard.overview.counts.bookings,
      description: "Service bookings",
    },
    {
      section: "feedback",
      label: "Feedback",
      value: dashboard.overview.counts.feedback,
      description: "Visitor feedback",
    },
    {
      section: "talk-to-us",
      label: "Talk To Us",
      value: dashboard.overview.counts.talkToUs,
      description: "Contact requests",
    },
    {
      section: "analytics",
      label: "Analytics",
      value: dashboard.overview.counts.analyticsEvents,
      description: "Events in last 30 days",
    },
    {
      section: "users",
      label: "User",
      value: dashboard.overview.counts.users,
      description: "Dashboard users",
    },
  ];
  const selectedCard = cards.find(
    (card) => card.section === selectedSection,
  );

  return (
    <section
      aria-labelledby="user-dashboard-heading"
      className="space-y-8"
      style={{ fontFamily: "var(--font-dashboard)" }}
    >
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1
            id="user-dashboard-heading"
            className="text-2xl font-bold text-black"
          >
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-black">
            Welcome, {displayName}. Select a card to view its summary.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="rounded-lg border border-black bg-white px-4 py-2 text-sm font-semibold text-black transition hover:border-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-700"
        >
          Refresh
        </button>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const active = selectedSection === card.section;

          return (
            <button
              key={card.section}
              type="button"
              onClick={() => setSelectedSection(card.section)}
              aria-pressed={active}
              className={`block w-full rounded-xl border p-5 text-left transition focus:outline-none focus:ring-2 focus:ring-blue-700 ${
                active
                  ? "border-black bg-blue-100"
                  : "border-black bg-white hover:border-blue-700 hover:bg-blue-100"
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-black">
                {card.label}
              </p>
              <p className="mt-2 text-3xl font-bold text-black">{card.value}</p>
              <p className="mt-1 text-sm text-black">{card.description}</p>
              <p className="mt-4 text-xs font-semibold text-blue-700">
                {active ? "Showing data" : "View data →"}
              </p>
            </button>
          );
        })}
      </div>

      {selectedCard && (
        <section
          aria-labelledby="selected-summary-heading"
          className="rounded-xl border border-black bg-blue-100 p-5"
        >
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2
                id="selected-summary-heading"
                className="text-lg font-bold text-black"
              >
                {selectedCard.label} summary
              </h2>
              <p className="mt-1 text-sm text-black">
                {selectedCard.description}: {selectedCard.value}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedSection(null)}
              className="rounded-lg border border-black bg-white px-3 py-1.5 text-sm font-semibold text-black transition hover:border-blue-700 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              Hide data
            </button>
          </div>
          <p className="text-sm text-black">
            This dashboard shows aggregate totals. Individual records and
            account details remain restricted to administrators.
          </p>
          {selectedCard.section === "users" && (
            <Link
              to="/users"
              className="mt-3 inline-block text-sm font-semibold text-blue-700 underline"
            >
              View the user directory
            </Link>
          )}
        </section>
      )}

      <section
        aria-labelledby="user-profile-heading"
        className="rounded-xl border border-black bg-white p-5"
      >
        <h2
          id="user-profile-heading"
          className="text-sm font-semibold uppercase tracking-wide text-black"
        >
          Your profile
        </h2>
        <p className="mt-2 text-lg font-semibold text-black">{displayName}</p>
        {dashboard.profile?.bio ? (
          <p className="mt-1 text-sm text-black">{dashboard.profile.bio}</p>
        ) : (
          <p className="mt-1 text-sm text-black">
            {user?.email ?? "Your account"} is signed in.
          </p>
        )}
      </section>

      <section aria-labelledby="user-projects-heading" className="space-y-4">
        <div>
          <h2
            id="user-projects-heading"
            className="text-xl font-semibold text-black"
          >
            Your projects
          </h2>
          <p className="mt-1 text-sm text-black">
            Projects associated with your account.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: "Total projects", value: projectCounts.total },
            { label: "Active", value: projectCounts.active },
            { label: "Completed", value: projectCounts.completed },
          ].map((item) => (
            <article
              key={item.label}
              className="rounded-xl border border-black bg-white p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-black">
                {item.label}
              </p>
              <p className="mt-2 text-3xl font-bold text-black">{item.value}</p>
            </article>
          ))}
        </div>

        {dashboard.projects.length === 0 ? (
          <EmptyState message="No projects are currently associated with your account." />
        ) : (
          <ul className="space-y-3">
            {dashboard.projects.map((project) => (
              <li
                key={project.id}
                className="rounded-xl border border-black bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-black">{project.name}</h3>
                    {project.description && (
                      <p className="mt-1 text-sm text-black">
                        {project.description}
                      </p>
                    )}
                  </div>
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold capitalize text-black">
                    {project.status}
                  </span>
                </div>
                <p className="mt-3 text-xs text-black">
                  Updated {formatDate(project.updatedAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
