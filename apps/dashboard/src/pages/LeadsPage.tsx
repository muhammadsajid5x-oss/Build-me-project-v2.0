import { useCallback, useEffect, useMemo, useState } from "react";

import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";

import {
  fetchAdminLeads,
  formatLeadDate,
  formatLeadStatus,
  updateAdminLeadStatus,
  type AdminLead,
  type LeadStatus,
} from "../services/adminLeads";

type SortOption = "newest" | "oldest" | "name-asc" | "name-desc";
type StatusFilter = "all" | LeadStatus;
type SourceFilter = "all" | "Ownership Audit" | "Talk To Us";

const STATUS_OPTIONS: StatusFilter[] = [
  "all",
  "new",
  "contacted",
  "qualified",
  "converted",
  "lost",
];

const SOURCE_OPTIONS: SourceFilter[] = ["all", "Ownership Audit", "Talk To Us"];

const PAGE_DESCRIPTION =
  "Manage captured leads from Ownership Audit and Talk To Us.";

function getStatusClasses(status: LeadStatus): string {
  const classes: Record<LeadStatus, string> = {
    new: "bg-blue-700 text-white",
    contacted: "bg-yellow-600 text-white",
    qualified: "bg-purple-700 text-white",
    converted: "bg-green-700 text-white",
    lost: "bg-red-700 text-white",
  };

  return classes[status];
}

function LeadDetail({
  label,
  value,
  multiline = false,
}: {
  readonly label: string;
  readonly value: string | null;
  readonly multiline?: boolean;
}) {
  if (!value) {
    return null;
  }

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </p>

      <p
        className={`mt-1 text-sm text-gray-300 ${
          multiline ? "whitespace-pre-wrap" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function LeadCard({
  lead,
  statusUpdating,
  onStatusChange,
}: {
  readonly lead: AdminLead;
  readonly statusUpdating: string | null;
  readonly onStatusChange: (id: string, status: LeadStatus) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isUpdating = statusUpdating === lead.id;

  return (
    <article className="rounded-xl border border-gray-800 bg-gray-900 p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">{lead.name}</h2>

          <p className="mt-1 text-sm text-gray-400">{lead.email}</p>

          {lead.phone ? (
            <p className="mt-1 text-sm text-gray-500">{lead.phone}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClasses(
              lead.status,
            )}`}
          >
            {formatLeadStatus(lead.status)}
          </span>

          <span className="rounded-full border border-gray-700 bg-gray-950 px-3 py-1 text-xs font-semibold text-gray-300">
            {lead.source}
          </span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <LeadDetail label="Created" value={formatLeadDate(lead.createdAt)} />
        <LeadDetail label="Topic" value={lead.topic || "Not provided"} />
        <LeadDetail label="Timeline" value={lead.timeline || "Not provided"} />
        <LeadDetail label="Budget" value={lead.budget || "Not provided"} />
      </div>

      {expanded ? (
        <div className="mt-5 space-y-4 border-t border-gray-800 pt-5">
          <LeadDetail
            label="Project Description"
            value={lead.projectDescription}
            multiline
          />

          <LeadDetail
            label="Expected Outcome"
            value={lead.expectedOutcome}
            multiline
          />

          <LeadDetail label="Mentoring Area" value={lead.mentoringArea} />
          <LeadDetail label="Help With" value={lead.helpWith} />
          <LeadDetail
            label="Experience Context"
            value={lead.experienceContext}
          />
          <LeadDetail label="Preferred Format" value={lead.preferredFormat} />
          <LeadDetail label="Availability" value={lead.availability} />
        </div>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 border-t border-gray-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <label
            htmlFor={`lead-status-${lead.id}`}
            className="text-xs font-semibold uppercase tracking-wide text-gray-500"
          >
            Status
          </label>

          <select
            id={`lead-status-${lead.id}`}
            value={lead.status}
            disabled={isUpdating}
            onChange={(event) => {
              onStatusChange(lead.id, event.target.value as LeadStatus);
            }}
            className="rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm font-semibold text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {STATUS_OPTIONS.filter(
              (status): status is LeadStatus => status !== "all",
            ).map((status) => (
              <option key={status} value={status}>
                {formatLeadStatus(status)}
              </option>
            ))}
          </select>

          {isUpdating ? (
            <span className="text-xs text-gray-500">Updating...</span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => {
            setExpanded((current) => !current);
          }}
          aria-expanded={expanded}
          className="rounded-lg border border-gray-700 bg-gray-950 px-4 py-2 text-sm font-semibold text-gray-200 transition-colors hover:border-blue-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {expanded ? "Hide Details" : "View Details"}
        </button>
      </div>
    </article>
  );
}

function PageHeader() {
  return (
    <header>
      <h1 id="leads-heading" className="text-2xl font-bold text-white">
        Admin Leads
      </h1>

      <p className="mt-1 text-sm text-gray-400">{PAGE_DESCRIPTION}</p>
    </header>
  );
}

function SummaryCard({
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

function LeadSummary({ leads }: { readonly leads: AdminLead[] }) {
  const counts = useMemo(
    () => ({
      total: leads.length,
      new: leads.filter((lead) => lead.status === "new").length,
      contacted: leads.filter((lead) => lead.status === "contacted").length,
      qualified: leads.filter((lead) => lead.status === "qualified").length,
    }),
    [leads],
  );

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <SummaryCard label="Total Leads" value={counts.total} />
      <SummaryCard label="New" value={counts.new} />
      <SummaryCard label="Contacted" value={counts.contacted} />
      <SummaryCard label="Qualified" value={counts.qualified} />
    </div>
  );
}

function LeadFilters({
  search,
  statusFilter,
  sourceFilter,
  sort,
  onSearchChange,
  onStatusChange,
  onSourceChange,
  onSortChange,
}: {
  readonly search: string;
  readonly statusFilter: StatusFilter;
  readonly sourceFilter: SourceFilter;
  readonly sort: SortOption;
  readonly onSearchChange: (value: string) => void;
  readonly onStatusChange: (value: StatusFilter) => void;
  readonly onSourceChange: (value: SourceFilter) => void;
  readonly onSortChange: (value: SortOption) => void;
}) {
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <label
            htmlFor="lead-search"
            className="mb-2 block text-sm font-semibold text-gray-300"
          >
            Search
          </label>

          <input
            id="lead-search"
            type="search"
            value={search}
            onChange={(event) => {
              onSearchChange(event.target.value);
            }}
            placeholder="Name, email, source or topic"
            className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white placeholder:text-gray-600 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div>
          <label
            htmlFor="lead-status"
            className="mb-2 block text-sm font-semibold text-gray-300"
          >
            Status
          </label>

          <select
            id="lead-status"
            value={statusFilter}
            onChange={(event) => {
              onStatusChange(event.target.value as StatusFilter);
            }}
            className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status === "all" ? "All Statuses" : formatLeadStatus(status)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="lead-source"
            className="mb-2 block text-sm font-semibold text-gray-300"
          >
            Source
          </label>

          <select
            id="lead-source"
            value={sourceFilter}
            onChange={(event) => {
              onSourceChange(event.target.value as SourceFilter);
            }}
            className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {SOURCE_OPTIONS.map((source) => (
              <option key={source} value={source}>
                {source === "all" ? "All Sources" : source}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="lead-sort"
            className="mb-2 block text-sm font-semibold text-gray-300"
          >
            Sort
          </label>

          <select
            id="lead-sort"
            value={sort}
            onChange={(event) => {
              onSortChange(event.target.value as SortOption);
            }}
            className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name-asc">Name A–Z</option>
            <option value="name-desc">Name Z–A</option>
          </select>
        </div>
      </div>
    </div>
  );
}

function sortLeads(leads: AdminLead[], sort: SortOption): AdminLead[] {
  return [...leads].sort((a, b) => {
    switch (sort) {
      case "oldest":
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );

      case "name-asc":
        return a.name.localeCompare(b.name);

      case "name-desc":
        return b.name.localeCompare(a.name);

      case "newest":
      default:
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    }
  });
}

function LeadList({
  leads,
  statusUpdating,
  onStatusChange,
}: {
  readonly leads: AdminLead[];
  readonly statusUpdating: string | null;
  readonly onStatusChange: (id: string, status: LeadStatus) => void;
}) {
  return (
    <section aria-labelledby="lead-list-heading">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 id="lead-list-heading" className="text-lg font-bold text-white">
            Lead List
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            {leads.length} lead{leads.length === 1 ? "" : "s"} found
          </p>
        </div>

        <span className="rounded-full bg-blue-700 px-3 py-1 text-xs font-bold text-white">
          {leads.length}
        </span>
      </div>

      {leads.length === 0 ? (
        <EmptyState message="No leads match the current filters." />
      ) : (
        <div className="space-y-4">
          {leads.map((lead) => (
            <LeadCard
              key={lead.id}
              lead={lead}
              statusUpdating={statusUpdating}
              onStatusChange={onStatusChange}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default function LeadsPage() {
  const [leads, setLeads] = useState<AdminLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusUpdating, setStatusUpdating] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [sort, setSort] = useState<SortOption>("newest");

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await fetchAdminLeads({
        search,
        status: statusFilter,
        source: sourceFilter,
      });

      setLeads(result);
    } catch (loadError) {
      setLeads([]);

      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load leads. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sourceFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLeads();
    }, 250);

    return () => {
      window.clearTimeout(timer);
    };
  }, [loadLeads]);

  const handleStatusChange = async (
    id: string,
    status: LeadStatus,
  ): Promise<void> => {
    setStatusUpdating(id);
    setStatusError(null);

    try {
      const updatedLead = await updateAdminLeadStatus(id, status);

      setLeads((current) =>
        current.map((lead) =>
          lead.id === updatedLead.id ? updatedLead : lead,
        ),
      );
    } catch (updateError) {
      setStatusError(
        updateError instanceof Error
          ? updateError.message
          : "Lead status could not be updated.",
      );
    } finally {
      setStatusUpdating(null);
    }
  };

  const sortedLeads = useMemo(() => sortLeads(leads, sort), [leads, sort]);

  if (loading) {
    return (
      <section aria-labelledby="leads-heading">
        <PageHeader />
        <LoadingState />
      </section>
    );
  }

  if (error) {
    return (
      <section aria-labelledby="leads-heading">
        <PageHeader />

        <div className="mt-6">
          <ErrorState
            message={error}
            onRetry={() => {
              void loadLeads();
            }}
          />
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="leads-heading" className="space-y-8">
      <PageHeader />

      {statusError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-700 bg-red-950 px-4 py-3 text-sm font-semibold text-red-200"
        >
          {statusError}
        </div>
      ) : null}

      <LeadSummary leads={leads} />

      <LeadFilters
        search={search}
        statusFilter={statusFilter}
        sourceFilter={sourceFilter}
        sort={sort}
        onSearchChange={setSearch}
        onStatusChange={setStatusFilter}
        onSourceChange={setSourceFilter}
        onSortChange={setSort}
      />

      <LeadList
        leads={sortedLeads}
        statusUpdating={statusUpdating}
        onStatusChange={(id, status) => {
          void handleStatusChange(id, status);
        }}
      />
    </section>
  );
}
