import { createClient, type User } from "@supabase/supabase-js";
import { eq } from "drizzle-orm";

import { ApiError, API_ERROR_CODES } from "../validators/index.js";

type UserRole = "admin" | "normal";

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
};

export type AdminUserSummary = {
  total: number;
  admins: number;
  normalUsers: number;
};

export type AdminUsersResult = {
  summary: AdminUserSummary;
  users: AdminUser[];
};

type CreateAdminUserInput = {
  email: string;
  name: string;
  password: string;
  role: UserRole;
};

const MIN_PASSWORD_LENGTH = 8;
const PAGE_SIZE = 1000;

function getSupabaseAdminClient(): ReturnType<typeof createClient> {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();

  const supabaseKey =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl) {
    throw new ApiError(
      "Supabase URL is not configured.",
      API_ERROR_CODES.INTERNAL_SERVER_ERROR,
      500,
    );
  }

  if (!supabaseKey) {
    throw new ApiError(
      "Supabase server key is not configured.",
      API_ERROR_CODES.INTERNAL_SERVER_ERROR,
      500,
    );
  }

  try {
    new URL(supabaseUrl);
  } catch {
    throw new ApiError(
      "Supabase URL is invalid.",
      API_ERROR_CODES.INTERNAL_SERVER_ERROR,
      500,
    );
  }

  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function getDatabase() {
  const [{ db }, { users }] = await Promise.all([
    import("../../../../database/dist/drizzle/client.js"),
    import("../../../../database/dist/schema/users.js"),
  ]);

  return {
    db,
    users,
  };
}

function isUserRole(value: unknown): value is UserRole {
  return value === "admin" || value === "normal";
}

function getUserName(user: User): string {
  const metadata = user.user_metadata;

  if (
    typeof metadata === "object" &&
    metadata !== null &&
    "name" in metadata &&
    typeof metadata.name === "string" &&
    metadata.name.trim()
  ) {
    return metadata.name.trim();
  }

  return user.email ?? "User";
}

function getUserRole(user: User): UserRole {
  return user.app_metadata?.role === "admin" ? "admin" : "normal";
}

function mapSupabaseUser(user: User): AdminUser | null {
  if (!user.email) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    name: getUserName(user),
    role: getUserRole(user),
    createdAt: new Date(user.created_at).toISOString(),
  };
}

function mapSupabaseUsers(supabaseUsers: User[]): AdminUser[] {
  return supabaseUsers
    .map(mapSupabaseUser)
    .filter((user): user is AdminUser => user !== null)
    .sort((firstUser, secondUser) =>
      secondUser.createdAt.localeCompare(firstUser.createdAt),
    );
}

function summarizeAdminUsers(users: AdminUser[]): AdminUserSummary {
  const admins = users.filter((user) => user.role === "admin").length;

  return {
    total: users.length,
    admins,
    normalUsers: users.length - admins,
  };
}

async function listAllSupabaseUsers(): Promise<User[]> {
  const client = getSupabaseAdminClient();
  const users: User[] = [];

  let page = 1;

  while (true) {
    const { data, error } = await client.auth.admin.listUsers({
      page,
      perPage: PAGE_SIZE,
    });

    if (error) {
      throw new ApiError(
        "Unable to retrieve users.",
        API_ERROR_CODES.INTERNAL_SERVER_ERROR,
        500,
      );
    }

    users.push(...data.users);

    if (data.users.length < PAGE_SIZE) {
      break;
    }

    page += 1;
  }

  return users;
}

export async function getAdminUserSummary(): Promise<AdminUserSummary> {
  const users = mapSupabaseUsers(await listAllSupabaseUsers());

  return summarizeAdminUsers(users);
}

export async function listAdminUsers(): Promise<AdminUsersResult> {
  const users = mapSupabaseUsers(await listAllSupabaseUsers());

  return {
    summary: summarizeAdminUsers(users),
    users,
  };
}

export async function createAdminUser(
  input: CreateAdminUserInput,
): Promise<AdminUser> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();

  if (!email || !name) {
    throw new ApiError(
      "Name and email are required.",
      API_ERROR_CODES.VALIDATION_ERROR,
      400,
    );
  }

  if (input.password.length < MIN_PASSWORD_LENGTH) {
    throw new ApiError(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
      API_ERROR_CODES.VALIDATION_ERROR,
      400,
    );
  }

  if (!isUserRole(input.role)) {
    throw new ApiError(
      "Invalid user role.",
      API_ERROR_CODES.VALIDATION_ERROR,
      400,
    );
  }

  const client = getSupabaseAdminClient();

  const { data, error } = await client.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      name,
    },
    app_metadata: {
      role: input.role,
    },
  });

  if (error || !data.user) {
    const message =
      error?.message?.toLowerCase().includes("already") ||
      error?.code === "email_exists"
        ? "A user with this email already exists."
        : "Unable to create user.";

    const status =
      message === "A user with this email already exists." ? 409 : 500;

    throw new ApiError(
      message,
      status === 409
        ? API_ERROR_CODES.CONFLICT
        : API_ERROR_CODES.INTERNAL_SERVER_ERROR,
      status,
    );
  }

  const createdUser = data.user;

  try {
    const { db, users } = await getDatabase();

    await db.insert(users).values({
      id: createdUser.id,
      email,
      name,
    });
  } catch {
    try {
      await client.auth.admin.deleteUser(createdUser.id);
    } catch {
      // The original database error is more useful to the caller.
    }

    throw new ApiError(
      "Unable to create the application user.",
      API_ERROR_CODES.INTERNAL_SERVER_ERROR,
      500,
    );
  }

  const mappedUser = mapSupabaseUser(createdUser);

  if (!mappedUser) {
    throw new ApiError(
      "Created user has no email address.",
      API_ERROR_CODES.INTERNAL_SERVER_ERROR,
      500,
    );
  }

  return mappedUser;
}

export async function updateAdminUserRole(
  userId: string,
  role: UserRole,
): Promise<AdminUser> {
  if (!userId.trim()) {
    throw new ApiError(
      "User ID is required.",
      API_ERROR_CODES.VALIDATION_ERROR,
      400,
    );
  }

  if (!isUserRole(role)) {
    throw new ApiError(
      "Invalid user role.",
      API_ERROR_CODES.VALIDATION_ERROR,
      400,
    );
  }

  const client = getSupabaseAdminClient();

  const { data: existingUserData, error: existingUserError } =
    await client.auth.admin.getUserById(userId);

  if (existingUserError || !existingUserData.user) {
    throw new ApiError("User not found.", API_ERROR_CODES.NOT_FOUND, 404);
  }

  const existingUser = existingUserData.user;

  const { data, error } = await client.auth.admin.updateUserById(userId, {
    app_metadata: {
      ...existingUser.app_metadata,
      role,
    },
  });

  if (error || !data.user) {
    throw new ApiError(
      "Unable to update user role.",
      API_ERROR_CODES.INTERNAL_SERVER_ERROR,
      500,
    );
  }

  const mappedUser = mapSupabaseUser(data.user);

  if (!mappedUser) {
    throw new ApiError(
      "Updated user has no email address.",
      API_ERROR_CODES.INTERNAL_SERVER_ERROR,
      500,
    );
  }

  return mappedUser;
}

export async function updateAdminUserPassword(
  userId: string,
  password: string,
): Promise<void> {
  if (!userId.trim()) {
    throw new ApiError(
      "User ID is required.",
      API_ERROR_CODES.VALIDATION_ERROR,
      400,
    );
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new ApiError(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
      API_ERROR_CODES.VALIDATION_ERROR,
      400,
    );
  }

  const client = getSupabaseAdminClient();

  const { data: existingUserData, error: existingUserError } =
    await client.auth.admin.getUserById(userId);

  if (existingUserError || !existingUserData.user) {
    throw new ApiError("User not found.", API_ERROR_CODES.NOT_FOUND, 404);
  }

  const { error } = await client.auth.admin.updateUserById(userId, {
    password,
  });

  if (error) {
    throw new ApiError(
      "Unable to update user password.",
      API_ERROR_CODES.INTERNAL_SERVER_ERROR,
      500,
    );
  }
}

export async function deleteAdminUser(userId: string): Promise<void> {
  if (!userId.trim()) {
    throw new ApiError(
      "User ID is required.",
      API_ERROR_CODES.VALIDATION_ERROR,
      400,
    );
  }

  const client = getSupabaseAdminClient();
  const { data: existingUserData, error: existingUserError } =
    await client.auth.admin.getUserById(userId);

  if (existingUserError || !existingUserData.user) {
    throw new ApiError("User not found.", API_ERROR_CODES.NOT_FOUND, 404);
  }

  const { error: deleteAuthError } = await client.auth.admin.deleteUser(userId);

  if (deleteAuthError) {
    throw new ApiError(
      "Unable to delete the authentication user.",
      API_ERROR_CODES.INTERNAL_SERVER_ERROR,
      500,
    );
  }

  try {
    const { db, users } = await getDatabase();

    await db.delete(users).where(eq(users.id, userId));
  } catch {
    throw new ApiError(
      "The authentication user was deleted, but the application user record could not be deleted.",
      API_ERROR_CODES.INTERNAL_SERVER_ERROR,
      500,
    );
  }
}

export async function getApplicationUser(userId: string): Promise<boolean> {
  const { db, users } = await getDatabase();

  const rows = await db
    .select({
      id: users.id,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return rows.length > 0;
}
