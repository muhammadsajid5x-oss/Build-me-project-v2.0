import { useCallback, useEffect, useMemo, useState } from "react";

import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import {
  fetchUserDirectory,
  type UserDirectory,
} from "../services/userDirectory";

function formatCreatedDate(value: string): string {
  return new Date(value).toLocaleDateString();
}

export default function UserDirectoryPage() {
  const [directory, setDirectory] = useState<UserDirectory | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setDirectory(await fetchUserDirectory());
    } catch {
      setDirectory(null);
      setError("The user directory could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    return (directory?.users ?? []).filter((user) =>
      user.name.toLocaleLowerCase().includes(query),
    );
  }, [directory?.users, search]);

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  if (!directory) {
    return <EmptyState message="The user directory is not available." />;
  }

  return (
    <section
      aria-labelledby="users-heading"
      className="space-y-6"
      style={{ fontFamily: "var(--font-dashboard)" }}
    >
      <header>
        <h1 id="users-heading" className="text-2xl font-bold text-black">
          Users
        </h1>
        <p className="mt-1 text-sm text-black">
          Read-only directory of dashboard users.
        </p>
      </header>

      <article className="rounded-xl border border-black bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-black">
          Total users
        </p>
        <p className="mt-2 text-3xl font-bold text-black">{directory.total}</p>
      </article>

      <section className="overflow-hidden rounded-xl border border-black bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black p-5">
          <div>
            <h2 className="text-lg font-bold text-black">User directory</h2>
            <p className="mt-1 text-sm text-black">
              Emails, roles, and account controls are restricted to
              administrators.
            </p>
          </div>
          <div className="w-full sm:max-w-sm">
            <label htmlFor="user-directory-search" className="sr-only">
              Search users by name
            </label>
            <input
              id="user-directory-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search users by name"
              className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:ring-2"
              style={{
                backgroundColor: "var(--bg-input)",
                color: "var(--text-primary)",
                borderColor: "var(--border-primary)",
              }}
            />
          </div>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="p-6">
            <EmptyState
              message={
                search.trim()
                  ? "No users match your search."
                  : "No users are available."
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="px-5 py-3 font-semibold">User</th>
                  <th className="px-5 py-3 font-semibold">Member since</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="border-t border-black">
                    <td className="px-5 py-4 font-medium text-black">
                      {user.name}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-black">
                      {formatCreatedDate(user.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
