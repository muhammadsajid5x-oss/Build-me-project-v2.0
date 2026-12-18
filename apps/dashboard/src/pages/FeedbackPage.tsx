import { useCallback, useEffect, useMemo, useState } from "react";

import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";

import {
  deleteFeedback,
  fetchFeedback,
  formatFeedbackDate,
  getFeedbackSourceLabel,
  getFeedbackTypeLabel,
  updateFeedbackStatus,
  type FeedbackModerationStatus,
  type FeedbackRecord,
  type FeedbackStatus,
  type FeedbackType,
} from "../services/feedback";

type StatusFilter = "all" | FeedbackStatus;
type TypeFilter = "all" | FeedbackType;
type RatingFilter = "all" | "rated" | "unrated";

type SortOption =
  | "newest"
  | "oldest"
  | "rating-high"
  | "rating-low"
  | "score-high"
  | "score-low"
  | "name-asc"
  | "name-desc";

const STATUS_OPTIONS: StatusFilter[] = [
  "all",
  "pending",
  "approved",
  "rejected",
];

const TYPE_OPTIONS: TypeFilter[] = [
  "all",
  "score",
  "rate",
  "complaint",
  "suggestion",
];

const RATING_OPTIONS: RatingFilter[] = ["all", "rated", "unrated"];

const FEEDBACK_PER_PAGE = 20;

const PAGE_DESCRIPTION =
  "Manage ratings, NPS feedback, complaints, and suggestions.";

function statusClasses(status: FeedbackStatus): string {
  const classes: Record<FeedbackStatus, string> = {
    pending: "bg-blue-700 text-white",
    approved: "bg-blue-700 text-white",
    rejected: "bg-blue-700 text-white",
  };

  return classes[status];
}

function typeClasses(type: FeedbackType): string {
  const classes: Record<FeedbackType, string> = {
    complaint: "bg-blue-700 text-white",
    suggestion: "bg-blue-700 text-white",
    score: "bg-blue-700 text-white",
    rate: "bg-blue-700 text-white",
  };

  return classes[type];
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return "?";
  }

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }

  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function calculateNps(records: FeedbackRecord[]): number | null {
  const scores = records
    .map((item) => item.score)
    .filter((score): score is number => score !== null);

  if (scores.length === 0) {
    return null;
  }

  const promoters = scores.filter((score) => score >= 9).length;
  const detractors = scores.filter((score) => score <= 6).length;

  return Math.round(((promoters - detractors) / scores.length) * 100);
}

function averageRating(records: FeedbackRecord[]): number | null {
  const ratings = records
    .map((item) => item.rating)
    .filter((rating): rating is number => rating !== null);

  if (ratings.length === 0) {
    return null;
  }

  return ratings.reduce((total, rating) => total + rating, 0) / ratings.length;
}

function getRatingFilterLabel(rating: RatingFilter): string {
  if (rating === "all") {
    return "All Ratings";
  }

  if (rating === "rated") {
    return "Rated";
  }

  return "Unrated";
}

function SummaryCard({
  label,
  value,
  helper,
}: {
  readonly label: string;
  readonly value: string;
  readonly helper: string;
}) {
  return (
    <article className="rounded-xl border border-black bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-black">
        {label}
      </p>

      <p className="mt-2 text-3xl font-bold text-black">{value}</p>

      <p className="mt-1 text-xs text-black">{helper}</p>
    </article>
  );
}

function FeedbackSummary({
  feedback,
}: {
  readonly feedback: FeedbackRecord[];
}) {
  const summary = useMemo(() => {
    const nps = calculateNps(feedback);
    const rating = averageRating(feedback);

    return {
      total: feedback.length,
      rating: rating === null ? "—" : `${rating.toFixed(1)} / 5`,
      nps: nps === null ? "—" : String(nps),
      complaints: feedback.filter((item) => item.type === "complaint").length,
      suggestions: feedback.filter((item) => item.type === "suggestion").length,
      pending: feedback.filter((item) => item.status === "pending").length,
      approved: feedback.filter((item) => item.status === "approved").length,
      rejected: feedback.filter((item) => item.status === "rejected").length,
    };
  }, [feedback]);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <SummaryCard
        label="Total Feedback"
        value={String(summary.total)}
        helper="All submitted feedback"
      />

      <SummaryCard
        label="Average Rating"
        value={summary.rating}
        helper="1–5 rating feedback"
      />

      <SummaryCard label="NPS" value={summary.nps} helper="-100 to +100" />

      <SummaryCard
        label="Complaints"
        value={String(summary.complaints)}
        helper="Reported issues"
      />

      <SummaryCard
        label="Suggestions"
        value={String(summary.suggestions)}
        helper="Improvement ideas"
      />
    </div>
  );
}

function StarRating({ rating }: { readonly rating: number | null }) {
  if (rating === null) {
    return <span className="text-sm text-black">No rating</span>;
  }

  return (
    <span
      className="text-lg tracking-wide text-blue-700"
      aria-label={`${rating} out of 5 stars`}
    >
      {"★".repeat(rating)}
      <span className="text-black">{"★".repeat(Math.max(0, 5 - rating))}</span>
    </span>
  );
}

function FeedbackFilters({
  search,
  statusFilter,
  typeFilter,
  ratingFilter,
  sort,
  onSearchChange,
  onStatusChange,
  onTypeChange,
  onRatingChange,
  onSortChange,
}: {
  readonly search: string;
  readonly statusFilter: StatusFilter;
  readonly typeFilter: TypeFilter;
  readonly ratingFilter: RatingFilter;
  readonly sort: SortOption;
  readonly onSearchChange: (value: string) => void;
  readonly onStatusChange: (value: StatusFilter) => void;
  readonly onTypeChange: (value: TypeFilter) => void;
  readonly onRatingChange: (value: RatingFilter) => void;
  readonly onSortChange: (value: SortOption) => void;
}) {
  return (
    <div className="rounded-xl border border-black bg-blue-100 p-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <div>
          <label
            htmlFor="feedback-search"
            className="mb-2 block text-sm font-semibold text-black"
          >
            Search
          </label>

          <input
            id="feedback-search"
            type="search"
            value={search}
            onChange={(event) => {
              onSearchChange(event.target.value);
            }}
            placeholder="Name, email or content"
            className="w-full rounded-lg border border-black bg-white px-3 py-2 text-sm text-black placeholder:text-black focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          />
        </div>

        <div>
          <label
            htmlFor="feedback-status"
            className="mb-2 block text-sm font-semibold text-black"
          >
            Status
          </label>

          <select
            id="feedback-status"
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
                  : status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="feedback-type"
            className="mb-2 block text-sm font-semibold text-black"
          >
            Type
          </label>

          <select
            id="feedback-type"
            value={typeFilter}
            onChange={(event) => {
              onTypeChange(event.target.value as TypeFilter);
            }}
            className="w-full rounded-lg border border-black bg-white px-3 py-2 text-sm text-black focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          >
            {TYPE_OPTIONS.map((type) => (
              <option key={type} value={type}>
                {type === "all" ? "All Types" : getFeedbackTypeLabel(type)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="feedback-rating"
            className="mb-2 block text-sm font-semibold text-black"
          >
            Rating
          </label>

          <select
            id="feedback-rating"
            value={ratingFilter}
            onChange={(event) => {
              onRatingChange(event.target.value as RatingFilter);
            }}
            className="w-full rounded-lg border border-black bg-white px-3 py-2 text-sm text-black focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          >
            {RATING_OPTIONS.map((rating) => (
              <option key={rating} value={rating}>
                {getRatingFilterLabel(rating)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="feedback-sort"
            className="mb-2 block text-sm font-semibold text-black"
          >
            Sort
          </label>

          <select
            id="feedback-sort"
            value={sort}
            onChange={(event) => {
              onSortChange(event.target.value as SortOption);
            }}
            className="w-full rounded-lg border border-black bg-white px-3 py-2 text-sm text-black focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="rating-high">Rating High–Low</option>
            <option value="rating-low">Rating Low–High</option>
            <option value="score-high">NPS High–Low</option>
            <option value="score-low">NPS Low–High</option>
            <option value="name-asc">Name A–Z</option>
            <option value="name-desc">Name Z–A</option>
          </select>
        </div>
      </div>
    </div>
  );
}

function FeedbackDetails({
  item,
  onClose,
}: {
  readonly item: FeedbackRecord;
  readonly onClose: () => void;
}) {
  return (
    <dialog
      open
      className="fixed inset-0 m-0 h-screen max-h-none w-screen max-w-none bg-transparent p-4 text-black backdrop:bg-black/70"
      aria-labelledby="feedback-details-heading"
    >
      <div className="mx-auto max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-black bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="feedback-details-heading"
              className="text-xl font-bold text-black"
            >
              Feedback Details
            </h2>

            <p className="mt-1 text-sm text-black">
              Submitted {formatFeedbackDate(item.createdAt)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-black px-3 py-2 text-sm font-semibold text-black hover:border-blue-700 hover:bg-blue-100"
            aria-label="Close feedback details"
          >
            ×
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Detail label="Name" value={item.name} />
          <Detail label="Email" value={item.email} />
          <Detail label="Role" value={item.role ?? "—"} />
          <Detail label="Company" value={item.company ?? "—"} />
          <Detail label="Location" value={item.location ?? "—"} />
          <Detail label="Source" value={getFeedbackSourceLabel(item.source)} />
          <Detail label="Type" value={getFeedbackTypeLabel(item.type)} />
          <Detail label="Status" value={item.status} />
          <Detail
            label="Rating"
            value={item.rating === null ? "—" : `${item.rating} / 5`}
          />
          <Detail
            label="NPS Score"
            value={item.score === null ? "—" : String(item.score)}
          />
          <Detail label="Title" value={item.title ?? "—"} />
          <Detail label="Outcome" value={item.outcome ?? "—"} />
        </div>

        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-black">
            Feedback
          </p>

          <p className="mt-2 whitespace-pre-wrap rounded-xl border border-black bg-blue-100 p-4 text-sm leading-6 text-black">
            {item.content}
          </p>
        </div>

        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-black">
            Tags
          </p>

          <div className="mt-2 flex flex-wrap gap-2">
            {item.tags.length > 0 ? (
              item.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700"
                >
                  {tag}
                </span>
              ))
            ) : (
              <span className="text-sm text-black">No tags</span>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Detail
            label="Communication"
            value={
              item.communications === null ? "—" : `${item.communications}/5`
            }
          />

          <Detail
            label="Timeline"
            value={item.timelines === null ? "—" : `${item.timelines}/5`}
          />

          <Detail
            label="Knowledge"
            value={item.knowledge === null ? "—" : `${item.knowledge}/5`}
          />

          <Detail
            label="Value"
            value={item.value === null ? "—" : `${item.value}/5`}
          />
        </div>
      </div>
    </dialog>
  );
}

function Detail({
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
      <p className="mt-1 wrap-break-word text-sm text-black">{value}</p>
    </div>
  );
}

function FeedbackCard({
  item,
  onView,
  onStatusChange,
  onDelete,
  statusAction,
  updating,
}: {
  readonly item: FeedbackRecord;
  readonly onView: (item: FeedbackRecord) => void;
  readonly onStatusChange: (
    id: string,
    status: FeedbackModerationStatus,
  ) => void;
  readonly onDelete: (item: FeedbackRecord) => void;
  readonly statusAction: {
    id: string;
    status: FeedbackModerationStatus;
  } | null;
  readonly updating: boolean;
}) {
  return (
    <article className="rounded-xl border border-black bg-white p-5 transition-colors hover:border-blue-700">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-sm font-bold text-white">
            {getInitials(item.name)}
          </div>

          <div>
            <h3 className="font-bold text-black">{item.name}</h3>

            <p className="mt-1 text-sm text-black">{item.email}</p>

            <p className="mt-1 text-xs text-black">
              {formatFeedbackDate(item.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${typeClasses(
              item.type,
            )}`}
          >
            {getFeedbackTypeLabel(item.type)}
          </span>

          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${statusClasses(
              item.status,
            )}`}
          >
            {item.status}
          </span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-black">
            Rating
          </p>

          <div className="mt-1">
            <StarRating rating={item.rating} />
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-black">
            NPS Score
          </p>

          <p className="mt-1 text-lg font-bold text-black">
            {item.score ?? "—"}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-black">
            Source
          </p>

          <p className="mt-1 text-sm text-black">
            {getFeedbackSourceLabel(item.source)}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-black">
            Tags
          </p>

          <div className="mt-1 flex flex-wrap gap-1">
            {item.tags.length > 0 ? (
              item.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-blue-100 px-2 py-1 text-[10px] font-bold text-blue-700"
                >
                  {tag}
                </span>
              ))
            ) : (
              <span className="text-sm text-black">No tags</span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-black pt-4">
        <p className="line-clamp-3 text-sm leading-6 text-black">
          {item.content}
        </p>
      </div>

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            onView(item);
          }}
          className="rounded-lg border border-black bg-white px-3 py-2 text-xs font-bold text-black hover:border-blue-700 hover:bg-blue-100"
        >
          View
        </button>

        {item.status === "pending" ? (
          <>
            <button
              type="button"
              disabled={statusAction !== null}
              onClick={() => {
                onStatusChange(item.id, "approved");
              }}
              className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {statusAction?.id === item.id &&
              statusAction.status === "approved"
                ? "Approving..."
                : "Approve"}
            </button>

            <button
              type="button"
              disabled={statusAction !== null}
              onClick={() => {
                onStatusChange(item.id, "rejected");
              }}
              className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {statusAction?.id === item.id &&
              statusAction.status === "rejected"
                ? "Rejecting..."
                : "Reject"}
            </button>
          </>
        ) : null}

        {item.status === "pending" ? (
          <button
            type="button"
            disabled={updating}
            onClick={() => {
              onDelete(item);
            }}
            className="rounded-lg border border-black bg-white px-3 py-2 text-xs font-bold text-black hover:border-blue-700 hover:bg-blue-100 disabled:opacity-50"
          >
            Delete
          </button>
        ) : null}
      </div>
    </article>
  );
}

function sortFeedback(
  feedback: FeedbackRecord[],
  sort: SortOption,
): FeedbackRecord[] {
  return [...feedback].sort((a, b) => {
    switch (sort) {
      case "oldest":
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );

      case "rating-high":
        return (b.rating ?? -1) - (a.rating ?? -1);

      case "rating-low":
        return (a.rating ?? 999) - (b.rating ?? 999);

      case "score-high":
        return (b.score ?? -101) - (a.score ?? -101);

      case "score-low":
        return (a.score ?? 101) - (b.score ?? 101);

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

function filterFeedback(
  feedback: FeedbackRecord[],
  search: string,
  statusFilter: StatusFilter,
  typeFilter: TypeFilter,
  ratingFilter: RatingFilter,
  sort: SortOption,
): FeedbackRecord[] {
  const normalizedSearch = search.trim().toLowerCase();

  const filtered = feedback.filter((item) => {
    if (statusFilter !== "all" && item.status !== statusFilter) {
      return false;
    }

    if (typeFilter !== "all" && item.type !== typeFilter) {
      return false;
    }

    if (ratingFilter === "rated" && item.rating === null) {
      return false;
    }

    if (ratingFilter === "unrated" && item.rating !== null) {
      return false;
    }

    if (!normalizedSearch) {
      return true;
    }

    return [
      item.name,
      item.email,
      item.content,
      item.title ?? "",
      item.outcome ?? "",
      item.source,
      item.type,
      ...item.tags,
    ]
      .join(" ")
      .toLowerCase()
      .includes(normalizedSearch);
  });

  return sortFeedback(filtered, sort);
}

function Pagination({
  currentPage,
  totalPages,
  totalItems,
  onPageChange,
}: {
  readonly currentPage: number;
  readonly totalPages: number;
  readonly totalItems: number;
  readonly onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) {
    return null;
  }

  const firstItem = (currentPage - 1) * FEEDBACK_PER_PAGE + 1;
  const lastItem = Math.min(currentPage * FEEDBACK_PER_PAGE, totalItems);

  const pageStart = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
  const pageEnd = Math.min(totalPages, pageStart + 4);

  const pageNumbers = Array.from(
    { length: pageEnd - pageStart + 1 },
    (_, index) => pageStart + index,
  );

  return (
    <nav
      aria-label="Feedback pagination"
      className="mt-6 flex flex-col gap-4 rounded-xl border border-black bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm text-black">
        Showing {firstItem}–{lastItem} of {totalItems} feedback items
      </p>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => {
            onPageChange(currentPage - 1);
          }}
          className="rounded-lg border border-black bg-white px-3 py-2 text-xs font-bold text-black hover:border-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Previous
        </button>

        {pageNumbers.map((page) => (
          <button
            key={page}
            type="button"
            aria-current={page === currentPage ? "page" : undefined}
            onClick={() => {
              onPageChange(page);
            }}
            className={`min-w-9 rounded-lg border px-3 py-2 text-xs font-bold ${
              page === currentPage
                ? "border-blue-700 bg-blue-700 text-white"
                : "border-black bg-white text-black hover:border-blue-700 hover:bg-blue-100"
            }`}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          disabled={currentPage === totalPages}
          onClick={() => {
            onPageChange(currentPage + 1);
          }}
          className="rounded-lg border border-black bg-white px-3 py-2 text-xs font-bold text-black hover:border-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </nav>
  );
}

export default function FeedbackPage() {
  const [feedback, setFeedback] = useState<FeedbackRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>("all");
  const [sort, setSort] = useState<SortOption>("newest");

  const [currentPage, setCurrentPage] = useState(1);

  const [selected, setSelected] = useState<FeedbackRecord | null>(null);

  const [updating, setUpdating] = useState(false);

  const [statusAction, setStatusAction] = useState<{
    id: string;
    status: FeedbackModerationStatus;
  } | null>(null);

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    setError(null);

    const result = await fetchFeedback();

    setFeedback(result.data);
    setError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadFeedback();
  }, [loadFeedback]);

  const filteredFeedback = useMemo(
    () =>
      filterFeedback(
        feedback,
        search,
        statusFilter,
        typeFilter,
        ratingFilter,
        sort,
      ),
    [feedback, search, statusFilter, typeFilter, ratingFilter, sort],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredFeedback.length / FEEDBACK_PER_PAGE),
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedFeedback = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * FEEDBACK_PER_PAGE;

    return filteredFeedback.slice(startIndex, startIndex + FEEDBACK_PER_PAGE);
  }, [filteredFeedback, safeCurrentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, typeFilter, ratingFilter, sort]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const handleStatusChange = useCallback(
    async (id: string, status: FeedbackModerationStatus) => {
      setStatusAction({ id, status });
      setActionError(null);

      const result = await updateFeedbackStatus(id, status);

      if (result.error || !result.data) {
        setActionError(result.error ?? "Unable to update feedback status.");
        setStatusAction(null);
        return;
      }

      setFeedback((current) =>
        current.map((item) =>
          item.id === id
            ? {
                ...item,
                status: result.data?.status ?? status,
                updatedAt: result.data?.updatedAt ?? item.updatedAt,
              }
            : item,
        ),
      );

      setSelected((current) =>
        current?.id === id
          ? {
              ...current,
              status: result.data?.status ?? status,
              updatedAt: result.data?.updatedAt ?? current.updatedAt,
            }
          : current,
      );

      setStatusAction(null);
    },
    [],
  );

  const handleDelete = useCallback(async (item: FeedbackRecord) => {
    if (item.status !== "pending") {
      return;
    }

    const confirmed = window.confirm(
      `Delete feedback from ${item.name}? This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    setUpdating(true);
    setActionError(null);

    const result = await deleteFeedback(item.id);

    if (result.error) {
      setActionError(result.error);
      setUpdating(false);
      return;
    }

    setFeedback((current) =>
      current.filter((feedbackItem) => feedbackItem.id !== item.id),
    );

    setSelected((current) => (current?.id === item.id ? null : current));
    setUpdating(false);
  }, []);

  if (loading) {
    return (
      <section
        aria-labelledby="feedback-heading"
        style={{ fontFamily: "var(--font-dashboard)" }}
      >
        <PageHeader />
        <LoadingState />
      </section>
    );
  }

  if (error) {
    return (
      <section
        aria-labelledby="feedback-heading"
        style={{ fontFamily: "var(--font-dashboard)" }}
      >
        <PageHeader />

        <div className="mt-6">
          <ErrorState
            message={error}
            onRetry={() => {
              void loadFeedback();
            }}
          />
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="feedback-heading"
      className="space-y-8"
      style={{ fontFamily: "var(--font-dashboard)" }}
    >
      <PageHeader />

      <FeedbackSummary feedback={feedback} />

      {actionError ? (
        <div
          role="alert"
          className="rounded-lg border border-black bg-blue-100 px-4 py-3 text-sm font-semibold text-black"
        >
          {actionError}
        </div>
      ) : null}

      <FeedbackFilters
        search={search}
        statusFilter={statusFilter}
        typeFilter={typeFilter}
        ratingFilter={ratingFilter}
        sort={sort}
        onSearchChange={setSearch}
        onStatusChange={setStatusFilter}
        onTypeChange={setTypeFilter}
        onRatingChange={setRatingFilter}
        onSortChange={setSort}
      />

      <section aria-labelledby="feedback-list-heading">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2
              id="feedback-list-heading"
              className="text-lg font-bold text-black"
            >
              Feedback List
            </h2>

            <p className="mt-1 text-sm text-black">
              {filteredFeedback.length} feedback item
              {filteredFeedback.length === 1 ? "" : "s"} found
            </p>
          </div>

          <span className="rounded-full bg-blue-700 px-3 py-1 text-xs font-bold text-white">
            {filteredFeedback.length}
          </span>
        </div>

        {filteredFeedback.length === 0 ? (
          <EmptyState message="No feedback matches the current filters." />
        ) : (
          <>
            <div className="space-y-4">
              {paginatedFeedback.map((item) => (
                <FeedbackCard
                  key={item.id}
                  item={item}
                  onView={setSelected}
                  onStatusChange={handleStatusChange}
                  onDelete={(feedbackItem) => {
                    void handleDelete(feedbackItem);
                  }}
                  statusAction={statusAction}
                  updating={updating}
                />
              ))}
            </div>

            <Pagination
              currentPage={safeCurrentPage}
              totalPages={totalPages}
              totalItems={filteredFeedback.length}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </section>

      {selected ? (
        <FeedbackDetails
          item={selected}
          onClose={() => {
            setSelected(null);
          }}
        />
      ) : null}
    </section>
  );
}

function PageHeader() {
  return (
    <header>
      <h1 id="feedback-heading" className="text-2xl font-bold text-black">
        Admin Feedback
      </h1>

      <p className="mt-1 text-sm text-black">{PAGE_DESCRIPTION}</p>
    </header>
  );
}
