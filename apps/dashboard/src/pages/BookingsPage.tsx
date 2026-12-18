import { useCallback, useEffect, useMemo, useState } from "react";

import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";

import {
  fetchAdminBookings,
  formatBillingPeriod,
  formatBookingDate,
  formatBookingPrice,
  formatBookingService,
  formatBookingStatus,
  updateAdminBookingStatus,
  type AdminBooking,
  type BookingStatus,
} from "../services/adminBookings";

type SortOption = "newest" | "oldest" | "name-asc" | "name-desc";

type StatusFilter = "all" | BookingStatus;

type ServiceFilter =
  | "all"
  | "deliver-my-project"
  | "mentor-me"
  | "coffee-with-me";

const BOOKINGS_PER_PAGE = 20;

const STATUS_OPTIONS: StatusFilter[] = [
  "all",
  "pending_payment",
  "paid",
  "cancelled",
];

const SERVICE_OPTIONS: ServiceFilter[] = [
  "all",
  "deliver-my-project",
  "mentor-me",
  "coffee-with-me",
];

const PAGE_DESCRIPTION = "Manage Work With Me bookings and payment status.";

function getStatusClasses(status: BookingStatus): string {
  const classes: Record<BookingStatus, string> = {
    pending_payment: "bg-blue-700 text-white",
    paid: "bg-blue-700 text-white",
    cancelled: "bg-blue-700 text-white",
  };

  return classes[status];
}

function SummaryCard({
  label,
  value,
}: {
  readonly label: string;
  readonly value: number;
}) {
  return (
    <article className="rounded-xl border border-black bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-black">
        {label}
      </p>

      <p className="mt-2 text-3xl font-bold text-black">{value}</p>
    </article>
  );
}

function BookingSummary({ bookings }: { readonly bookings: AdminBooking[] }) {
  const counts = useMemo(
    () => ({
      total: bookings.length,
      pending: bookings.filter(
        (booking) => booking.status === "pending_payment",
      ).length,
      paid: bookings.filter((booking) => booking.status === "paid").length,
      cancelled: bookings.filter((booking) => booking.status === "cancelled")
        .length,
    }),
    [bookings],
  );

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <SummaryCard label="Total Bookings" value={counts.total} />
      <SummaryCard label="Pending Payment" value={counts.pending} />
      <SummaryCard label="Paid" value={counts.paid} />
      <SummaryCard label="Cancelled" value={counts.cancelled} />
    </div>
  );
}

function BookingFilters({
  search,
  statusFilter,
  serviceFilter,
  sort,
  onSearchChange,
  onStatusChange,
  onServiceChange,
  onSortChange,
}: {
  readonly search: string;
  readonly statusFilter: StatusFilter;
  readonly serviceFilter: ServiceFilter;
  readonly sort: SortOption;
  readonly onSearchChange: (value: string) => void;
  readonly onStatusChange: (value: StatusFilter) => void;
  readonly onServiceChange: (value: ServiceFilter) => void;
  readonly onSortChange: (value: SortOption) => void;
}) {
  return (
    <div className="rounded-xl border border-black bg-blue-100 p-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <label
            htmlFor="booking-search"
            className="mb-2 block text-sm font-semibold text-black"
          >
            Search
          </label>

          <input
            id="booking-search"
            type="search"
            value={search}
            onChange={(event) => {
              onSearchChange(event.target.value);
            }}
            placeholder="Name, email, service or plan"
            className="w-full rounded-lg border border-black bg-white px-3 py-2 text-sm text-black placeholder:text-black focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          />
        </div>

        <div>
          <label
            htmlFor="booking-status"
            className="mb-2 block text-sm font-semibold text-black"
          >
            Status
          </label>

          <select
            id="booking-status"
            value={statusFilter}
            onChange={(event) => {
              onStatusChange(event.target.value as StatusFilter);
            }}
            className="w-full rounded-lg border border-black bg-white px-3 py-2 text-sm text-black focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status === "all"
                  ? "All Statuses"
                  : formatBookingStatus(status)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="booking-service"
            className="mb-2 block text-sm font-semibold text-black"
          >
            Service
          </label>

          <select
            id="booking-service"
            value={serviceFilter}
            onChange={(event) => {
              onServiceChange(event.target.value as ServiceFilter);
            }}
            className="w-full rounded-lg border border-black bg-white px-3 py-2 text-sm text-black focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          >
            {SERVICE_OPTIONS.map((service) => (
              <option key={service} value={service}>
                {service === "all"
                  ? "All Work With Me"
                  : formatBookingService(service)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="booking-sort"
            className="mb-2 block text-sm font-semibold text-black"
          >
            Sort
          </label>

          <select
            id="booking-sort"
            value={sort}
            onChange={(event) => {
              onSortChange(event.target.value as SortOption);
            }}
            className="w-full rounded-lg border border-black bg-white px-3 py-2 text-sm text-black focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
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

function BookingDetail({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-black">
        {label}
      </p>

      <p className="mt-1 text-sm text-black">{value}</p>
    </div>
  );
}

function BookingCard({
  booking,
  statusUpdating,
  onStatusChange,
}: {
  readonly booking: AdminBooking;
  readonly statusUpdating: string | null;
  readonly onStatusChange: (id: string, status: BookingStatus) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isUpdating = statusUpdating === booking.id;

  return (
    <article className="rounded-xl border border-black bg-white p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-black">{booking.leadName}</h2>

            {booking.isWorkWithMe ? (
              <span className="rounded-full bg-blue-700 px-3 py-1 text-xs font-semibold text-white">
                Work With Me
              </span>
            ) : null}
          </div>

          <p className="mt-1 text-sm text-black">{booking.leadEmail}</p>

          {booking.leadPhone ? (
            <p className="mt-1 text-sm text-black">{booking.leadPhone}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClasses(
              booking.status,
            )}`}
          >
            {formatBookingStatus(booking.status)}
          </span>

          <span className="rounded-full border border-black bg-blue-100 px-3 py-1 text-xs font-semibold text-black">
            {formatBookingService(booking.service)}
          </span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <BookingDetail label="Plan" value={booking.planName} />

        <BookingDetail
          label="Price"
          value={formatBookingPrice(booking.price, booking.currency)}
        />

        <BookingDetail
          label="Billing"
          value={formatBillingPeriod(booking.billingPeriod)}
        />

        <BookingDetail
          label="Created"
          value={formatBookingDate(booking.createdAt)}
        />
      </div>

      {expanded ? (
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-black pt-5 sm:grid-cols-2">
          <BookingDetail label="Booking ID" value={booking.id} />
          <BookingDetail label="Lead ID" value={booking.leadId} />
          <BookingDetail label="Plan ID" value={booking.planId} />
          <BookingDetail
            label="Last Updated"
            value={formatBookingDate(booking.updatedAt)}
          />
        </div>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 border-t border-black pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <label
            htmlFor={`booking-status-${booking.id}`}
            className="text-xs font-semibold uppercase tracking-wide text-black"
          >
            Status
          </label>

          <select
            id={`booking-status-${booking.id}`}
            value={booking.status}
            disabled={isUpdating}
            onChange={(event) => {
              onStatusChange(booking.id, event.target.value as BookingStatus);
            }}
            className="rounded-lg border border-black bg-white px-3 py-2 text-sm font-semibold text-black focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {STATUS_OPTIONS.filter(
              (status): status is BookingStatus => status !== "all",
            ).map((status) => (
              <option key={status} value={status}>
                {formatBookingStatus(status)}
              </option>
            ))}
          </select>

          {isUpdating ? (
            <span className="text-xs text-black">Updating...</span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => {
            setExpanded((current) => !current);
          }}
          aria-expanded={expanded}
          className="rounded-lg border border-black bg-white px-4 py-2 text-sm font-semibold text-black transition-colors hover:border-blue-700 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
        >
          {expanded ? "Hide Details" : "View Details"}
        </button>
      </div>
    </article>
  );
}

function sortBookings(
  bookings: AdminBooking[],
  sort: SortOption,
): AdminBooking[] {
  return [...bookings].sort((a, b) => {
    switch (sort) {
      case "oldest":
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );

      case "name-asc":
        return a.leadName.localeCompare(b.leadName);

      case "name-desc":
        return b.leadName.localeCompare(a.leadName);

      case "newest":
      default:
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    }
  });
}

function BookingList({
  bookings,
  statusUpdating,
  onStatusChange,
}: {
  readonly bookings: AdminBooking[];
  readonly statusUpdating: string | null;
  readonly onStatusChange: (id: string, status: BookingStatus) => void;
}) {
  return (
    <section aria-labelledby="booking-list-heading">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2
            id="booking-list-heading"
            className="text-lg font-bold text-black"
          >
            Booking List
          </h2>

          <p className="mt-1 text-sm text-black">
            {bookings.length} booking
            {bookings.length === 1 ? "" : "s"} found
          </p>
        </div>

        <span className="rounded-full bg-blue-700 px-3 py-1 text-xs font-bold text-white">
          {bookings.length}
        </span>
      </div>

      {bookings.length === 0 ? (
        <EmptyState message="No bookings match the current filters." />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              statusUpdating={statusUpdating}
              onStatusChange={onStatusChange}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState<AdminBooking[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusUpdating, setStatusUpdating] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [serviceFilter, setServiceFilter] = useState<ServiceFilter>("all");
  const [sort, setSort] = useState<SortOption>("newest");

  const [currentPage, setCurrentPage] = useState(1);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    setCurrentPage(1);

    try {
      const result = await fetchAdminBookings({
        search,
        status: statusFilter,
        service: serviceFilter,
      });

      setBookings(result);
    } catch (loadError) {
      setBookings([]);

      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load bookings. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, serviceFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadBookings();
    }, 250);

    return () => {
      window.clearTimeout(timer);
    };
  }, [loadBookings]);

  const handleStatusChange = async (
    id: string,
    status: BookingStatus,
  ): Promise<void> => {
    setStatusUpdating(id);
    setStatusError(null);

    try {
      const updatedBooking = await updateAdminBookingStatus(id, status);

      setBookings((current) =>
        current.map((booking) =>
          booking.id === updatedBooking.id ? updatedBooking : booking,
        ),
      );
    } catch (updateError) {
      setStatusError(
        updateError instanceof Error
          ? updateError.message
          : "Booking status could not be updated.",
      );
    } finally {
      setStatusUpdating(null);
    }
  };

  const sortedBookings = useMemo(
    () => sortBookings(bookings, sort),
    [bookings, sort],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(sortedBookings.length / BOOKINGS_PER_PAGE),
  );

  const paginatedBookings = useMemo(() => {
    const startIndex = (currentPage - 1) * BOOKINGS_PER_PAGE;

    return sortedBookings.slice(startIndex, startIndex + BOOKINGS_PER_PAGE);
  }, [currentPage, sortedBookings]);

  const pageStart =
    sortedBookings.length === 0 ? 0 : (currentPage - 1) * BOOKINGS_PER_PAGE + 1;

  const pageEnd = Math.min(
    currentPage * BOOKINGS_PER_PAGE,
    sortedBookings.length,
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, serviceFilter, sort]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  if (loading) {
    return (
      <section
        aria-labelledby="bookings-heading"
        style={{ fontFamily: "var(--font-dashboard)" }}
      >
        <header className="mb-6">
          <h1 id="bookings-heading" className="text-2xl font-bold text-black">
            Admin Bookings
          </h1>

          <p className="mt-1 text-sm text-black">{PAGE_DESCRIPTION}</p>
        </header>

        <LoadingState />
      </section>
    );
  }

  if (error) {
    return (
      <section
        aria-labelledby="bookings-heading"
        style={{ fontFamily: "var(--font-dashboard)" }}
      >
        <header className="mb-6">
          <h1 id="bookings-heading" className="text-2xl font-bold text-black">
            Admin Bookings
          </h1>

          <p className="mt-1 text-sm text-black">{PAGE_DESCRIPTION}</p>
        </header>

        <ErrorState
          message={error}
          onRetry={() => {
            void loadBookings();
          }}
        />
      </section>
    );
  }

  return (
    <section
      aria-labelledby="bookings-heading"
      className="space-y-8"
      style={{ fontFamily: "var(--font-dashboard)" }}
    >
      <header>
        <h1 id="bookings-heading" className="text-2xl font-bold text-black">
          Admin Bookings
        </h1>

        <p className="mt-1 text-sm text-black">{PAGE_DESCRIPTION}</p>
      </header>

      {statusError ? (
        <div
          role="alert"
          className="rounded-xl border border-black bg-blue-100 px-4 py-3 text-sm font-semibold text-black"
        >
          {statusError}
        </div>
      ) : null}

      <BookingSummary bookings={bookings} />

      <BookingFilters
        search={search}
        statusFilter={statusFilter}
        serviceFilter={serviceFilter}
        sort={sort}
        onSearchChange={setSearch}
        onStatusChange={setStatusFilter}
        onServiceChange={setServiceFilter}
        onSortChange={setSort}
      />

      <BookingList
        bookings={paginatedBookings}
        statusUpdating={statusUpdating}
        onStatusChange={(id, status) => {
          void handleStatusChange(id, status);
        }}
      />

      {sortedBookings.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-black">
            Showing{" "}
            <span className="font-semibold">
              {pageStart}–{pageEnd}
            </span>{" "}
            of <span className="font-semibold">{sortedBookings.length}</span>{" "}
            bookings
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCurrentPage((page) => Math.max(1, page - 1));
              }}
              disabled={currentPage === 1}
              aria-label="Go to previous page"
              className="rounded-lg border border-black bg-white px-3 py-2 text-sm font-semibold text-black transition hover:border-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              Previous
            </button>

            <span
              className="rounded-lg border border-black bg-blue-100 px-3 py-2 text-sm font-semibold text-black"
              aria-current="page"
            >
              Page {currentPage} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() => {
                setCurrentPage((page) => Math.min(totalPages, page + 1));
              }}
              disabled={currentPage === totalPages}
              aria-label="Go to next page"
              className="rounded-lg border border-black bg-white px-3 py-2 text-sm font-semibold text-black transition hover:border-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
