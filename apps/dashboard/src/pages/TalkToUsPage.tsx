import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import {
  fetchTalkToUsRequests,
  formatTalkToUsDate,
  getTalkToUsAudienceLabel,
  getTalkToUsChannelLabel,
  getTalkToUsStatusLabel,
  type TalkToUsAudience,
  type TalkToUsChannel,
  type TalkToUsRecord,
  type TalkToUsStatus,
} from "../services/talkToUs";

type ChannelFilter = "all" | TalkToUsChannel;
type StatusFilter = "all" | TalkToUsStatus;

const TALK_TO_US_PER_PAGE = 20;

const channelFilters: Array<{
  id: ChannelFilter;
  label: string;
}> = [
  {
    id: "all",
    label: "All Channels",
  },
  {
    id: "message",
    label: "Message Us",
  },
  {
    id: "call",
    label: "Call Us",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
  },
];

const statusFilters: Array<{
  id: StatusFilter;
  label: string;
}> = [
  {
    id: "all",
    label: "All Statuses",
  },
  {
    id: "pending",
    label: "Pending",
  },
  {
    id: "completed",
    label: "Completed",
  },
  {
    id: "failed",
    label: "Failed",
  },
];

function channelClasses(channel: TalkToUsChannel): string {
  switch (channel) {
    case "message":
      return "bg-blue-100 text-black";
    case "call":
      return "bg-blue-100 text-black";
    case "whatsapp":
      return "bg-blue-100 text-black";
    default:
      return "bg-white text-black";
  }
}

function statusClasses(status: TalkToUsStatus): string {
  switch (status) {
    case "pending":
      return "bg-blue-100 text-blue-700";
    case "completed":
      return "bg-blue-700 text-white";
    case "failed":
      return "bg-black text-white";
    default:
      return "bg-white text-black";
  }
}

function audienceClasses(audience: TalkToUsAudience): string {
  switch (audience) {
    case "founder":
      return "bg-blue-100 text-blue-700";
    case "organization":
      return "bg-blue-700 text-white";
    default:
      return "bg-white text-black";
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

function getPrimaryContent(item: TalkToUsRecord): string {
  if (item.channel === "message") {
    return item.message ?? "—";
  }

  if (item.channel === "call") {
    return item.callReason ?? "—";
  }

  return item.whatsappMessage ?? "—";
}

function getRequestCount(
  requests: TalkToUsRecord[],
  predicate: (request: TalkToUsRecord) => boolean,
): number {
  return requests.filter(predicate).length;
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

  const firstItem = (currentPage - 1) * TALK_TO_US_PER_PAGE + 1;
  const lastItem = Math.min(currentPage * TALK_TO_US_PER_PAGE, totalItems);

  const pageStart = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
  const pageEnd = Math.min(totalPages, pageStart + 4);

  const pageNumbers = Array.from(
    { length: pageEnd - pageStart + 1 },
    (_, index) => pageStart + index,
  );

  return (
    <nav
      aria-label="Talk To Us pagination"
      className="mt-6 flex flex-col gap-4 rounded-xl border-2 border-blue-700 bg-blue-100 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm text-black">
        Showing {firstItem}–{lastItem} of {totalItems} request
        {totalItems === 1 ? "" : "s"}
      </p>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => {
            onPageChange(currentPage - 1);
          }}
          className="rounded-lg border-2 border-blue-700 bg-white px-3 py-2 text-xs font-bold text-black transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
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
            className={`min-w-9 rounded-lg border-2 px-3 py-2 text-xs font-bold transition ${
              page === currentPage
                ? "border-blue-700 bg-blue-700 text-white"
                : "border-blue-700 bg-white text-black hover:bg-blue-100"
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
          className="rounded-lg border-2 border-blue-700 bg-white px-3 py-2 text-xs font-bold text-black transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </nav>
  );
}

export default function TalkToUsPage() {
  const [requests, setRequests] = useState<TalkToUsRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selected, setSelected] = useState<TalkToUsRecord | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const loadRequests = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError(null);

    try {
      const result = await fetchTalkToUsRequests();

      setRequests(result.data);
      setError(result.error);
    } finally {
      if (isRefresh) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const filteredRequests = useMemo(
    () =>
      requests.filter((request) => {
        const channelMatches =
          channelFilter === "all" || request.channel === channelFilter;

        const statusMatches =
          statusFilter === "all" || request.status === statusFilter;

        return channelMatches && statusMatches;
      }),
    [requests, channelFilter, statusFilter],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRequests.length / TALK_TO_US_PER_PAGE),
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedRequests = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * TALK_TO_US_PER_PAGE;

    return filteredRequests.slice(startIndex, startIndex + TALK_TO_US_PER_PAGE);
  }, [filteredRequests, safeCurrentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [channelFilter, statusFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const counts = useMemo(
    () => ({
      all: requests.length,
      message: getRequestCount(
        requests,
        (request) => request.channel === "message",
      ),
      call: getRequestCount(requests, (request) => request.channel === "call"),
      pending: getRequestCount(
        requests,
        (request) => request.status === "pending",
      ),
    }),
    [requests],
  );

  const handleRefresh = () => {
    void loadRequests(true);
  };

  const handleRetry = () => {
    void loadRequests();
  };

  return (
    <section
      aria-labelledby="talk-to-us-heading"
      style={{ fontFamily: "var(--font-dashboard)" }}
    >
      <TalkToUsHeader
        loading={loading}
        refreshing={refreshing}
        onRefresh={handleRefresh}
      />

      {!loading && !error ? <SummaryCards counts={counts} /> : null}

      <TalkToUsFilters
        channelFilter={channelFilter}
        statusFilter={statusFilter}
        onChannelChange={setChannelFilter}
        onStatusChange={setStatusFilter}
      />

      {loading ? <LoadingState /> : null}

      {!loading && error ? (
        <ErrorState message={error} onRetry={handleRetry} />
      ) : null}

      {!loading && !error && filteredRequests.length === 0 ? (
        <EmptyState message="No Talk To Us requests match the selected filters." />
      ) : null}

      {!loading && !error && filteredRequests.length > 0 ? (
        <>
          <TalkToUsTable requests={paginatedRequests} onView={setSelected} />

          <Pagination
            currentPage={safeCurrentPage}
            totalPages={totalPages}
            totalItems={filteredRequests.length}
            onPageChange={setCurrentPage}
          />
        </>
      ) : null}

      {selected ? (
        <TalkToUsDialog request={selected} onClose={() => setSelected(null)} />
      ) : null}
    </section>
  );
}

function TalkToUsHeader({
  loading,
  refreshing,
  onRefresh,
}: {
  readonly loading: boolean;
  readonly refreshing: boolean;
  readonly onRefresh: () => void;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 id="talk-to-us-heading" className="text-2xl font-bold text-white">
          Talk To Us
        </h1>

        <p className="mt-1 text-sm text-black">
          Review and manage conversations submitted through Cup&Commit Talk To
          Us.
        </p>
      </div>

      <button
        type="button"
        onClick={onRefresh}
        disabled={loading || refreshing}
        className="rounded-lg border-2 border-blue-700 bg-white px-4 py-2.5 text-sm font-bold text-black transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {refreshing ? "Refreshing..." : "Refresh"}
      </button>
    </header>
  );
}

function SummaryCards({
  counts,
}: {
  readonly counts: {
    all: number;
    message: number;
    call: number;
    pending: number;
  };
}) {
  return (
    <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <SummaryCard label="Total" value={counts.all} />
      <SummaryCard label="Pending" value={counts.pending} />
      <SummaryCard label="Messages" value={counts.message} />
      <SummaryCard label="Calls" value={counts.call} />
    </div>
  );
}

function TalkToUsFilters({
  channelFilter,
  statusFilter,
  onChannelChange,
  onStatusChange,
}: {
  readonly channelFilter: ChannelFilter;
  readonly statusFilter: StatusFilter;
  readonly onChannelChange: (value: ChannelFilter) => void;
  readonly onStatusChange: (value: StatusFilter) => void;
}) {
  return (
    <div className="mb-6 grid gap-4 lg:grid-cols-2">
      <div>
        <label
          htmlFor="talk-to-us-channel-filter"
          className="mb-2 block text-xs font-bold uppercase tracking-wide text-black"
        >
          Channel
        </label>

        <select
          id="talk-to-us-channel-filter"
          value={channelFilter}
          onChange={(event) => {
            onChannelChange(event.target.value as ChannelFilter);
          }}
          className="w-full rounded-lg border-2 border-blue-700 bg-blue-100 px-3 py-2.5 text-sm text-white outline-none transition focus:bg-blue-700"
        >
          {channelFilters.map((filter) => (
            <option
              key={filter.id}
              value={filter.id}
              className="bg-blue-100 text-black"
            >
              {filter.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="talk-to-us-status-filter"
          className="mb-2 block text-xs font-bold uppercase tracking-wide text-black"
        >
          Status
        </label>

        <select
          id="talk-to-us-status-filter"
          value={statusFilter}
          onChange={(event) => {
            onStatusChange(event.target.value as StatusFilter);
          }}
          className="w-full rounded-lg border-2 border-blue-700 bg-blue-100 px-3 py-2.5 text-sm text-white outline-none transition focus:bg-blue-700"
        >
          {statusFilters.map((filter) => (
            <option
              key={filter.id}
              value={filter.id}
              className="bg-blue-100 text-black"
            >
              {filter.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function TalkToUsTable({
  requests,
  onView,
}: {
  readonly requests: TalkToUsRecord[];
  readonly onView: (request: TalkToUsRecord) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border-2 border-blue-700 bg-blue-100">
      <table className="w-full min-w-300 text-left text-sm">
        <caption className="sr-only">Talk To Us requests, newest first</caption>

        <thead>
          <tr className="border-b-2 border-blue-700">
            <TableHeading>Contact</TableHeading>
            <TableHeading>Channel</TableHeading>
            <TableHeading>Audience</TableHeading>
            <TableHeading>Context</TableHeading>
            <TableHeading>Request</TableHeading>
            <TableHeading>Status</TableHeading>
            <TableHeading>Created</TableHeading>
            <TableHeading>Action</TableHeading>
          </tr>
        </thead>

        <tbody>
          {requests.map((request) => (
            <TalkToUsRow key={request.id} request={request} onView={onView} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TableHeading({ children }: { readonly children: React.ReactNode }) {
  return (
    <th scope="col" className="px-4 py-4 font-bold text-white">
      {children}
    </th>
  );
}

function TalkToUsRow({
  request,
  onView,
}: {
  readonly request: TalkToUsRecord;
  readonly onView: (request: TalkToUsRecord) => void;
}) {
  return (
    <tr className="border-b border-blue-700/50 align-top transition hover:bg-blue-700/10">
      <td className="px-4 py-4">
        <div className="flex min-w-52 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-blue-700 text-sm font-bold text-white">
            {getInitials(request.name)}
          </div>

          <div className="min-w-0">
            <p className="font-bold text-white">{request.name}</p>

            <p className="mt-1 text-xs text-blue-700">{request.email}</p>
          </div>
        </div>
      </td>

      <td className="px-4 py-4">
        <Badge className={channelClasses(request.channel)}>
          {getTalkToUsChannelLabel(request.channel)}
        </Badge>
      </td>

      <td className="px-4 py-4">
        <Badge className={audienceClasses(request.audience)}>
          {getTalkToUsAudienceLabel(request.audience)}
        </Badge>
      </td>

      <td className="max-w-56 px-4 py-4">
        <p className="font-bold text-white">{request.serviceContext}</p>
      </td>

      <td className="max-w-[320px] px-4 py-4">
        {request.channel === "message" && request.subject ? (
          <p className="font-bold text-white">{request.subject}</p>
        ) : null}

        <p className="mt-1 line-clamp-3 text-sm leading-6 text-blue-700">
          {getPrimaryContent(request)}
        </p>
      </td>

      <td className="px-4 py-4">
        <Badge className={statusClasses(request.status)}>
          {getTalkToUsStatusLabel(request.status)}
        </Badge>
      </td>

      <td className="whitespace-nowrap px-4 py-4 text-xs text-blue-100">
        {formatTalkToUsDate(request.createdAt)}
      </td>

      <td className="px-4 py-4">
        <button
          type="button"
          onClick={() => onView(request)}
          className="rounded-lg border-2 border-blue-700 bg-white px-3 py-2 text-xs font-bold text-black transition hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2 focus:ring-offset-black"
        >
          View
        </button>
      </td>
    </tr>
  );
}

function Badge({
  children,
  className,
}: {
  readonly children: React.ReactNode;
  readonly className: string;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${className}`}
    >
      {children}
    </span>
  );
}

function TalkToUsDialog({
  request,
  onClose,
}: {
  readonly request: TalkToUsRecord;
  readonly onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  const closeDialog = () => {
    const dialog = dialogRef.current;

    if (dialog?.open) {
      dialog.close();
    }

    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="talk-to-us-modal-heading"
      onCancel={onClose}
      className="m-auto max-h-[92vh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-2xl border-2 border-blue-700 bg-white p-0 text-black shadow-2xl backdrop:bg-black/80"
    >
      <div>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b-2 border-blue-700 bg-white px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
              Talk To Us Request
            </p>

            <h2
              id="talk-to-us-modal-heading"
              className="mt-1 truncate text-xl font-bold"
            >
              {request.referenceId}
            </h2>
          </div>

          <button
            type="button"
            onClick={closeDialog}
            className="ml-4 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-2xl font-bold text-blue-700 transition hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
            aria-label="Close Talk To Us request"
          >
            ×
          </button>
        </div>

        <div className="space-y-6 p-5">
          <RequestOverview request={request} />

          <RequestContent request={request} />

          <div className="rounded-xl border-2 border-blue-700 bg-blue-100 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
              Last Updated
            </p>

            <p className="mt-1 text-sm font-semibold text-black">
              {formatTalkToUsDate(request.updatedAt)}
            </p>
          </div>
        </div>

        <div className="flex justify-end border-t-2 border-blue-700 bg-blue-100 px-5 py-4">
          <button
            type="button"
            onClick={closeDialog}
            className="rounded-lg border-2 border-blue-700 bg-white px-4 py-3 text-sm font-bold text-black transition hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}

function RequestOverview({ request }: { readonly request: TalkToUsRecord }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <DetailItem label="Name" value={request.name} />

      <DetailItem label="Email" value={request.email} />

      <DetailItem label="Reference ID" value={request.referenceId} mono />

      <DetailItem
        label="Created"
        value={formatTalkToUsDate(request.createdAt)}
      />

      <DetailItem
        label="Channel"
        value={getTalkToUsChannelLabel(request.channel)}
      />

      <DetailItem
        label="Audience"
        value={getTalkToUsAudienceLabel(request.audience)}
      />

      <DetailItem label="Cup&Commit Context" value={request.serviceContext} />

      <DetailItem
        label="Status"
        value={getTalkToUsStatusLabel(request.status)}
      />
    </div>
  );
}

function RequestContent({ request }: { readonly request: TalkToUsRecord }) {
  switch (request.channel) {
    case "message":
      return (
        <div className="space-y-5">
          <DetailBlock label="Subject" value={request.subject} />

          <DetailBlock label="Message" value={request.message} />
        </div>
      );

    case "call":
      return (
        <div className="space-y-5">
          <DetailBlock label="Call Reason" value={request.callReason} />

          <DetailBlock label="Call Notes" value={request.callNotes} />
        </div>
      );

    case "whatsapp":
      return (
        <DetailBlock label="WhatsApp Message" value={request.whatsappMessage} />
      );

    default:
      return null;
  }
}

function SummaryCard({
  label,
  value,
}: {
  readonly label: string;
  readonly value: number;
}) {
  return (
    <div className="rounded-xl border-2 border-blue-700 bg-blue-100 p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-blue-100">
        {label}
      </p>

      <p className="mt-2 text-2xl font-bold text-white">{value}</p>
    </div>
  );
}

function DetailItem({
  label,
  value,
  mono = false,
}: {
  readonly label: string;
  readonly value: string;
  readonly mono?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
        {label}
      </p>

      <p
        className={`mt-1 wrap-break-word text-sm ${
          mono ? "font-mono text-xs" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function DetailBlock({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string | null;
}) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
        {label}
      </p>

      <div className="mt-2 rounded-xl border-2 border-blue-700 bg-blue-100 p-4">
        <p className="whitespace-pre-wrap text-sm leading-7 text-black">
          {value?.trim() || "Not provided."}
        </p>
      </div>
    </div>
  );
}
