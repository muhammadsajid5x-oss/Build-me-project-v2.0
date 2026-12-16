import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  isDashboardFeatureEnabled,
  type DashboardFeature,
} from "../config/dashboardFeatures";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import {
  fetchAdminLeads,
  formatLeadDate,
  formatLeadStatus,
  type AdminLead,
} from "../services/adminLeads";
import {
  fetchAdminOverview,
  type AdminOverview,
} from "../services/adminOverview";
import {
  fetchAdminUsers,
  type AdminUser,
  type AdminUserSummary,
} from "../services/adminUsers";
import { apiClient } from "../services/apiClient";
import { type Booking, fetchBookings } from "../services/bookings";
import {
  fetchFeedback,
  getFeedbackTypeLabel,
  type FeedbackRecord,
} from "../services/feedback";
import {
  fetchOwnershipAuditRequests,
  fetchOwnershipLearningCircleRequests,
  fetchOwnershipToolkitAccesses,
  formatCreatedAt,
  type OwnershipAuditRequest,
  type OwnershipLearningCircleRequest,
  type OwnershipToolkitAccess,
} from "../services/requests";
import {
  fetchTalkToUsRequests,
  getTalkToUsStatusLabel,
  type TalkToUsRecord,
} from "../services/talkToUs";

type AnalyticsSummary = {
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

type DashboardData = {
  leads: AdminLead[];
  bookings: Booking[];
  feedback: FeedbackRecord[];
  talkToUs: TalkToUsRecord[];
  ownershipAudits: OwnershipAuditRequest[];
  ownershipToolkit: OwnershipToolkitAccess[];
  ownershipLearningCircle: OwnershipLearningCircleRequest[];
  analytics: AnalyticsSummary;
  users: AdminUser[];
  userSummary: AdminUserSummary;
};

type DashboardSection =
  | "quick-wins"
  | "leads"
  | "bookings"
  | "feedback"
  | "talk-to-us"
  | "analytics"
  | "users";

type QuickWinsService =
  | "ownership-audit"
  | "ownership-learning-circle"
  | "ownership-toolkit";

type SortDirection = "newest" | "oldest" | "name";

type AnalyticsSort = "newest" | "oldest" | "name";

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

function getCompletedCount(summary: AnalyticsSummary): number {
  return Object.entries(summary.eventCounts).reduce((total, [name, count]) => {
    if (name.endsWith(".completed")) {
      return total + count;
    }

    return total;
  }, 0);
}

function getAbandonedCount(summary: AnalyticsSummary): number {
  return Object.entries(summary.eventCounts).reduce((total, [name, count]) => {
    if (name.endsWith(".abandoned")) {
      return total + count;
    }

    return total;
  }, 0);
}

function formatEventName(name: string): string {
  return name
    .replaceAll(".", " ")
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatStatus(status: string): string {
  return status
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function getDateValue(value: string): number {
  const date = new Date(value).getTime();

  return Number.isNaN(date) ? 0 : date;
}

function SummaryCard({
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
      className={`block w-full rounded-xl border p-5 text-left transition focus:outline-none focus:ring-2 focus:ring-blue-700 ${
        active
          ? "border-black bg-blue-100"
          : "border-black bg-white hover:border-blue-700 hover:bg-blue-100"
      }`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-black">
        {label}
      </p>

      <p className="mt-2 text-3xl font-bold text-black">{value}</p>

      <p className="mt-1 text-sm text-black">{description}</p>

      <p className="mt-4 text-xs font-semibold text-blue-700">
        {active ? "Showing data" : "View data →"}
      </p>
    </button>
  );
}

function SectionHeader({
  title,
  description,
  href,
}: {
  readonly title: string;
  readonly description: string;
  readonly href: string;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold text-black">{title}</h2>

        <p className="mt-1 text-sm text-black">{description}</p>
      </div>

      <Link
        to={href}
        className="text-sm font-semibold text-blue-700 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
      >
        View all →
      </Link>
    </div>
  );
}

function StatusBadge({ status }: { readonly status: string }) {
  return (
    <span className="inline-flex rounded-full bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white">
      {formatStatus(status)}
    </span>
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
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-black">
        {label}
      </span>

      <input
        type="search"
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        placeholder={placeholder}
        className="w-full rounded-lg border border-black bg-white px-3 py-2 text-sm text-black placeholder:text-black focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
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
  readonly options: Array<{ value: string; label: string }>;
  readonly onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-black">
        {label}
      </span>

      <select
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="w-full rounded-lg border border-black bg-white px-3 py-2 text-sm text-black focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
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

function FilterBar({
  children,
  onClear,
}: {
  readonly children: React.ReactNode;
  readonly onClear: () => void;
}) {
  return (
    <div className="mb-5 rounded-xl border border-black bg-blue-100 p-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        {children}
      </div>

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={onClear}
          className="rounded-lg border border-black px-3 py-1.5 text-xs font-semibold text-black transition hover:border-blue-700 hover:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
        >
          Clear filters
        </button>
      </div>
    </div>
  );
}

function QuickWinsAuditTable({
  records,
}: {
  readonly records: OwnershipAuditRequest[];
}) {
  if (records.length === 0) {
    return (
      <EmptyState message="No Ownership Audit records match the filters." />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-black bg-white">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Ownership Audit records</caption>

        <thead>
          <tr className="border-b border-black">
            <th className="px-4 py-3 font-semibold text-black">Visitor</th>
            <th className="px-4 py-3 font-semibold text-black">Score</th>
            <th className="px-4 py-3 font-semibold text-black">Category</th>
            <th className="px-4 py-3 font-semibold text-black">Status</th>
            <th className="px-4 py-3 font-semibold text-black">Created</th>
          </tr>
        </thead>

        <tbody>
          {records.map((request) => (
            <tr
              key={request.id}
              className="border-b border-black last:border-b-0 hover:bg-blue-100"
            >
              <td className="px-4 py-3">
                <p className="font-semibold text-black">
                  {request.fullName || "Anonymous"}
                </p>

                <p className="mt-1 text-xs text-black">
                  {request.visitorEmail ?? "No email"}
                </p>
              </td>

              <td className="px-4 py-3 font-semibold text-black">
                {request.score}
              </td>

              <td className="px-4 py-3 text-black">{request.category}</td>

              <td className="px-4 py-3">
                <StatusBadge status="submitted" />
              </td>

              <td className="whitespace-nowrap px-4 py-3 text-black">
                {formatCreatedAt(request.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function QuickWinsLearningCircleTable({
  records,
}: {
  readonly records: OwnershipLearningCircleRequest[];
}) {
  if (records.length === 0) {
    return (
      <EmptyState message="No Learning Circle records match the filters." />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-black bg-white">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Ownership Learning Circle records</caption>

        <thead>
          <tr className="border-b border-black">
            <th className="px-4 py-3 font-semibold text-black">Name</th>
            <th className="px-4 py-3 font-semibold text-black">Email</th>
            <th className="px-4 py-3 font-semibold text-black">Service</th>
            <th className="px-4 py-3 font-semibold text-black">Status</th>
            <th className="px-4 py-3 font-semibold text-black">Created</th>
          </tr>
        </thead>

        <tbody>
          {records.map((request) => (
            <tr
              key={request.id}
              className="border-b border-black last:border-b-0 hover:bg-blue-100"
            >
              <td className="px-4 py-3 font-semibold text-black">
                {request.name}
              </td>

              <td className="px-4 py-3 text-black">{request.email}</td>

              <td className="px-4 py-3 text-black">
                Ownership Learning Circle
              </td>

              <td className="px-4 py-3">
                <StatusBadge status={request.status} />
              </td>

              <td className="whitespace-nowrap px-4 py-3 text-black">
                {formatCreatedAt(request.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function QuickWinsToolkitTable({
  records,
}: {
  readonly records: OwnershipToolkitAccess[];
}) {
  if (records.length === 0) {
    return (
      <EmptyState message="No Ownership Toolkit records match the filters." />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-black bg-white">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Ownership Toolkit access records</caption>

        <thead>
          <tr className="border-b border-black">
            <th className="px-4 py-3 font-semibold text-black">Visitor</th>
            <th className="px-4 py-3 font-semibold text-black">Email</th>
            <th className="px-4 py-3 font-semibold text-black">Service</th>
            <th className="px-4 py-3 font-semibold text-black">Status</th>
            <th className="px-4 py-3 font-semibold text-black">Access Date</th>
          </tr>
        </thead>

        <tbody>
          {records.map((access) => (
            <tr
              key={access.id}
              className="border-b border-black last:border-b-0 hover:bg-blue-100"
            >
              <td className="px-4 py-3 font-semibold text-black">
                {access.fullName}
              </td>

              <td className="px-4 py-3 text-black">{access.visitorEmail}</td>

              <td className="px-4 py-3 text-black">Ownership Toolkit</td>

              <td className="px-4 py-3">
                <StatusBadge status="accessed" />
              </td>

              <td className="whitespace-nowrap px-4 py-3 text-black">
                {formatCreatedAt(access.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function QuickWinsOverview({
  audits,
  toolkit,
  learningCircle,
}: {
  readonly audits: OwnershipAuditRequest[];
  readonly toolkit: OwnershipToolkitAccess[];
  readonly learningCircle: OwnershipLearningCircleRequest[];
}) {
  const [selectedService, setSelectedService] =
    useState<QuickWinsService>("ownership-audit");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [serviceFilter, setServiceFilter] = useState<QuickWinsService | "all">(
    "all",
  );
  const [sort, setSort] = useState<SortDirection>("newest");

  const activeService =
    serviceFilter === "all" ? selectedService : serviceFilter;

  const resetFilters = () => {
    setSearch("");
    setStatus("all");
    setServiceFilter("all");
    setSort("newest");
  };

  const serviceCards = [
    {
      id: "ownership-audit" as const,
      label: "Ownership Audit",
      value: audits.length,
      description: "Real audit submissions",
    },
    {
      id: "ownership-learning-circle" as const,
      label: "Learning Circle",
      value: learningCircle.length,
      description: "Real learning circle requests",
    },
    {
      id: "ownership-toolkit" as const,
      label: "Ownership Toolkit",
      value: toolkit.length,
      description: "Real toolkit accesses",
    },
  ];

  const statuses = getQuickWinsStatuses(activeService, learningCircle);

  const filteredAudits = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return audits
      .filter((request) => {
        if (status !== "all" && status !== "submitted") {
          return false;
        }

        return (
          !normalizedSearch ||
          [
            request.fullName,
            request.visitorEmail ?? "",
            request.category,
            String(request.score),
          ]
            .join(" ")
            .toLowerCase()
            .includes(normalizedSearch)
        );
      })
      .sort((first, second) => {
        if (sort === "name") {
          return first.fullName.localeCompare(second.fullName);
        }

        const firstDate = getDateValue(first.createdAt);
        const secondDate = getDateValue(second.createdAt);

        return sort === "newest"
          ? secondDate - firstDate
          : firstDate - secondDate;
      });
  }, [audits, search, sort, status]);

  const filteredLearningCircle = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return learningCircle
      .filter((request) => {
        if (status !== "all" && request.status !== status) {
          return false;
        }

        return (
          !normalizedSearch ||
          [request.name, request.email, request.status]
            .join(" ")
            .toLowerCase()
            .includes(normalizedSearch)
        );
      })
      .sort((first, second) => {
        if (sort === "name") {
          return first.name.localeCompare(second.name);
        }

        const firstDate = getDateValue(first.createdAt);
        const secondDate = getDateValue(second.createdAt);

        return sort === "newest"
          ? secondDate - firstDate
          : firstDate - secondDate;
      });
  }, [learningCircle, search, sort, status]);

  const filteredToolkit = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return toolkit
      .filter((access) => {
        if (status !== "all" && status !== "accessed") {
          return false;
        }

        return (
          !normalizedSearch ||
          [access.fullName, access.visitorEmail]
            .join(" ")
            .toLowerCase()
            .includes(normalizedSearch)
        );
      })
      .sort((first, second) => {
        if (sort === "name") {
          return first.fullName.localeCompare(second.fullName);
        }

        const firstDate = getDateValue(first.createdAt);
        const secondDate = getDateValue(second.createdAt);

        return sort === "newest"
          ? secondDate - firstDate
          : firstDate - secondDate;
      });
  }, [toolkit, search, sort, status]);

  return (
    <section>
      <SectionHeader
        title="Get Quick Wins"
        description="Real visitor requests and access records for Technology Ownership Quick Wins."
        href="/requests"
      />

      <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        {serviceCards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => {
              setSelectedService(card.id);
              setServiceFilter(card.id);
              setStatus("all");
              setSearch("");
              setSort("newest");
            }}
            className={`rounded-xl border p-5 text-left transition focus:outline-none focus:ring-2 focus:ring-blue-700 ${
              selectedService === card.id
                ? "border-black bg-blue-100"
                : "border-black bg-white hover:border-blue-700"
            }`}
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-black">
              {card.label}
            </p>

            <p className="mt-2 text-3xl font-bold text-black">
              {formatNumber(card.value)}
            </p>

            <p className="mt-1 text-sm text-black">{card.description}</p>

            <p className="mt-4 text-xs font-semibold text-blue-700">
              {selectedService === card.id
                ? "Showing records"
                : "View records →"}
            </p>
          </button>
        ))}
      </div>

      <FilterBar onClear={resetFilters}>
        <FilterInput
          label="Search"
          value={search}
          placeholder="Search name or email..."
          onChange={setSearch}
        />

        <FilterSelect
          label="Status"
          value={status}
          options={[
            { value: "all", label: "All Statuses" },
            ...statuses.map((item) => ({
              value: item,
              label: formatStatus(item),
            })),
          ]}
          onChange={setStatus}
        />

        <FilterSelect
          label="Service"
          value={serviceFilter}
          options={[
            { value: "all", label: "All Quick Wins" },
            {
              value: "ownership-audit",
              label: "Ownership Audit",
            },
            {
              value: "ownership-learning-circle",
              label: "Ownership Learning Circle",
            },
            {
              value: "ownership-toolkit",
              label: "Ownership Toolkit",
            },
          ]}
          onChange={(value) => {
            const nextValue = value as QuickWinsService | "all";

            setServiceFilter(nextValue);

            if (nextValue !== "all") {
              setSelectedService(nextValue);
            }

            setStatus("all");
          }}
        />

        <FilterSelect
          label="Sort"
          value={sort}
          options={[
            { value: "newest", label: "Newest First" },
            { value: "oldest", label: "Oldest First" },
            { value: "name", label: "Name A–Z" },
          ]}
          onChange={(value) => {
            setSort(value as SortDirection);
          }}
        />
      </FilterBar>

      {renderQuickWinsRecords(
        activeService,
        filteredAudits,
        filteredLearningCircle,
        filteredToolkit,
      )}
    </section>
  );
}

function getQuickWinsStatuses(
  activeService: QuickWinsService,
  learningCircle: OwnershipLearningCircleRequest[],
): string[] {
  if (activeService === "ownership-audit") {
    return ["submitted"];
  }

  if (activeService === "ownership-toolkit") {
    return ["accessed"];
  }

  return Array.from(
    new Set(learningCircle.map((request) => request.status).filter(Boolean)),
  );
}

function renderQuickWinsRecords(
  activeService: QuickWinsService,
  audits: OwnershipAuditRequest[],
  learningCircle: OwnershipLearningCircleRequest[],
  toolkit: OwnershipToolkitAccess[],
) {
  switch (activeService) {
    case "ownership-audit":
      return <QuickWinsAuditTable records={audits} />;

    case "ownership-learning-circle":
      return <QuickWinsLearningCircleTable records={learningCircle} />;

    case "ownership-toolkit":
      return <QuickWinsToolkitTable records={toolkit} />;

    default:
      return null;
  }
}

function LeadsOverview({ leads }: { readonly leads: AdminLead[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<SortDirection>("newest");

  const resetFilters = () => {
    setSearch("");
    setStatus("all");
    setSort("newest");
  };

  const filteredLeads = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return leads
      .filter((lead) => {
        if (status !== "all" && lead.status !== status) {
          return false;
        }

        return (
          !normalizedSearch ||
          [lead.name, lead.email, lead.source, lead.status]
            .join(" ")
            .toLowerCase()
            .includes(normalizedSearch)
        );
      })
      .sort((first, second) => {
        if (sort === "name") {
          return first.name.localeCompare(second.name);
        }

        const firstDate = getDateValue(first.createdAt);
        const secondDate = getDateValue(second.createdAt);

        return sort === "newest"
          ? secondDate - firstDate
          : firstDate - secondDate;
      });
  }, [leads, search, sort, status]);

  const statuses = Array.from(new Set(leads.map((lead) => lead.status)));

  return (
    <section>
      <SectionHeader
        title="Leads"
        description="Captured leads with search, filtering and sorting."
        href="/leads"
      />

      <FilterBar onClear={resetFilters}>
        <FilterInput
          label="Search"
          value={search}
          placeholder="Search name, email or source..."
          onChange={setSearch}
        />

        <FilterSelect
          label="Status"
          value={status}
          options={[
            { value: "all", label: "All Statuses" },
            ...statuses.map((item) => ({
              value: item,
              label: formatLeadStatus(item),
            })),
          ]}
          onChange={setStatus}
        />

        <FilterSelect
          label="Sort"
          value={sort}
          options={[
            { value: "newest", label: "Newest First" },
            { value: "oldest", label: "Oldest First" },
            { value: "name", label: "Name A–Z" },
          ]}
          onChange={(value) => {
            setSort(value as SortDirection);
          }}
        />
      </FilterBar>

      {filteredLeads.length === 0 ? (
        <EmptyState message="No leads match the selected filters." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-black bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Filtered leads</caption>

            <thead>
              <tr className="border-b border-black">
                <th className="px-4 py-3 font-semibold text-black">Name</th>
                <th className="px-4 py-3 font-semibold text-black">Source</th>
                <th className="px-4 py-3 font-semibold text-black">Status</th>
                <th className="px-4 py-3 font-semibold text-black">Created</th>
              </tr>
            </thead>

            <tbody>
              {filteredLeads.map((lead) => (
                <tr
                  key={lead.id}
                  className="border-b border-black last:border-b-0 hover:bg-blue-100"
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-black">{lead.name}</p>
                    <p className="mt-1 text-xs text-black">{lead.email}</p>
                  </td>

                  <td className="px-4 py-3 text-black">{lead.source}</td>

                  <td className="px-4 py-3">
                    <StatusBadge status={formatLeadStatus(lead.status)} />
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-black">
                    {formatLeadDate(lead.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function BookingsOverview({ bookings }: { readonly bookings: Booking[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [service, setService] = useState("all");
  const [sort, setSort] = useState<SortDirection>("newest");

  const resetFilters = () => {
    setSearch("");
    setStatus("all");
    setService("all");
    setSort("newest");
  };

  const services = Array.from(
    new Set(bookings.map((booking) => booking.service)),
  );

  const filteredBookings = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return bookings
      .filter((booking) => {
        if (status !== "all" && booking.status !== status) {
          return false;
        }

        if (service !== "all" && booking.service !== service) {
          return false;
        }

        return (
          !normalizedSearch ||
          [booking.planName, booking.service, booking.currency, booking.status]
            .join(" ")
            .toLowerCase()
            .includes(normalizedSearch)
        );
      })
      .sort((first, second) => {
        if (sort === "name") {
          return first.planName.localeCompare(second.planName);
        }

        const firstDate = getDateValue(first.createdAt);
        const secondDate = getDateValue(second.createdAt);

        return sort === "newest"
          ? secondDate - firstDate
          : firstDate - secondDate;
      });
  }, [bookings, search, service, sort, status]);

  return (
    <section>
      <SectionHeader
        title="Bookings"
        description="Service bookings with search, filters and sorting."
        href="/bookings"
      />

      <FilterBar onClear={resetFilters}>
        <FilterInput
          label="Search"
          value={search}
          placeholder="Search plan or service..."
          onChange={setSearch}
        />

        <FilterSelect
          label="Status"
          value={status}
          options={[
            { value: "all", label: "All Statuses" },
            { value: "pending_payment", label: "Pending Payment" },
            { value: "paid", label: "Paid" },
            { value: "cancelled", label: "Cancelled" },
          ]}
          onChange={setStatus}
        />

        <FilterSelect
          label="Service"
          value={service}
          options={[
            { value: "all", label: "All Services" },
            ...services.map((item) => ({
              value: item,
              label: formatEventName(item),
            })),
          ]}
          onChange={setService}
        />

        <FilterSelect
          label="Sort"
          value={sort}
          options={[
            { value: "newest", label: "Newest First" },
            { value: "oldest", label: "Oldest First" },
            { value: "name", label: "Plan A–Z" },
          ]}
          onChange={(value) => {
            setSort(value as SortDirection);
          }}
        />
      </FilterBar>

      {filteredBookings.length === 0 ? (
        <EmptyState message="No bookings match the selected filters." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-black bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Filtered bookings</caption>

            <thead>
              <tr className="border-b border-black">
                <th className="px-4 py-3 font-semibold text-black">Plan</th>
                <th className="px-4 py-3 font-semibold text-black">Service</th>
                <th className="px-4 py-3 font-semibold text-black">Price</th>
                <th className="px-4 py-3 font-semibold text-black">Status</th>
                <th className="px-4 py-3 font-semibold text-black">Created</th>
              </tr>
            </thead>

            <tbody>
              {filteredBookings.map((booking) => (
                <tr
                  key={booking.id}
                  className="border-b border-black last:border-b-0 hover:bg-blue-100"
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-black">
                      {booking.planName}
                    </p>
                  </td>

                  <td className="px-4 py-3 text-black">
                    {formatEventName(booking.service)}
                  </td>

                  <td className="px-4 py-3 font-semibold text-black">
                    {formatCurrency(booking.price, booking.currency)}
                  </td>

                  <td className="px-4 py-3">
                    <StatusBadge status={booking.status} />
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-black">
                    {booking.createdAt
                      ? new Date(booking.createdAt).toLocaleDateString("en-GB")
                      : "Unknown date"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function FeedbackOverview({
  feedback,
}: {
  readonly feedback: FeedbackRecord[];
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [rating, setRating] = useState("all");
  const [sort, setSort] = useState<SortDirection>("newest");

  const resetFilters = () => {
    setSearch("");
    setStatus("all");
    setType("all");
    setRating("all");
    setSort("newest");
  };

  const types = Array.from(new Set(feedback.map((item) => item.type)));

  const filteredFeedback = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return feedback
      .filter((item) => {
        if (status !== "all" && item.status !== status) {
          return false;
        }

        if (type !== "all" && item.type !== type) {
          return false;
        }

        if (rating !== "all") {
          if (item.rating === null || String(item.rating) !== rating) {
            return false;
          }
        }

        return (
          !normalizedSearch ||
          [item.name, item.title ?? "", item.content]
            .join(" ")
            .toLowerCase()
            .includes(normalizedSearch)
        );
      })
      .sort((first, second) => {
        if (sort === "name") {
          return first.name.localeCompare(second.name);
        }

        if (sort === "newest") {
          return second.id.localeCompare(first.id);
        }

        return first.id.localeCompare(second.id);
      });
  }, [feedback, rating, search, sort, status, type]);

  return (
    <section>
      <SectionHeader
        title="Feedback"
        description="Visitor feedback with moderation, search, filters and sorting."
        href="/feedback"
      />

      <FilterBar onClear={resetFilters}>
        <FilterInput
          label="Search"
          value={search}
          placeholder="Search reviewer or feedback..."
          onChange={setSearch}
        />

        <FilterSelect
          label="Status"
          value={status}
          options={[
            { value: "all", label: "All Statuses" },
            { value: "pending", label: "Pending" },
            { value: "approved", label: "Approved" },
            { value: "rejected", label: "Rejected" },
          ]}
          onChange={setStatus}
        />

        <FilterSelect
          label="Type"
          value={type}
          options={[
            { value: "all", label: "All Types" },
            ...types.map((item) => ({
              value: item,
              label: getFeedbackTypeLabel(item),
            })),
          ]}
          onChange={setType}
        />

        <FilterSelect
          label="Rating"
          value={rating}
          options={[
            { value: "all", label: "All Ratings" },
            { value: "5", label: "5 Stars" },
            { value: "4", label: "4 Stars" },
            { value: "3", label: "3 Stars" },
            { value: "2", label: "2 Stars" },
            { value: "1", label: "1 Star" },
          ]}
          onChange={setRating}
        />

        <FilterSelect
          label="Sort"
          value={sort}
          options={[
            { value: "newest", label: "Newest First" },
            { value: "oldest", label: "Oldest First" },
            { value: "name", label: "Name A–Z" },
          ]}
          onChange={(value) => {
            setSort(value as SortDirection);
          }}
        />
      </FilterBar>

      {filteredFeedback.length === 0 ? (
        <EmptyState message="No feedback matches the selected filters." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-black bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Filtered feedback</caption>

            <thead>
              <tr className="border-b border-black">
                <th className="px-4 py-3 font-semibold text-black">Reviewer</th>
                <th className="px-4 py-3 font-semibold text-black">Type</th>
                <th className="px-4 py-3 font-semibold text-black">Rating</th>
                <th className="px-4 py-3 font-semibold text-black">Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredFeedback.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-black last:border-b-0 hover:bg-blue-100"
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-black">{item.name}</p>

                    <p className="mt-1 max-w-md truncate text-xs text-black">
                      {item.title || item.content}
                    </p>
                  </td>

                  <td className="px-4 py-3 text-black">
                    {getFeedbackTypeLabel(item.type)}
                  </td>

                  <td className="px-4 py-3 text-black">
                    {item.rating !== null ? `${item.rating}/5` : "—"}
                  </td>

                  <td className="px-4 py-3">
                    <StatusBadge status={item.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function TalkToUsOverview({
  requests,
}: {
  readonly requests: TalkToUsRecord[];
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [channel, setChannel] = useState("all");
  const [context, setContext] = useState("all");
  const [sort, setSort] = useState<SortDirection>("newest");

  const resetFilters = () => {
    setSearch("");
    setStatus("all");
    setChannel("all");
    setContext("all");
    setSort("newest");
  };

  const channels = Array.from(
    new Set(requests.map((request) => request.channel)),
  );

  const contexts = Array.from(
    new Set(requests.map((request) => request.serviceContext)),
  );

  const filteredRequests = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return requests
      .filter((request) => {
        if (status !== "all" && request.status !== status) {
          return false;
        }

        if (channel !== "all" && request.channel !== channel) {
          return false;
        }

        if (context !== "all" && request.serviceContext !== context) {
          return false;
        }

        return (
          !normalizedSearch ||
          [request.name, request.email, request.channel, request.serviceContext]
            .join(" ")
            .toLowerCase()
            .includes(normalizedSearch)
        );
      })
      .sort((first, second) => {
        if (sort === "name") {
          return first.name.localeCompare(second.name);
        }

        const firstDate = getDateValue(first.createdAt);
        const secondDate = getDateValue(second.createdAt);

        return sort === "newest"
          ? secondDate - firstDate
          : firstDate - secondDate;
      });
  }, [channel, context, requests, search, sort, status]);

  return (
    <section>
      <SectionHeader
        title="Talk To Us"
        description="Visitor contact requests with search, filters and sorting."
        href="/talk-to-us"
      />

      <FilterBar onClear={resetFilters}>
        <FilterInput
          label="Search"
          value={search}
          placeholder="Search name or email..."
          onChange={setSearch}
        />

        <FilterSelect
          label="Status"
          value={status}
          options={[
            { value: "all", label: "All Statuses" },
            { value: "pending", label: "Pending" },
            { value: "completed", label: "Completed" },
            { value: "failed", label: "Failed" },
          ]}
          onChange={setStatus}
        />

        <FilterSelect
          label="Channel"
          value={channel}
          options={[
            { value: "all", label: "All Channels" },
            ...channels.map((item) => ({
              value: item,
              label: formatStatus(item),
            })),
          ]}
          onChange={setChannel}
        />

        <FilterSelect
          label="Context"
          value={context}
          options={[
            { value: "all", label: "All Contexts" },
            ...contexts.map((item) => ({
              value: item,
              label: formatEventName(item),
            })),
          ]}
          onChange={setContext}
        />

        <FilterSelect
          label="Sort"
          value={sort}
          options={[
            { value: "newest", label: "Newest First" },
            { value: "oldest", label: "Oldest First" },
            { value: "name", label: "Name A–Z" },
          ]}
          onChange={(value) => {
            setSort(value as SortDirection);
          }}
        />
      </FilterBar>

      {filteredRequests.length === 0 ? (
        <EmptyState message="No Talk To Us requests match the selected filters." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-black bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Filtered Talk To Us requests</caption>

            <thead>
              <tr className="border-b border-black">
                <th className="px-4 py-3 font-semibold text-black">Contact</th>
                <th className="px-4 py-3 font-semibold text-black">Channel</th>
                <th className="px-4 py-3 font-semibold text-black">Context</th>
                <th className="px-4 py-3 font-semibold text-black">Status</th>
                <th className="px-4 py-3 font-semibold text-black">Created</th>
              </tr>
            </thead>

            <tbody>
              {filteredRequests.map((request) => (
                <tr
                  key={request.id}
                  className="border-b border-black last:border-b-0 hover:bg-blue-100"
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-black">{request.name}</p>

                    <p className="mt-1 text-xs text-black">{request.email}</p>
                  </td>

                  <td className="px-4 py-3 text-black">
                    {formatStatus(request.channel)}
                  </td>

                  <td className="max-w-xs truncate px-4 py-3 text-black">
                    {request.serviceContext}
                  </td>

                  <td className="px-4 py-3">
                    <StatusBadge
                      status={getTalkToUsStatusLabel(request.status)}
                    />
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-black">
                    {formatCreatedAt(request.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function AnalyticsOverview({
  summary,
}: {
  readonly summary: AnalyticsSummary;
}) {
  const [search, setSearch] = useState("");
  const [eventType, setEventType] = useState("all");
  const [journey, setJourney] = useState("all");
  const [sort, setSort] = useState<AnalyticsSort>("newest");

  const viewed = summary.eventTypeCounts.view ?? 0;
  const clicked = summary.eventTypeCounts.click ?? 0;
  const completed = getCompletedCount(summary);
  const abandoned = getAbandonedCount(summary);

  const resetFilters = () => {
    setSearch("");
    setEventType("all");
    setJourney("all");
    setSort("newest");
  };

  const eventTypes = Array.from(
    new Set(summary.recentEvents.map((event) => event.eventType)),
  );

  const journeys = Array.from(
    new Set(
      summary.recentEvents.map((event) => {
        const parts = event.name.split(".");
        return parts.length > 1 ? parts[0] : event.name;
      }),
    ),
  );

  const filteredEvents = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return summary.recentEvents
      .filter((event) => {
        if (eventType !== "all" && event.eventType !== eventType) {
          return false;
        }

        const parts = event.name.split(".");
        const eventJourney = parts.length > 1 ? parts[0] : event.name;

        if (journey !== "all" && eventJourney !== journey) {
          return false;
        }

        return (
          !normalizedSearch ||
          [event.name, event.eventType]
            .join(" ")
            .toLowerCase()
            .includes(normalizedSearch)
        );
      })
      .sort((first, second) => {
        if (sort === "name") {
          return first.name.localeCompare(second.name);
        }

        const firstDate = getDateValue(first.createdAt);
        const secondDate = getDateValue(second.createdAt);

        return sort === "newest"
          ? secondDate - firstDate
          : firstDate - secondDate;
      });
  }, [eventType, journey, search, sort, summary.recentEvents]);

  return (
    <section>
      <SectionHeader
        title="Analytics"
        description="Visitor journey analytics with search, filters and sorting."
        href="/analytics"
      />

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <AnalyticsStat
          label="Viewed"
          value={viewed}
          description="View events"
        />
        <AnalyticsStat
          label="Clicked"
          value={clicked}
          description="Click events"
        />
        <AnalyticsStat
          label="Completed"
          value={completed}
          description="Completed journeys"
        />
        <AnalyticsStat
          label="Abandoned"
          value={abandoned}
          description="Abandoned journeys"
        />
      </div>

      <FilterBar onClear={resetFilters}>
        <FilterInput
          label="Search"
          value={search}
          placeholder="Search event..."
          onChange={setSearch}
        />

        <FilterSelect
          label="Event Type"
          value={eventType}
          options={[
            { value: "all", label: "All Event Types" },
            ...eventTypes.map((item) => ({
              value: item,
              label: formatStatus(item),
            })),
          ]}
          onChange={setEventType}
        />

        <FilterSelect
          label="Journey"
          value={journey}
          options={[
            { value: "all", label: "All Journeys" },
            ...journeys.map((item) => ({
              value: item,
              label: formatEventName(item),
            })),
          ]}
          onChange={setJourney}
        />

        <FilterSelect
          label="Sort"
          value={sort}
          options={[
            { value: "newest", label: "Newest First" },
            { value: "oldest", label: "Oldest First" },
            { value: "name", label: "Event A–Z" },
          ]}
          onChange={(value) => {
            setSort(value as AnalyticsSort);
          }}
        />
      </FilterBar>

      <AnalyticsEventsTable events={filteredEvents} />
    </section>
  );
}

function AnalyticsStat({
  label,
  value,
  description,
}: {
  readonly label: string;
  readonly value: number;
  readonly description: string;
}) {
  return (
    <article className="rounded-xl border border-black bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-black">
        {label}
      </p>

      <p className="mt-2 text-3xl font-bold text-black">
        {formatNumber(value)}
      </p>

      <p className="mt-1 text-sm text-black">{description}</p>
    </article>
  );
}

function AnalyticsEventsTable({
  events,
}: {
  readonly events: AnalyticsSummary["recentEvents"];
}) {
  if (events.length === 0) {
    return (
      <EmptyState message="No analytics events match the selected filters." />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-black bg-white">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Filtered analytics events</caption>

        <thead>
          <tr className="border-b border-black">
            <th className="px-4 py-3 font-semibold text-black">Event</th>
            <th className="px-4 py-3 font-semibold text-black">Type</th>
            <th className="px-4 py-3 font-semibold text-black">Journey</th>
            <th className="px-4 py-3 font-semibold text-black">Date</th>
          </tr>
        </thead>

        <tbody>
          {events.map((event, index) => {
            const parts = event.name.split(".");
            const eventJourney = parts.length > 1 ? parts[0] : event.name;

            return (
              <tr
                key={`${event.name}-${event.createdAt}-${index}`}
                className="border-b border-black last:border-b-0 hover:bg-blue-100"
              >
                <td className="px-4 py-3 text-black">
                  {formatEventName(event.name)}
                </td>

                <td className="px-4 py-3 text-black">
                  {formatStatus(event.eventType)}
                </td>

                <td className="px-4 py-3 text-black">
                  {formatEventName(eventJourney)}
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-black">
                  {new Date(event.createdAt).toLocaleString("en-GB")}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function UsersOverview({
  users,
  summary,
}: {
  readonly users: AdminUser[];
  readonly summary: AdminUserSummary;
}) {
  return (
    <section>
      <SectionHeader
        title="Users"
        description="Dashboard users with role distribution and account details."
        href="/users"
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <AnalyticsStat
          label="Total Users"
          value={summary.total}
          description="All dashboard users"
        />

        <AnalyticsStat
          label="Admin Users"
          value={summary.admins}
          description="Users with admin access"
        />

        <AnalyticsStat
          label="Normal Users"
          value={summary.normalUsers}
          description="Users with normal access"
        />
      </div>

      {users.length === 0 ? (
        <EmptyState message="No dashboard users are available." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-black bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Dashboard users</caption>

            <thead>
              <tr className="border-b border-black">
                <th className="px-4 py-3 font-semibold text-black">User</th>
                <th className="px-4 py-3 font-semibold text-black">Role</th>
                <th className="px-4 py-3 font-semibold text-black">Created</th>
              </tr>
            </thead>

            <tbody>
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-black last:border-b-0 hover:bg-blue-100"
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-black">
                      {user.name || "Unnamed User"}
                    </p>

                    <p className="mt-1 text-xs text-black">{user.email}</p>
                  </td>

                  <td className="px-4 py-3">
                    <StatusBadge status={user.role} />
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-black">
                    {new Date(user.createdAt).toLocaleString("en-GB")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function createEmptyDashboardData(): DashboardData {
  return {
    leads: [],
    bookings: [],
    feedback: [],
    talkToUs: [],
    ownershipAudits: [],
    ownershipToolkit: [],
    ownershipLearningCircle: [],
    analytics: {
      totalEvents: 0,
      eventTypeCounts: {},
      eventCounts: {},
      dailyTotals: [],
      recentEvents: [],
    },
    users: [],
    userSummary: {
      total: 0,
      admins: 0,
      normalUsers: 0,
    },
  };
}

function throwOnLoadError(error: string | null): void {
  if (error) {
    throw new Error(error);
  }
}

async function loadDashboardSection(
  section: DashboardSection,
): Promise<Partial<DashboardData>> {
  switch (section) {
    case "quick-wins": {
      const [audits, toolkit, learningCircle] = await Promise.all([
        fetchOwnershipAuditRequests(),
        fetchOwnershipToolkitAccesses(),
        fetchOwnershipLearningCircleRequests(),
      ]);
      throwOnLoadError(audits.error);
      throwOnLoadError(toolkit.error);
      throwOnLoadError(learningCircle.error);

      return {
        ownershipAudits: audits.data,
        ownershipToolkit: toolkit.data,
        ownershipLearningCircle: learningCircle.data,
      };
    }

    case "leads": {
      const result = await fetchAdminLeads();

      return { leads: result.leads };
    }

    case "bookings": {
      const result = await fetchBookings();
      throwOnLoadError(result.error);
      return { bookings: result.data };
    }

    case "feedback": {
      const result = await fetchFeedback();
      throwOnLoadError(result.error);
      return { feedback: result.data };
    }

    case "talk-to-us": {
      const result = await fetchTalkToUsRequests();
      throwOnLoadError(result.error);
      return { talkToUs: result.data };
    }

    case "analytics": {
      const response = await apiClient.get<{ data: AnalyticsSummary }>(
        "api/v1/analytics/summary",
      );
      return { analytics: response.data };
    }

    case "users": {
      const result = await fetchAdminUsers();

      throwOnLoadError(result.error);

      if (!result.data) {
        throw new Error("Users could not be loaded. Please try again.");
      }

      return {
        users: result.data.users,
        userSummary: result.data.summary,
      };
    }
  }
}

function isSectionLoaded(
  section: DashboardSection,
  loadedSections: ReadonlySet<DashboardSection>,
): boolean {
  return loadedSections.has(section);
}

function renderDashboardSection(
  section: DashboardSection,
  data: DashboardData,
) {
  switch (section) {
    case "quick-wins":
      return (
        <QuickWinsOverview
          audits={data.ownershipAudits}
          toolkit={data.ownershipToolkit}
          learningCircle={data.ownershipLearningCircle}
        />
      );

    case "leads":
      return <LeadsOverview leads={data.leads} />;

    case "bookings":
      return <BookingsOverview bookings={data.bookings} />;

    case "feedback":
      return <FeedbackOverview feedback={data.feedback} />;

    case "talk-to-us":
      return <TalkToUsOverview requests={data.talkToUs} />;

    case "analytics":
      return <AnalyticsOverview summary={data.analytics} />;

    case "users":
      return <UsersOverview users={data.users} summary={data.userSummary} />;

    default:
      return null;
  }
}

function DashboardLoadingState() {
  return (
    <section
      aria-labelledby="dashboard-heading"
      style={{ fontFamily: "var(--font-dashboard)" }}
    >
      <h1 id="dashboard-heading" className="text-2xl font-bold text-black">
        Admin Overview
      </h1>

      <p className="mt-1 text-sm text-black">
        Select an area to view its data.
      </p>

      <LoadingState />
    </section>
  );
}

function DashboardErrorState({
  error,
  onRetry,
}: {
  readonly error: string;
  readonly onRetry: () => void;
}) {
  return (
    <section
      aria-labelledby="dashboard-heading"
      style={{ fontFamily: "var(--font-dashboard)" }}
    >
      <h1 id="dashboard-heading" className="text-2xl font-bold text-black">
        Admin Overview
      </h1>

      <p className="mt-1 text-sm text-black">
        Select an area to view its data.
      </p>

      <div className="mt-6">
        <ErrorState message={error} onRetry={onRetry} />
      </div>
    </section>
  );
}

function DashboardEmptyState() {
  return (
    <section
      aria-labelledby="dashboard-heading"
      style={{ fontFamily: "var(--font-dashboard)" }}
    >
      <h1 id="dashboard-heading" className="text-2xl font-bold text-black">
        Admin Overview
      </h1>

      <div className="mt-6">
        <EmptyState message="No overview data is available." />
      </div>
    </section>
  );
}

function DashboardCards({
  overview,
  selectedSection,
  onSelect,
}: {
  readonly overview: AdminOverview;
  readonly selectedSection: DashboardSection | null;
  readonly onSelect: (section: DashboardSection) => void;
}) {
  const cards: Array<{
    section: DashboardSection;
    label: string;
    value: number;
    description: string;
  }> = [
    {
      section: "quick-wins",
      label: "Get Quick Wins",
      value: overview.counts.quickWins,
      description: "Audit, Learning Circle & Toolkit",
    },
    {
      section: "leads",
      label: "Leads",
      value: overview.counts.leads,
      description: "Captured leads",
    },
    {
      section: "bookings",
      label: "Bookings",
      value: overview.counts.bookings,
      description: "Service bookings",
    },
    {
      section: "feedback",
      label: "Feedback",
      value: overview.counts.feedback,
      description: "Visitor feedback",
    },
    {
      section: "talk-to-us",
      label: "Talk To Us",
      value: overview.counts.talkToUs,
      description: "Contact requests",
    },
    {
      section: "analytics",
      label: "Analytics",
      value: overview.counts.analyticsEvents,
      description: "Events in last 30 days",
    },
    {
      section: "users",
      label: "User",
      value: overview.counts.users,
      description: "Dashboard users",
    },
  ];

  const featureBySection: Record<DashboardSection, DashboardFeature> = {
    "quick-wins": "quickWins",
    leads: "leads",
    bookings: "bookings",
    feedback: "feedback",
    "talk-to-us": "talkToUs",
    analytics: "analytics",
    users: "users",
  };

  const visibleCards = cards.filter((card) =>
    isDashboardFeatureEnabled(featureBySection[card.section]),
  );

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {visibleCards.map((card) => (
        <SummaryCard
          key={card.section}
          label={card.label}
          value={formatNumber(card.value)}
          description={card.description}
          active={selectedSection === card.section}
          onClick={() => {
            onSelect(card.section);
          }}
        />
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [data, setData] = useState<DashboardData>(createEmptyDashboardData);
  const [selectedSection, setSelectedSection] =
    useState<DashboardSection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadingSections, setLoadingSections] = useState<
    ReadonlySet<DashboardSection>
  >(() => new Set());
  const [loadedSections, setLoadedSections] = useState<
    ReadonlySet<DashboardSection>
  >(() => new Set());
  const [sectionErrors, setSectionErrors] = useState<
    Partial<Record<DashboardSection, string>>
  >({});
  const initialLoadStarted = useRef(false);
  const loadingSectionsRef = useRef(new Set<DashboardSection>());
  const loadedSectionsRef = useRef(new Set<DashboardSection>());

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await fetchAdminOverview();
      if (result.error || !result.data) {
        setOverview(null);
        setError(result.error ?? "Admin overview could not be loaded.");
        return false;
      }

      setOverview(result.data);
      return true;
    } catch {
      setOverview(null);
      setError("Admin overview could not be loaded. Please try again.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialLoadStarted.current) {
      return;
    }

    initialLoadStarted.current = true;
    void load();
  }, [load]);

  const loadSection = useCallback(async (section: DashboardSection) => {
    if (
      loadedSectionsRef.current.has(section) ||
      loadingSectionsRef.current.has(section)
    ) {
      return;
    }

    loadingSectionsRef.current.add(section);
    setLoadingSections(new Set(loadingSectionsRef.current));
    setSectionErrors((current) => ({ ...current, [section]: undefined }));

    try {
      const sectionData = await loadDashboardSection(section);
      setData((current) => ({ ...current, ...sectionData }));
      loadedSectionsRef.current.add(section);
      setLoadedSections(new Set(loadedSectionsRef.current));
    } catch (loadError) {
      const message =
        loadError instanceof Error && loadError.message.trim()
          ? loadError.message
          : "Dashboard data could not be loaded. Please try again.";
      setSectionErrors((current) => ({ ...current, [section]: message }));
    } finally {
      loadingSectionsRef.current.delete(section);
      setLoadingSections(new Set(loadingSectionsRef.current));
    }
  }, []);

  const selectSection = useCallback(
    (section: DashboardSection) => {
      setSelectedSection(section);
      void loadSection(section);
    },
    [loadSection],
  );

  const refresh = useCallback(async () => {
    loadedSectionsRef.current.clear();
    setLoadedSections(new Set());
    setData(createEmptyDashboardData());
    setSectionErrors({});

    const refreshed = await load();
    if (refreshed && selectedSection) {
      await loadSection(selectedSection);
    }
  }, [load, loadSection, selectedSection]);

  if (loading) {
    return <DashboardLoadingState />;
  }

  if (error) {
    return (
      <DashboardErrorState
        error={error}
        onRetry={() => {
          void load();
        }}
      />
    );
  }

  if (!overview) {
    return <DashboardEmptyState />;
  }

  return (
    <section
      aria-labelledby="dashboard-heading"
      className="space-y-8"
      style={{ fontFamily: "var(--font-dashboard)" }}
    >
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 id="dashboard-heading" className="text-2xl font-bold text-black">
            Admin Overview
          </h1>

          <p className="mt-1 text-sm text-black">
            Select a card to view its data.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            void refresh();
          }}
          disabled={loading}
          className="rounded-lg border border-black bg-white px-4 py-2 text-sm font-semibold text-black transition hover:bg-blue-100 hover:border-blue-700 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-700"
        >
          Refresh
        </button>
      </header>

      <DashboardCards
        overview={overview}
        selectedSection={selectedSection}
        onSelect={selectSection}
      />

      {selectedSection ? (
        <div className="rounded-xl border border-black bg-blue-100 p-5">
          <div className="mb-5 flex items-center justify-between gap-4">
            <p className="text-sm font-semibold text-black">Selected area</p>

            <button
              type="button"
              onClick={() => {
                setSelectedSection(null);
              }}
              className="rounded-lg border border-black bg-white px-3 py-1.5 text-sm font-semibold text-black transition hover:border-blue-700 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              Hide data
            </button>
          </div>

          {loadingSections.has(selectedSection) ? (
            <LoadingState />
          ) : sectionErrors[selectedSection] ? (
            <ErrorState
              message={sectionErrors[selectedSection] ?? ""}
              onRetry={() => {
                void loadSection(selectedSection);
              }}
            />
          ) : isSectionLoaded(selectedSection, loadedSections) ? (
            renderDashboardSection(selectedSection, data)
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
