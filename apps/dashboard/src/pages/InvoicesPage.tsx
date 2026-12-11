import { useCallback, useEffect, useState } from "react";

import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import { type Invoice, fetchInvoices } from "../services/invoices";

function formatDate(value: string | null): string {
  if (!value) {
    return "—";
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatStatus(status: Invoice["status"]): string {
  switch (status) {
    case "pending":
      return "Pending";
    case "paid":
      return "Paid";
    case "void":
      return "Void";
    default:
      return status;
  }
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError(null);

    const result = await fetchInvoices();

    setInvoices(result.data);
    setError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadInvoices();
  }, [loadInvoices]);

  return (
    <section
      aria-labelledby="invoices-heading"
      style={{ fontFamily: "var(--font-dashboard)" }}
    >
      <header className="mb-6">
        <h1 id="invoices-heading" className="text-2xl font-bold text-black">
          Invoices
        </h1>

        <p className="mt-1 text-sm text-black">
          Review generated invoices and payment status.
        </p>
      </header>

      {loading ? <LoadingState /> : null}

      {!loading && error ? (
        <ErrorState message={error} onRetry={() => void loadInvoices()} />
      ) : null}

      {!loading && !error && invoices.length === 0 ? (
        <EmptyState message="No invoices yet." />
      ) : null}

      {!loading && !error && invoices.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border border-black bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Invoices, newest first</caption>

            <thead>
              <tr className="border-b border-black">
                <th scope="col" className="px-3 py-3 font-semibold text-black">
                  Invoice
                </th>

                <th scope="col" className="px-3 py-3 font-semibold text-black">
                  Amount
                </th>

                <th scope="col" className="px-3 py-3 font-semibold text-black">
                  Status
                </th>

                <th scope="col" className="px-3 py-3 font-semibold text-black">
                  Issued
                </th>

                <th scope="col" className="px-3 py-3 font-semibold text-black">
                  Due
                </th>

                <th scope="col" className="px-3 py-3 font-semibold text-black">
                  Paid
                </th>

                <th scope="col" className="px-3 py-3 font-semibold text-black">
                  Booking ID
                </th>
              </tr>
            </thead>

            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice.id} className="align-top hover:bg-blue-100">
                  <td className="border-b border-black px-3 py-3 font-semibold text-black">
                    {invoice.invoiceNumber}
                  </td>

                  <td className="border-b border-black px-3 py-3 font-semibold text-black">
                    {formatPrice(invoice.amount, invoice.currency)}
                  </td>

                  <td className="border-b border-black px-3 py-3">
                    <span className="inline-flex rounded-full bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white">
                      {formatStatus(invoice.status)}
                    </span>
                  </td>

                  <td className="whitespace-nowrap border-b border-black px-3 py-3 text-black">
                    {formatDate(invoice.issuedAt)}
                  </td>

                  <td className="whitespace-nowrap border-b border-black px-3 py-3 text-black">
                    {formatDate(invoice.dueAt)}
                  </td>

                  <td className="whitespace-nowrap border-b border-black px-3 py-3 text-black">
                    {formatDate(invoice.paidAt)}
                  </td>

                  <td className="border-b border-black px-3 py-3 font-mono text-xs text-black">
                    {invoice.bookingId}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
