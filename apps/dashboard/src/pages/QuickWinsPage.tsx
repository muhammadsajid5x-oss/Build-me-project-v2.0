import { useEffect, useMemo, useState } from "react";

import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import {
  fetchOwnershipAuditRequests,
  fetchOwnershipLearningCircleRequests,
  fetchOwnershipToolkitAccesses,
  formatCreatedAt,
  type OwnershipAuditRequest,
  type OwnershipLearningCircleRequest,
  type OwnershipToolkitAccess,
} from "../services/requests";

type QuickWinsService =
  | "ownership-learning-circle"
  | "ownership-audit"
  | "ownership-toolkit";

type SortDirection = "newest" | "oldest" | "name";

type FilterState = {
  search: string;
  status: string;
  service: QuickWinsService | "all";
  sort: SortDirection;
};

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatStatus(value: string): string {
  return value
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function dateValue(value: string): number {
  const result = new Date(value).getTime();
  return Number.isNaN(result) ? 0 : result;
}

function compareNames(first: string, second: string): number {
  return first.localeCompare(second, undefined, {
    sensitivity: "base",
  });
}

function matchesQuery(values: string[], query: string): boolean {
  if (!query) {
    return true;
  }

  return values.join(" ").toLowerCase().includes(query);
}

function sortByDate<T extends { createdAt: string }>(
  items: T[],
  sort: SortDirection,
  getName: (item: T) => string,
): T[] {
  return [...items].sort((first, second) => {
    if (sort === "name") {
      return compareNames(getName(first), getName(second));
    }

    const result = dateValue(first.createdAt) - dateValue(second.createdAt);

    if (sort === "newest") {
      return -result;
    }

    return result;
  });
}

function StatusBadge({ status }: { readonly status: string }) {
  return (
    <span className="inline-flex rounded-full bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white">
      {formatStatus(status)}
    </span>
  );
}

function ServiceCard({
  label,
  value,
  description,
  active,
  loading,
  onClick,
}: {
  readonly label: string;
  readonly value: number;
  readonly description: string;
  readonly active: boolean;
  readonly loading: boolean;
  readonly onClick: () => void;
}) {
  const cardClass = active
    ? "border-blue-700 bg-blue-100"
    : "border-black bg-white hover:border-blue-700";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-xl border p-5 text-left transition focus:outline-none focus:ring-2 focus:ring-blue-700 ${cardClass}`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-black">
        {label}
      </p>

      <p className="mt-2 text-3xl font-bold text-black">
        {loading ? "..." : formatNumber(value)}
      </p>

      <p className="mt-1 text-sm text-black">{description}</p>

      <p className="mt-4 text-xs font-semibold text-blue-700">
        {active ? "Showing records" : "View records →"}
      </p>
    </button>
  );
}

function Filters({
  filters,
  statuses,
  onSearch,
  onStatus,
  onService,
  onSort,
  onClear,
}: {
  readonly filters: FilterState;
  readonly statuses: string[];
  readonly onSearch: (value: string) => void;
  readonly onStatus: (value: string) => void;
  readonly onService: (value: QuickWinsService | "all") => void;
  readonly onSort: (value: SortDirection) => void;
  readonly onClear: () => void;
}) {
  return (
    <div className="rounded-xl border border-black bg-blue-100 p-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        <label>
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-black">
            Search
          </span>

          <input
            type="search"
            value={filters.search}
            onChange={(event) => {
              onSearch(event.target.value);
            }}
            placeholder="Search name or email..."
            className="w-full rounded-lg border border-black bg-white px-3 py-2 text-sm text-black placeholder:text-black focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
        </label>

        <label>
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-black">
            Status
          </span>

          <select
            value={filters.status}
            onChange={(event) => {
              onStatus(event.target.value);
            }}
            className="w-full rounded-lg border border-black bg-white px-3 py-2 text-sm text-black focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
          >
            <option value="all">All Statuses</option>

            {statuses.map((item) => (
              <option key={item} value={item}>
                {formatStatus(item)}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-black">
            Service
          </span>

          <select
            value={filters.service}
            onChange={(event) => {
              onService(event.target.value as QuickWinsService | "all");
            }}
            className="w-full rounded-lg border border-black bg-white px-3 py-2 text-sm text-black focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
          >
            <option value="all">All Quick Wins</option>
            <option value="ownership-learning-circle">Learning Circle</option>
            <option value="ownership-audit">Ownership Audit</option>
            <option value="ownership-toolkit">Ownership Toolkit</option>
          </select>
        </label>

        <label>
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-black">
            Sort
          </span>

          <select
            value={filters.sort}
            onChange={(event) => {
              onSort(event.target.value as SortDirection);
            }}
            className="w-full rounded-lg border border-black bg-white px-3 py-2 text-sm text-black focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name">Name A–Z</option>
          </select>
        </label>
      </div>

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={onClear}
          className="rounded-lg border border-black px-3 py-1.5 text-xs font-semibold text-black hover:border-blue-700 hover:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
        >
          Clear filters
        </button>
      </div>
    </div>
  );
}

function LearningCircleTable({
  items,
}: {
  readonly items: OwnershipLearningCircleRequest[];
}) {
  if (items.length === 0) {
    return (
      <EmptyState message="No Learning Circle records match the filters." />
    );
  }

  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-black">
          <th className="px-4 py-3 text-black">Name</th>
          <th className="px-4 py-3 text-black">Email</th>
          <th className="px-4 py-3 text-black">Status</th>
          <th className="px-4 py-3 text-black">Created</th>
        </tr>
      </thead>

      <tbody>
        {items.map((item) => (
          <tr key={item.id} className="border-b border-black last:border-0">
            <td className="px-4 py-3 font-semibold text-black">{item.name}</td>

            <td className="px-4 py-3 text-black">{item.email}</td>

            <td className="px-4 py-3">
              <StatusBadge status={item.status} />
            </td>

            <td className="px-4 py-3 text-black">
              {formatCreatedAt(item.createdAt)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function AuditTable({ items }: { readonly items: OwnershipAuditRequest[] }) {
  if (items.length === 0) {
    return (
      <EmptyState message="No Ownership Audit records match the filters." />
    );
  }

  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-black">
          <th className="px-4 py-3 text-black">Visitor</th>
          <th className="px-4 py-3 text-black">Score</th>
          <th className="px-4 py-3 text-black">Category</th>
          <th className="px-4 py-3 text-black">Created</th>
        </tr>
      </thead>

      <tbody>
        {items.map((item) => (
          <tr key={item.id} className="border-b border-black last:border-0">
            <td className="px-4 py-3">
              <p className="font-semibold text-black">
                {item.fullName || "Anonymous"}
              </p>

              <p className="text-xs text-black">
                {item.visitorEmail ?? "No email"}
              </p>
            </td>

            <td className="px-4 py-3 font-semibold text-black">{item.score}</td>

            <td className="px-4 py-3 text-black">{item.category}</td>

            <td className="px-4 py-3 text-black">
              {formatCreatedAt(item.createdAt)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ToolkitTable({ items }: { readonly items: OwnershipToolkitAccess[] }) {
  if (items.length === 0) {
    return (
      <EmptyState message="No Ownership Toolkit records match the filters." />
    );
  }

  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-black">
          <th className="px-4 py-3 text-black">Visitor</th>
          <th className="px-4 py-3 text-black">Email</th>
          <th className="px-4 py-3 text-black">Status</th>
          <th className="px-4 py-3 text-black">Created</th>
        </tr>
      </thead>

      <tbody>
        {items.map((item) => (
          <tr key={item.id} className="border-b border-black last:border-0">
            <td className="px-4 py-3 font-semibold text-black">
              {item.fullName}
            </td>

            <td className="px-4 py-3 text-black">{item.visitorEmail}</td>

            <td className="px-4 py-3">
              <StatusBadge status="accessed" />
            </td>

            <td className="px-4 py-3 text-black">
              {formatCreatedAt(item.createdAt)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TableContainer({ children }: { readonly children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-black bg-white">
      {children}
    </div>
  );
}

function TableSection({
  error,
  loading,
  children,
}: {
  readonly error: string | null;
  readonly loading: boolean;
  readonly children: React.ReactNode;
}) {
  if (error) {
    return <ErrorState message={error} />;
  }

  if (loading) {
    return <LoadingState />;
  }

  return <TableContainer>{children}</TableContainer>;
}

function filterAudits(
  items: OwnershipAuditRequest[],
  filters: FilterState,
): OwnershipAuditRequest[] {
  if (filters.service !== "all" && filters.service !== "ownership-audit") {
    return [];
  }

  const query = filters.search.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (filters.status !== "all" && filters.status !== "submitted") {
      return false;
    }

    return matchesQuery(
      [
        item.fullName,
        item.visitorEmail ?? "",
        item.category,
        String(item.score),
      ],
      query,
    );
  });

  return sortByDate(filtered, filters.sort, (item) => item.fullName);
}

function filterLearningCircle(
  items: OwnershipLearningCircleRequest[],
  filters: FilterState,
): OwnershipLearningCircleRequest[] {
  if (
    filters.service !== "all" &&
    filters.service !== "ownership-learning-circle"
  ) {
    return [];
  }

  const query = filters.search.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (filters.status !== "all" && item.status !== filters.status) {
      return false;
    }

    return matchesQuery([item.name, item.email, item.status], query);
  });

  return sortByDate(filtered, filters.sort, (item) => item.name);
}

function filterToolkit(
  items: OwnershipToolkitAccess[],
  filters: FilterState,
): OwnershipToolkitAccess[] {
  if (filters.service !== "all" && filters.service !== "ownership-toolkit") {
    return [];
  }

  const query = filters.search.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (filters.status !== "all" && filters.status !== "accessed") {
      return false;
    }

    return matchesQuery([item.fullName, item.visitorEmail], query);
  });

  return sortByDate(filtered, filters.sort, (item) => item.fullName);
}

function getPageTitle(service: QuickWinsService | "all"): string {
  switch (service) {
    case "ownership-learning-circle":
      return "Learning Circle";
    case "ownership-audit":
      return "Ownership Audit";
    case "ownership-toolkit":
      return "Ownership Toolkit";
    default:
      return "All Quick Wins";
  }
}

function ServiceTables({
  service,
  learningCircle,
  audits,
  toolkit,
  learningError,
  auditError,
  toolkitError,
  learningLoading,
  auditLoading,
  toolkitLoading,
}: {
  readonly service: QuickWinsService | "all";
  readonly learningCircle: OwnershipLearningCircleRequest[];
  readonly audits: OwnershipAuditRequest[];
  readonly toolkit: OwnershipToolkitAccess[];
  readonly learningError: string | null;
  readonly auditError: string | null;
  readonly toolkitError: string | null;
  readonly learningLoading: boolean;
  readonly auditLoading: boolean;
  readonly toolkitLoading: boolean;
}) {
  const showLearning =
    service === "all" || service === "ownership-learning-circle";
  const showAudit = service === "all" || service === "ownership-audit";
  const showToolkit = service === "all" || service === "ownership-toolkit";

  return (
    <>
      {showLearning ? (
        <section>
          <TableSection error={learningError} loading={learningLoading}>
            <LearningCircleTable items={learningCircle} />
          </TableSection>
        </section>
      ) : null}

      {showAudit ? (
        <section>
          <TableSection error={auditError} loading={auditLoading}>
            <AuditTable items={audits} />
          </TableSection>
        </section>
      ) : null}

      {showToolkit ? (
        <section>
          <TableSection error={toolkitError} loading={toolkitLoading}>
            <ToolkitTable items={toolkit} />
          </TableSection>
        </section>
      ) : null}
    </>
  );
}

export default function QuickWinsPage() {
  const [audits, setAudits] = useState<OwnershipAuditRequest[]>([]);
  const [learningCircle, setLearningCircle] = useState<
    OwnershipLearningCircleRequest[]
  >([]);
  const [toolkit, setToolkit] = useState<OwnershipToolkitAccess[]>([]);

  const [auditLoading, setAuditLoading] = useState(true);
  const [learningLoading, setLearningLoading] = useState(true);
  const [toolkitLoading, setToolkitLoading] = useState(true);

  const [auditError, setAuditError] = useState<string | null>(null);
  const [learningError, setLearningError] = useState<string | null>(null);
  const [toolkitError, setToolkitError] = useState<string | null>(null);

  const [selectedService, setSelectedService] = useState<QuickWinsService>(
    "ownership-learning-circle",
  );

  const [filters, setFilters] = useState<FilterState>({
    search: "",
    status: "all",
    service: "all",
    sort: "newest",
  });

  useEffect(() => {
    let cancelled = false;

    void fetchOwnershipAuditRequests().then((result) => {
      if (cancelled) {
        return;
      }

      setAudits(result.data);
      setAuditError(result.error);
      setAuditLoading(false);
    });

    void fetchOwnershipLearningCircleRequests().then((result) => {
      if (cancelled) {
        return;
      }

      setLearningCircle(result.data);
      setLearningError(result.error);
      setLearningLoading(false);
    });

    void fetchOwnershipToolkitAccesses().then((result) => {
      if (cancelled) {
        return;
      }

      setToolkit(result.data);
      setToolkitError(result.error);
      setToolkitLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const statuses = useMemo(() => {
    const values = new Set<string>();

    for (const item of learningCircle) {
      if (item.status) {
        values.add(item.status);
      }
    }

    if (audits.length > 0) {
      values.add("submitted");
    }

    if (toolkit.length > 0) {
      values.add("accessed");
    }

    return Array.from(values).sort((first, second) =>
      compareNames(first, second),
    );
  }, [audits, learningCircle, toolkit]);

  const filteredAudits = useMemo(
    () => filterAudits(audits, filters),
    [audits, filters],
  );

  const filteredLearning = useMemo(
    () => filterLearningCircle(learningCircle, filters),
    [learningCircle, filters],
  );

  const filteredToolkit = useMemo(
    () => filterToolkit(toolkit, filters),
    [toolkit, filters],
  );

  const visibleCount = useMemo(() => {
    switch (filters.service) {
      case "ownership-audit":
        return filteredAudits.length;
      case "ownership-learning-circle":
        return filteredLearning.length;
      case "ownership-toolkit":
        return filteredToolkit.length;
      default:
        return (
          filteredAudits.length +
          filteredLearning.length +
          filteredToolkit.length
        );
    }
  }, [
    filteredAudits.length,
    filteredLearning.length,
    filteredToolkit.length,
    filters.service,
  ]);

  const updateFilters = (updates: Partial<FilterState>) => {
    setFilters((current) => ({
      ...current,
      ...updates,
    }));
  };

  const handleServiceChange = (value: QuickWinsService | "all") => {
    updateFilters({ service: value });

    if (value !== "all") {
      setSelectedService(value);
    }
  };

  const clearFilters = () => {
    setFilters({
      search: "",
      status: "all",
      service: "all",
      sort: "newest",
    });
  };

  const pageTitle = getPageTitle(filters.service);

  return (
    <section
      className="space-y-6"
      style={{ fontFamily: "var(--font-dashboard)" }}
    >
      <header>
        <h1 className="text-2xl font-bold text-black">Get Quick Wins</h1>

        <p className="mt-1 text-sm text-black">
          Ownership Audit, Learning Circle and Ownership Toolkit.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <ServiceCard
          label="Learning Circle"
          value={learningCircle.length}
          description="Real learning circle requests"
          active={selectedService === "ownership-learning-circle"}
          loading={learningLoading}
          onClick={() => {
            setSelectedService("ownership-learning-circle");
            updateFilters({
              service: "ownership-learning-circle",
              status: "all",
            });
          }}
        />

        <ServiceCard
          label="Ownership Audit"
          value={audits.length}
          description="Real audit submissions"
          active={selectedService === "ownership-audit"}
          loading={auditLoading}
          onClick={() => {
            setSelectedService("ownership-audit");
            updateFilters({
              service: "ownership-audit",
              status: "all",
            });
          }}
        />

        <ServiceCard
          label="Ownership Toolkit"
          value={toolkit.length}
          description="Real toolkit accesses"
          active={selectedService === "ownership-toolkit"}
          loading={toolkitLoading}
          onClick={() => {
            setSelectedService("ownership-toolkit");
            updateFilters({
              service: "ownership-toolkit",
              status: "all",
            });
          }}
        />
      </div>

      <Filters
        filters={filters}
        statuses={statuses}
        onSearch={(value) => {
          updateFilters({ search: value });
        }}
        onStatus={(value) => {
          updateFilters({ status: value });
        }}
        onService={handleServiceChange}
        onSort={(value) => {
          updateFilters({ sort: value });
        }}
        onClear={clearFilters}
      />

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-black">{pageTitle}</h2>

        <span className="text-sm text-black">
          {formatNumber(visibleCount)} record
          {visibleCount === 1 ? "" : "s"}
        </span>
      </div>

      <ServiceTables
        service={filters.service}
        learningCircle={filteredLearning}
        audits={filteredAudits}
        toolkit={filteredToolkit}
        learningError={learningError}
        auditError={auditError}
        toolkitError={toolkitError}
        learningLoading={learningLoading}
        auditLoading={auditLoading}
        toolkitLoading={toolkitLoading}
      />
    </section>
  );
}
