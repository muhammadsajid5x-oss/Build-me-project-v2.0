import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
  type SubmitEvent,
} from "react";

import { useAuth } from "../auth/AuthContext";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import {
  createAdminUser,
  deleteAdminUser,
  fetchAdminUsers,
  formatAdminUserDate,
  updateAdminUserPassword,
  updateAdminUserRole,
  type AdminUser,
  type AdminUserRole,
  type CreateAdminUserInput,
} from "../services/adminUsers";

type CreateFormErrors = Partial<Record<keyof CreateAdminUserInput, string>>;

type PasswordForm = {
  password: string;
  confirmPassword: string;
};

const INITIAL_CREATE_FORM: CreateAdminUserInput = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  role: "normal",
};

const INITIAL_PASSWORD_FORM: PasswordForm = {
  password: "",
  confirmPassword: "",
};

const MIN_PASSWORD_LENGTH = 8;

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    admins: 0,
    normalUsers: 0,
  });

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] =
    useState<CreateAdminUserInput>(INITIAL_CREATE_FORM);
  const [createErrors, setCreateErrors] = useState<CreateFormErrors>({});
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [passwordUser, setPasswordUser] = useState<AdminUser | null>(null);
  const [passwordForm, setPasswordForm] = useState<PasswordForm>(
    INITIAL_PASSWORD_FORM,
  );
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [roleUpdatingUserId, setRoleUpdatingUserId] = useState<string | null>(
    null,
  );
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);

    const result = await fetchAdminUsers();

    if (result.error || !result.data) {
      setError(result.error ?? "Users could not be loaded.");
      setLoading(false);
      return;
    }

    setUsers(result.data.users);
    setSummary(result.data.summary);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (!createOpen && !passwordUser) {
      return;
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return;
      }

      if (createOpen && !createLoading) {
        closeCreateModal();
      }

      if (passwordUser && !passwordLoading) {
        closePasswordModal();
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [createOpen, createLoading, passwordUser, passwordLoading]);

  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return users;
    }

    return users.filter((user) => {
      return (
        user.name.toLowerCase().includes(normalizedSearch) ||
        user.email.toLowerCase().includes(normalizedSearch) ||
        user.role.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [search, users]);

  function closeCreateModal(force = false) {
    if (createLoading && !force) {
      return;
    }

    setCreateOpen(false);
    setCreateForm(INITIAL_CREATE_FORM);
    setCreateErrors({});
    setCreateError(null);
  }

  function closePasswordModal(force = false) {
    if (passwordLoading && !force) {
      return;
    }

    setPasswordUser(null);
    setPasswordForm(INITIAL_PASSWORD_FORM);
    setPasswordError(null);
  }

  function openCreateModal() {
    setCreateForm(INITIAL_CREATE_FORM);
    setCreateErrors({});
    setCreateError(null);
    setCreateOpen(true);
  }

  function openPasswordModal(user: AdminUser) {
    setPasswordUser(user);
    setPasswordForm(INITIAL_PASSWORD_FORM);
    setPasswordError(null);
  }

  function updateCreateField(field: keyof CreateAdminUserInput, value: string) {
    setCreateForm((current) => ({
      ...current,
      [field]: value,
    }));

    setCreateErrors((current) => ({
      ...current,
      [field]: undefined,
    }));

    setCreateError(null);
  }

  function validateCreateForm(): CreateFormErrors {
    const errors: CreateFormErrors = {};

    if (!createForm.name.trim()) {
      errors.name = "Name is required.";
    }

    if (!createForm.email.trim()) {
      errors.email = "Email is required.";
    } else if (!isValidEmail(createForm.email)) {
      errors.email = "Enter a valid email address.";
    }

    if (createForm.password.length < MIN_PASSWORD_LENGTH) {
      errors.password = "Password must be at least 8 characters.";
    }

    if (createForm.password !== createForm.confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    return errors;
  }

  async function handleCreateUser(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationErrors = validateCreateForm();

    if (Object.keys(validationErrors).length > 0) {
      setCreateErrors(validationErrors);
      return;
    }

    setCreateLoading(true);
    setCreateError(null);

    const result = await createAdminUser({
      ...createForm,
      name: createForm.name.trim(),
      email: createForm.email.trim().toLowerCase(),
    });

    if (result.error || !result.data) {
      setCreateError(result.error ?? "User could not be created.");
      setCreateLoading(false);
      return;
    }

    closeCreateModal(true);
    setCreateLoading(false);
    await loadUsers();
  }

  async function handleRoleChange(user: AdminUser, role: AdminUserRole) {
    if (user.role === role) {
      return;
    }

    setRoleUpdatingUserId(user.id);

    const result = await updateAdminUserRole(user.id, role);

    if (result.error || !result.data) {
      setError(result.error ?? "User role could not be updated.");
      setRoleUpdatingUserId(null);
      return;
    }

    setUsers((currentUsers) =>
      currentUsers.map((currentUser) =>
        currentUser.id === result.data?.id ? result.data : currentUser,
      ),
    );

    setSummary((currentSummary) => ({
      ...currentSummary,
      admins: currentSummary.admins + (role === "admin" ? 1 : -1),
      normalUsers: currentSummary.normalUsers + (role === "normal" ? 1 : -1),
    }));

    setRoleUpdatingUserId(null);
  }

  async function handleDeleteUser(user: AdminUser) {
    if (user.id === currentUser?.id || deletingUserId) {
      return;
    }

    const confirmed = window.confirm(
      `Delete ${user.email}? This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    setDeletingUserId(user.id);
    setError(null);

    const result = await deleteAdminUser(user.id);

    if (!result.success) {
      setError(result.error ?? "User could not be deleted.");
      setDeletingUserId(null);
      return;
    }

    setUsers((currentUsers) =>
      currentUsers.filter((currentUser) => currentUser.id !== user.id),
    );
    setSummary((currentSummary) => ({
      total: Math.max(0, currentSummary.total - 1),
      admins: Math.max(
        0,
        currentSummary.admins - (user.role === "admin" ? 1 : 0),
      ),
      normalUsers: Math.max(
        0,
        currentSummary.normalUsers - (user.role === "normal" ? 1 : 0),
      ),
    }));
    setDeletingUserId(null);
  }

  function updatePasswordField(field: keyof PasswordForm, value: string) {
    setPasswordForm((current) => ({
      ...current,
      [field]: value,
    }));
    setPasswordError(null);
  }

  async function handlePasswordUpdate(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!passwordUser) {
      return;
    }

    if (passwordForm.password.length < MIN_PASSWORD_LENGTH) {
      setPasswordError("Password must be at least 8 characters.");
      return;
    }

    if (passwordForm.password !== passwordForm.confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setPasswordLoading(true);
    setPasswordError(null);

    const result = await updateAdminUserPassword(
      passwordUser.id,
      passwordForm.password,
      passwordForm.confirmPassword,
    );

    if (!result.success) {
      setPasswordError(result.error ?? "User password could not be updated.");
      setPasswordLoading(false);
      return;
    }

    closePasswordModal(true);
    setPasswordLoading(false);
  }

  if (loading) {
    return <LoadingState />;
  }

  if (error && users.length === 0) {
    return (
      <ErrorState
        message={error}
        onRetry={() => {
          void loadUsers();
        }}
      />
    );
  }

  const hasSearchQuery = Boolean(search.trim());
  const emptyStateMessage = hasSearchQuery
    ? "No matching users — try a different name, email, or role."
    : "No users found — create a user to get started.";

  return (
    <main
      className="min-h-full p-4 sm:p-6 lg:p-8"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      <div className="mx-auto max-w-7xl">
        <header className="mb-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Users</h1>
              <p
                className="mt-1 text-sm"
                style={{ color: "var(--text-secondary)" }}
              >
                Manage dashboard users, roles, and passwords.
              </p>
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2"
            >
              Create User
            </button>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border p-4"
            style={{
              backgroundColor: "var(--error-bg)",
              color: "var(--error-text)",
              borderColor: "var(--error-border)",
            }}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-medium">{error}</p>

              <button
                type="button"
                onClick={() => {
                  void loadUsers();
                }}
                className="rounded-md bg-blue-700 px-3 py-2 text-sm font-semibold text-white"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        <section
          aria-label="User summary"
          className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <SummaryCard label="Total Users" value={summary.total} />
          <SummaryCard label="Admin Users" value={summary.admins} />
          <SummaryCard label="Normal Users" value={summary.normalUsers} />
        </section>

        <section
          aria-labelledby="users-list-heading"
          className="rounded-lg border"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border-primary)",
          }}
        >
          <div
            className="border-b p-4 sm:p-5"
            style={{ borderColor: "var(--border-primary)" }}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="users-list-heading" className="text-lg font-semibold">
                  All Users
                </h2>
                <p
                  className="mt-1 text-sm"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {filteredUsers.length} of {users.length} users shown
                </p>
              </div>

              <div className="w-full sm:max-w-sm">
                <label htmlFor="user-search" className="sr-only">
                  Search users
                </label>
                <input
                  id="user-search"
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                  }}
                  placeholder="Search by name, email, or role"
                  className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:ring-2"
                  style={{
                    backgroundColor: "var(--bg-input)",
                    color: "var(--text-primary)",
                    borderColor: "var(--border-primary)",
                  }}
                />
              </div>
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="p-6">
              <EmptyState message={emptyStateMessage} />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr>
                    <th className="px-4 py-3 font-semibold sm:px-5">User</th>
                    <th className="px-4 py-3 font-semibold sm:px-5">Role</th>
                    <th className="px-4 py-3 font-semibold sm:px-5">Created</th>
                    <th className="px-4 py-3 text-right font-semibold sm:px-5">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.map((user) => {
                    const roleUpdating = roleUpdatingUserId === user.id;

                    return (
                      <tr
                        key={user.id}
                        className="border-t"
                        style={{
                          borderColor: "var(--border-primary)",
                        }}
                      >
                        <td className="px-4 py-4 sm:px-5">
                          <div className="min-w-48">
                            <p className="font-semibold">{user.name}</p>
                            <p
                              className="mt-1 break-all text-xs"
                              style={{
                                color: "var(--text-secondary)",
                              }}
                            >
                              {user.email}
                            </p>
                          </div>
                        </td>

                        <td className="px-4 py-4 sm:px-5">
                          <label
                            htmlFor={`role-${user.id}`}
                            className="sr-only"
                          >
                            Role for {user.name}
                          </label>

                          <select
                            id={`role-${user.id}`}
                            value={user.role}
                            disabled={roleUpdating}
                            onChange={(event) => {
                              void handleRoleChange(
                                user,
                                event.target.value as AdminUserRole,
                              );
                            }}
                            className="rounded-lg border px-3 py-2 text-sm font-medium outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
                            style={{
                              backgroundColor: "var(--bg-input)",
                              color: "var(--text-primary)",
                              borderColor: "var(--border-primary)",
                            }}
                          >
                            <option value="normal">Normal</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-sm sm:px-5">
                          {formatAdminUserDate(user.createdAt)}
                        </td>

                        <td className="px-4 py-4 sm:px-5">
                          <div className="flex flex-wrap justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openPasswordModal(user)}
                              disabled={deletingUserId === user.id}
                              className="rounded-lg border px-3 py-2 text-sm font-semibold transition-colors hover:bg-blue-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                              style={{
                                borderColor: "var(--border-primary)",
                                color: "var(--text-primary)",
                                backgroundColor: "var(--bg-card)",
                              }}
                            >
                              Change Password
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                void handleDeleteUser(user);
                              }}
                              disabled={
                                user.id === currentUser?.id ||
                                deletingUserId !== null
                              }
                              title={
                                user.id === currentUser?.id
                                  ? "You cannot delete your own account."
                                  : undefined
                              }
                              className="rounded-lg border border-red-600 px-3 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deletingUserId === user.id
                                ? "Deleting..."
                                : "Delete User"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {createOpen && (
        <ModalOverlay
          title="Create User"
          description="Create a new dashboard user and assign their access level."
          onClose={closeCreateModal}
          disabled={createLoading}
        >
          <form
            className="space-y-4"
            onSubmit={(event) => {
              void handleCreateUser(event);
            }}
          >
            {createError && <FormError message={createError} />}

            <FormField
              id="create-user-name"
              label="Name"
              value={createForm.name}
              placeholder="Enter full name"
              error={createErrors.name}
              disabled={createLoading}
              onChange={(value) => updateCreateField("name", value)}
            />

            <FormField
              id="create-user-email"
              label="Email"
              type="email"
              value={createForm.email}
              placeholder="Enter email address"
              error={createErrors.email}
              disabled={createLoading}
              onChange={(value) => updateCreateField("email", value)}
            />

            <FormField
              id="create-user-password"
              label="Password"
              type="password"
              value={createForm.password}
              placeholder="Minimum 8 characters"
              error={createErrors.password}
              disabled={createLoading}
              onChange={(value) => updateCreateField("password", value)}
            />

            <FormField
              id="create-user-confirm-password"
              label="Confirm Password"
              type="password"
              value={createForm.confirmPassword}
              placeholder="Re-enter password"
              error={createErrors.confirmPassword}
              disabled={createLoading}
              onChange={(value) => updateCreateField("confirmPassword", value)}
            />

            <div>
              <label
                htmlFor="create-user-role"
                className="mb-1.5 block text-sm font-semibold"
              >
                Role
              </label>

              <select
                id="create-user-role"
                value={createForm.role}
                disabled={createLoading}
                onChange={(event) =>
                  updateCreateField("role", event.target.value)
                }
                className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
                style={{
                  backgroundColor: "var(--bg-input)",
                  color: "var(--text-primary)",
                  borderColor: "var(--border-primary)",
                }}
              >
                <option value="normal">Normal User</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <ModalActions
              cancelLabel="Cancel"
              submitLabel={createLoading ? "Creating..." : "Create User"}
              loading={createLoading}
              onCancel={closeCreateModal}
            />
          </form>
        </ModalOverlay>
      )}

      {passwordUser && (
        <ModalOverlay
          title="Change Password"
          description={`Set a new password for ${passwordUser.email}.`}
          onClose={closePasswordModal}
          disabled={passwordLoading}
        >
          <form
            className="space-y-4"
            onSubmit={(event) => {
              void handlePasswordUpdate(event);
            }}
          >
            {passwordError && <FormError message={passwordError} />}

            <FormField
              id="change-user-password"
              label="New Password"
              type="password"
              value={passwordForm.password}
              placeholder="Minimum 8 characters"
              disabled={passwordLoading}
              onChange={(value) => updatePasswordField("password", value)}
            />

            <FormField
              id="change-user-confirm-password"
              label="Confirm New Password"
              type="password"
              value={passwordForm.confirmPassword}
              placeholder="Re-enter password"
              disabled={passwordLoading}
              onChange={(value) =>
                updatePasswordField("confirmPassword", value)
              }
            />

            <ModalActions
              cancelLabel="Cancel"
              submitLabel={passwordLoading ? "Updating..." : "Update Password"}
              loading={passwordLoading}
              onCancel={closePasswordModal}
            />
          </form>
        </ModalOverlay>
      )}
    </main>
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
    <article
      className="group rounded-lg border p-5 transition-colors duration-200 hover:border-blue-700 hover:bg-blue-100"
      style={{
        backgroundColor: "var(--bg-card)",
        color: "var(--text-primary)",
        borderColor: "var(--border-primary)",
      }}
    >
      <p
        className="text-sm font-medium"
        style={{ color: "var(--text-secondary)" }}
      >
        {label}
      </p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
    </article>
  );
}

function ModalOverlay({
  title,
  description,
  onClose,
  disabled,
  children,
}: {
  readonly title: string;
  readonly description: string;
  readonly onClose: () => void;
  readonly disabled: boolean;
  readonly children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center overflow-y-auto bg-black/60 p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        className="fixed inset-0 h-full w-full cursor-default bg-transparent"
        onClick={() => {
          if (!disabled) {
            onClose();
          }
        }}
      />

      <dialog
        open
        aria-modal="true"
        aria-labelledby="user-modal-title"
        className="relative z-10 my-8 w-full max-w-lg rounded-xl border p-5 shadow-2xl sm:p-6"
        style={{
          backgroundColor: "var(--bg-card)",
          color: "var(--text-primary)",
          borderColor: "var(--border-primary)",
        }}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="user-modal-title" className="text-xl font-bold">
              {title}
            </h2>
            <p
              className="mt-1 text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              {description}
            </p>
          </div>

          <button
            type="button"
            aria-label={`Close ${title}`}
            disabled={disabled}
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl font-semibold transition-colors hover:bg-blue-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            ×
          </button>
        </div>

        {children}
      </dialog>
    </div>
  );
}

function FormField({
  id,
  label,
  type = "text",
  value,
  placeholder,
  error,
  disabled,
  onChange,
}: {
  readonly id: string;
  readonly label: string;
  readonly type?: string;
  readonly value: string;
  readonly placeholder: string;
  readonly error?: string;
  readonly disabled: boolean;
  readonly onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>

      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete={type === "password" ? "new-password" : undefined}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
        style={{
          backgroundColor: "var(--bg-input)",
          color: "var(--text-primary)",
          borderColor: error
            ? "var(--accent-primary)"
            : "var(--border-primary)",
        }}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />

      {error && (
        <p
          id={`${id}-error`}
          className="mt-1 text-xs font-medium"
          style={{ color: "var(--accent-primary)" }}
        >
          {error}
        </p>
      )}
    </div>
  );
}

function FormError({ message }: { readonly message: string }) {
  return (
    <div
      role="alert"
      className="rounded-lg border p-3 text-sm font-medium"
      style={{
        backgroundColor: "var(--error-bg)",
        color: "var(--error-text)",
        borderColor: "var(--error-border)",
      }}
    >
      {message}
    </div>
  );
}

function ModalActions({
  cancelLabel,
  submitLabel,
  loading,
  onCancel,
}: {
  readonly cancelLabel: string;
  readonly submitLabel: string;
  readonly loading: boolean;
  readonly onCancel: () => void;
}) {
  return (
    <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
      <button
        type="button"
        disabled={loading}
        onClick={onCancel}
        className="rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-blue-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        style={{
          backgroundColor: "var(--bg-card)",
          color: "var(--text-primary)",
          borderColor: "var(--border-primary)",
        }}
      >
        {cancelLabel}
      </button>

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitLabel}
      </button>
    </div>
  );
}

function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  const atIndex = trimmed.indexOf("@");

  if (atIndex <= 0 || atIndex !== trimmed.lastIndexOf("@")) {
    return false;
  }

  const localPart = trimmed.slice(0, atIndex);
  const domainPart = trimmed.slice(atIndex + 1);

  if (/\s/.test(localPart) || /\s/.test(domainPart)) {
    return false;
  }

  const dotIndex = domainPart.lastIndexOf(".");
  if (dotIndex <= 0 || dotIndex === domainPart.length - 1) {
    return false;
  }

  return true;
}
