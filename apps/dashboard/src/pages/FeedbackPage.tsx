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
  updateFeedback,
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

type EditorState = {
  rating: number;
  communications: number;
  timelines: number;
  knowledge: number;
  value: number;
  tags: string;
  outcome: string;
  content: string;
};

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

const PAGE_DESCRIPTION =
  "Manage ratings, NPS feedback, complaints, and suggestions.";

function statusClasses(status: FeedbackStatus): string {
  switch (status) {
    case "pending":
      return "bg-yellow-600 text-white";

    case "approved":
      return "bg-green-700 text-white";

    case "rejected":
      return "bg-red-700 text-white";

    default:
      return "bg-gray-700 text-white";
  }
}

function typeClasses(type: FeedbackType): string {
  switch (type) {
    case "complaint":
      return "bg-red-700 text-white";

    case "suggestion":
      return "bg-purple-700 text-white";

    case "score":
      return "bg-blue-700 text-white";

    case "rate":
      return "bg-green-700 text-white";

    default:
      return "bg-gray-700 text-white";
  }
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

function createEditorState(item: FeedbackRecord): EditorState {
  return {
    rating: item.rating ?? 5,
    communications: item.communications ?? item.rating ?? 5,
    timelines: item.timelines ?? item.rating ?? 5,
    knowledge: item.knowledge ?? item.rating ?? 5,
    value: item.value ?? item.rating ?? 5,
    tags: item.tags.join(", "),
    outcome: item.outcome ?? "",
    content: item.content,
  };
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
    <article className="rounded-xl border border-gray-800 bg-gray-900 p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </p>

      <p className="mt-2 text-3xl font-bold text-white">{value}</p>

      <p className="mt-1 text-xs text-gray-500">{helper}</p>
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
      nps: nps === null ? "—" : `${nps}`,
      complaints: feedback.filter((item) => item.type === "complaint").length,
      suggestions: feedback.filter((item) => item.type === "suggestion").length,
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
    return <span className="text-sm text-gray-500">No rating</span>;
  }

  return (
    <span
      className="text-lg tracking-wide text-blue-500"
      aria-label={`${rating} out of 5 stars`}
    >
      {"★".repeat(rating)}
      <span className="text-gray-700">
        {"★".repeat(Math.max(0, 5 - rating))}
      </span>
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
    <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <div>
          <label
            htmlFor="feedback-search"
            className="mb-2 block text-sm font-semibold text-gray-300"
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
            className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white placeholder:text-gray-600 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div>
          <label
            htmlFor="feedback-status"
            className="mb-2 block text-sm font-semibold text-gray-300"
          >
            Status
          </label>

          <select
            id="feedback-status"
            value={statusFilter}
            onChange={(event) => {
              onStatusChange(event.target.value as StatusFilter);
            }}
            className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
            className="mb-2 block text-sm font-semibold text-gray-300"
          >
            Type
          </label>

          <select
            id="feedback-type"
            value={typeFilter}
            onChange={(event) => {
              onTypeChange(event.target.value as TypeFilter);
            }}
            className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
            className="mb-2 block text-sm font-semibold text-gray-300"
          >
            Rating
          </label>

          <select
            id="feedback-rating"
            value={ratingFilter}
            onChange={(event) => {
              onRatingChange(event.target.value as RatingFilter);
            }}
            className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">All Ratings</option>
            <option value="rated">Rated</option>
            <option value="unrated">Unrated</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="feedback-sort"
            className="mb-2 block text-sm font-semibold text-gray-300"
          >
            Sort
          </label>

          <select
            id="feedback-sort"
            value={sort}
            onChange={(event) => {
              onSortChange(event.target.value as SortOption);
            }}
            className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
    <article className="rounded-xl border border-gray-800 bg-gray-900 p-5 transition-colors hover:border-blue-700">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-sm font-bold text-white">
            {getInitials(item.name)}
          </div>

          <div>
            <h3 className="font-bold text-white">{item.name}</h3>

            <p className="mt-1 text-sm text-gray-400">{item.email}</p>

            <p className="mt-1 text-xs text-gray-500">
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
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Rating
          </p>

          <div className="mt-1">
            <StarRating rating={item.rating} />
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            NPS Score
          </p>

          <p className="mt-1 text-lg font-bold text-white">
            {item.score ?? "—"}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Source
          </p>

          <p className="mt-1 text-sm text-gray-300">
            {getFeedbackSourceLabel(item.source)}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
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
              <span className="text-sm text-gray-500">No tags</span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-gray-800 pt-4">
        <p className="line-clamp-3 text-sm leading-6 text-gray-300">
          {item.content}
        </p>
      </div>

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            onView(item);
          }}
          className="rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-xs font-bold text-gray-200 hover:border-blue-600 hover:text-white"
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
              className="rounded-lg bg-green-700 px-3 py-2 text-xs font-bold text-white hover:bg-green-600 disabled:opacity-50"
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
              className="rounded-lg bg-red-700 px-3 py-2 text-xs font-bold text-white hover:bg-red-600 disabled:opacity-50"
            >
              {statusAction?.id === item.id &&
              statusAction.status === "rejected"
                ? "Rejecting..."
                : "Reject"}
            </button>

            <button
              type="button"
              disabled={updating}
              onClick={() => {
                onDelete(item);
              }}
              className="rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-xs font-bold text-gray-300 hover:border-red-600 hover:text-white disabled:opacity-50"
            >
              Delete
            </button>
          </>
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

  const [selected, setSelected] = useState<FeedbackRecord | null>(null);

  const [editing, setEditing] = useState(false);

  const [editor, setEditor] = useState<EditorState | null>(null);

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

  const openView = (item: FeedbackRecord) => {
    setSelected(item);
    setEditing(false);
    setEditor(createEditorState(item));
    setActionError(null);
  };

  const closeModal = () => {
    if (updating) {
      return;
    }

    setSelected(null);
    setEditing(false);
    setEditor(null);
  };

  const handleSave = async () => {
    if (!selected || !editor) {
      return;
    }

    setUpdating(true);
    setActionError(null);

    const tags = editor.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const result = await updateFeedback(selected.id, {
      rating: editor.rating,
      communications: editor.communications,
      timelines: editor.timelines,
      knowledge: editor.knowledge,
      value: editor.value,
      tags,
      outcome: editor.outcome.trim(),
      content: editor.content.trim(),
    });

    if (result.error || !result.data) {
      setActionError(result.error ?? "Feedback could not be updated.");
      setUpdating(false);
      return;
    }

    setFeedback((current) =>
      current.map((item) => (item.id === result.data?.id ? result.data : item)),
    );

    setSelected(result.data);
    setEditor(createEditorState(result.data));
    setEditing(false);
    setUpdating(false);
  };

  const handleStatusChange = async (
    id: string,
    status: FeedbackModerationStatus,
  ) => {
    setStatusAction({ id, status });
    setActionError(null);

    const result = await updateFeedbackStatus(id, status);

    if (result.error || !result.data) {
      setActionError(result.error ?? "Feedback status could not be updated.");
      setStatusAction(null);
      return;
    }

    setFeedback((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              status: result.data!.status,
              updatedAt: result.data!.updatedAt,
            }
          : item,
      ),
    );

    if (selected?.id === id) {
      setSelected((current) =>
        current
          ? {
              ...current,
              status: result.data!.status,
              updatedAt: result.data!.updatedAt,
            }
          : current,
      );

      if (result.data.status !== "pending") {
        setEditing(false);
      }
    }

    setStatusAction(null);
  };

  const handleDelete = async (item: FeedbackRecord) => {
    if (item.status !== "pending") {
      return;
    }

    const confirmed = window.confirm(`Delete feedback from ${item.name}?`);

    if (!confirmed) {
      return;
    }

    setActionError(null);
    setUpdating(true);

    const result = await deleteFeedback(item.id);

    if (result.error) {
      setActionError(result.error);
      setUpdating(false);
      return;
    }

    setFeedback((current) =>
      current.filter((feedbackItem) => feedbackItem.id !== item.id),
    );

    if (selected?.id === item.id) {
      setSelected(null);
      setEditing(false);
      setEditor(null);
    }

    setUpdating(false);
  };

  if (loading) {
    return (
      <section aria-labelledby="feedback-heading">
        <header className="mb-6">
          <h1 id="feedback-heading" className="text-2xl font-bold text-white">
            Admin Feedback
          </h1>

          <p className="mt-1 text-sm text-gray-400">{PAGE_DESCRIPTION}</p>
        </header>

        <LoadingState />
      </section>
    );
  }

  if (error) {
    return (
      <section aria-labelledby="feedback-heading">
        <header className="mb-6">
          <h1 id="feedback-heading" className="text-2xl font-bold text-white">
            Admin Feedback
          </h1>

          <p className="mt-1 text-sm text-gray-400">{PAGE_DESCRIPTION}</p>
        </header>

        <ErrorState
          message={error}
          onRetry={() => {
            void loadFeedback();
          }}
        />
      </section>
    );
  }

  return (
    <>
      <section aria-labelledby="feedback-heading" className="space-y-8">
        <header>
          <h1 id="feedback-heading" className="text-2xl font-bold text-white">
            Admin Feedback
          </h1>

          <p className="mt-1 text-sm text-gray-400">{PAGE_DESCRIPTION}</p>
        </header>

        <FeedbackSummary feedback={feedback} />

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

        {actionError ? (
          <div className="rounded-xl border border-red-700 bg-red-950 px-4 py-3 text-sm font-semibold text-red-200">
            {actionError}
          </div>
        ) : null}

        <section aria-labelledby="feedback-list-heading">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2
                id="feedback-list-heading"
                className="text-lg font-bold text-white"
              >
                Feedback List
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                {filteredFeedback.length} feedback
                {filteredFeedback.length === 1 ? "" : " items"} found
              </p>
            </div>

            <span className="rounded-full bg-blue-700 px-3 py-1 text-xs font-bold text-white">
              {filteredFeedback.length}
            </span>
          </div>

          {filteredFeedback.length === 0 ? (
            <EmptyState message="No feedback matches the current filters." />
          ) : (
            <div className="space-y-4">
              {filteredFeedback.map((item) => (
                <FeedbackCard
                  key={item.id}
                  item={item}
                  onView={openView}
                  onStatusChange={(id, status) => {
                    void handleStatusChange(id, status);
                  }}
                  onDelete={(itemToDelete) => {
                    void handleDelete(itemToDelete);
                  }}
                  statusAction={statusAction}
                  updating={updating}
                />
              ))}
            </div>
          )}
        </section>
      </section>

      {selected && editor ? (
        <>
          <div
            className="fixed inset-0 z-50 bg-black/80"
            aria-hidden="true"
            onClick={closeModal}
          />

          <dialog
            open
            aria-modal="true"
            aria-labelledby="feedback-modal-heading"
            className="fixed inset-0 z-50 m-auto max-h-[92vh] w-[94vw] max-w-3xl overflow-y-auto rounded-2xl border-2 border-blue-700 bg-white p-0 text-black"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b-2 border-blue-700 bg-white px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                  Feedback Detail
                </p>

                <h2
                  id="feedback-modal-heading"
                  className="mt-1 text-xl font-bold"
                >
                  {selected.name}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-2xl font-bold text-blue-700 hover:bg-blue-100"
                aria-label="Close feedback"
              >
                ×
              </button>
            </div>

            <div className="space-y-6 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    Email
                  </p>

                  <p className="mt-1 text-sm">{selected.email}</p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    Type
                  </p>

                  <p className="mt-1 text-sm font-bold">
                    {getFeedbackTypeLabel(selected.type)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    Source
                  </p>

                  <p className="mt-1 text-sm">
                    {getFeedbackSourceLabel(selected.source)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    NPS Score
                  </p>

                  <p className="mt-1 text-sm font-bold">
                    {selected.score ?? "Not provided"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    Rating
                  </p>

                  <div className="mt-1">
                    <StarRating rating={selected.rating} />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    Status
                  </p>

                  <span
                    className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-bold ${statusClasses(
                      selected.status,
                    )}`}
                  >
                    {selected.status}
                  </span>
                </div>
              </div>

              {editing && selected.status === "pending" ? (
                <>
                  <div>
                    <p className="text-sm font-bold">Overall Rating</p>

                    <div className="mt-2 flex gap-1">
                      {Array.from({ length: 5 }, (_, index) => {
                        const rating = index + 1;

                        return (
                          <button
                            key={rating}
                            type="button"
                            onClick={() => {
                              setEditor((current) =>
                                current
                                  ? {
                                      ...current,
                                      rating,
                                    }
                                  : current,
                              );
                            }}
                            className={`text-2xl ${
                              rating <= editor.rating
                                ? "text-blue-700"
                                : "text-gray-300"
                            }`}
                            aria-label={`${rating} star${
                              rating === 1 ? "" : "s"
                            }`}
                          >
                            ★
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="feedback-content"
                      className="text-sm font-bold"
                    >
                      Feedback
                    </label>

                    <textarea
                      id="feedback-content"
                      value={editor.content}
                      onChange={(event) => {
                        setEditor((current) =>
                          current
                            ? {
                                ...current,
                                content: event.target.value,
                              }
                            : current,
                        );
                      }}
                      rows={6}
                      className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-700"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="feedback-tags"
                      className="text-sm font-bold"
                    >
                      Tags
                    </label>

                    <input
                      id="feedback-tags"
                      value={editor.tags}
                      onChange={(event) => {
                        setEditor((current) =>
                          current
                            ? {
                                ...current,
                                tags: event.target.value,
                              }
                            : current,
                        );
                      }}
                      placeholder="delivery, quality, communication"
                      className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-700"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="feedback-outcome"
                      className="text-sm font-bold"
                    >
                      Outcome
                    </label>

                    <textarea
                      id="feedback-outcome"
                      value={editor.outcome}
                      onChange={(event) => {
                        setEditor((current) =>
                          current
                            ? {
                                ...current,
                                outcome: event.target.value,
                              }
                            : current,
                        );
                      }}
                      rows={4}
                      className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-700"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                      Content
                    </p>

                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
                      {selected.content}
                    </p>
                  </div>

                  {selected.outcome ? (
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                        Outcome
                      </p>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
                        {selected.outcome}
                      </p>
                    </div>
                  ) : null}
                </>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    Communications
                  </p>

                  <p className="mt-1 text-sm">
                    {selected.communications ?? "Not provided"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    Timelines
                  </p>

                  <p className="mt-1 text-sm">
                    {selected.timelines ?? "Not provided"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    Knowledge
                  </p>

                  <p className="mt-1 text-sm">
                    {selected.knowledge ?? "Not provided"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    Value
                  </p>

                  <p className="mt-1 text-sm">
                    {selected.value ?? "Not provided"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-gray-200 pt-4">
                {editing && selected.status === "pending" ? (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => {
                      void handleSave();
                    }}
                    className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-600 disabled:opacity-50"
                  >
                    {updating ? "Saving..." : "Save Changes"}
                  </button>
                ) : null}

                {selected.status === "pending" ? (
                  <>
                    <button
                      type="button"
                      disabled={statusAction !== null}
                      onClick={() => {
                        void handleStatusChange(selected.id, "approved");
                      }}
                      className="rounded-lg bg-green-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                    >
                      Approve
                    </button>

                    <button
                      type="button"
                      disabled={statusAction !== null}
                      onClick={() => {
                        void handleStatusChange(selected.id, "rejected");
                      }}
                      className="rounded-lg bg-red-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </>
                ) : null}

                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-bold text-black hover:bg-gray-100"
                >
                  Close
                </button>
              </div>
            </div>
          </dialog>
        </>
      ) : null}
    </>
  );
}
