import { isUnauthorizedError } from "@build-me/utils";

import { apiClient } from "./apiClient";

export type AdminUserRole = "admin" | "normal";

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  role: AdminUserRole;
  createdAt: string;
};

export type AdminUserSummary = {
  total: number;
  admins: number;
  normalUsers: number;
};

type AdminUsersResponse = {
  data: {
    summary: AdminUserSummary;
    users: AdminUser[];
  };
};

type CreateAdminUserResponse = {
  data: {
    user: AdminUser;
  };
};

type UpdateAdminUserResponse = {
  data: {
    user: AdminUser;
  };
};

type UpdatePasswordResponse = {
  data: {
    success: boolean;
  };
};

type DeleteAdminUserResponse = {
  data: {
    success: boolean;
  };
};

export type CreateAdminUserInput = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: AdminUserRole;
};

const USERS_ENDPOINT = "api/v1/admin/users";

const LOAD_ERROR_MESSAGE = "Users could not be loaded. Please try again.";

const CREATE_ERROR_MESSAGE = "User could not be created. Please try again.";

const ROLE_ERROR_MESSAGE = "User role could not be updated. Please try again.";

const PASSWORD_ERROR_MESSAGE =
  "User password could not be updated. Please try again.";

const DELETE_ERROR_MESSAGE = "User could not be deleted. Please try again.";

const UNAUTHORIZED_MESSAGE = "You are not authorised to manage users.";

export async function fetchAdminUsers(): Promise<{
  data: AdminUsersResponse["data"] | null;
  error: string | null;
}> {
  try {
    const response = await apiClient.get<AdminUsersResponse>(USERS_ENDPOINT);

    if (!response?.data) {
      return {
        data: null,
        error: LOAD_ERROR_MESSAGE,
      };
    }

    return {
      data: response.data,
      error: null,
    };
  } catch (error) {
    return {
      data: null,
      error: isUnauthorizedError(error)
        ? UNAUTHORIZED_MESSAGE
        : LOAD_ERROR_MESSAGE,
    };
  }
}

export async function createAdminUser(input: CreateAdminUserInput): Promise<{
  data: AdminUser | null;
  error: string | null;
}> {
  try {
    const response = await apiClient.post<CreateAdminUserResponse>(
      USERS_ENDPOINT,
      input,
    );

    const user = response?.data?.user;

    if (!user) {
      return {
        data: null,
        error: CREATE_ERROR_MESSAGE,
      };
    }

    return {
      data: user,
      error: null,
    };
  } catch (error) {
    return {
      data: null,
      error: isUnauthorizedError(error)
        ? UNAUTHORIZED_MESSAGE
        : getApiErrorMessage(error, CREATE_ERROR_MESSAGE),
    };
  }
}

export async function updateAdminUserRole(
  userId: string,
  role: AdminUserRole,
): Promise<{
  data: AdminUser | null;
  error: string | null;
}> {
  try {
    const response = await apiClient.patch<UpdateAdminUserResponse>(
      `${USERS_ENDPOINT}/${userId}/role`,
      { role },
    );

    const user = response?.data?.user;

    if (!user) {
      return {
        data: null,
        error: ROLE_ERROR_MESSAGE,
      };
    }

    return {
      data: user,
      error: null,
    };
  } catch (error) {
    return {
      data: null,
      error: isUnauthorizedError(error)
        ? UNAUTHORIZED_MESSAGE
        : getApiErrorMessage(error, ROLE_ERROR_MESSAGE),
    };
  }
}

export async function updateAdminUserPassword(
  userId: string,
  password: string,
  confirmPassword: string,
): Promise<{
  success: boolean;
  error: string | null;
}> {
  try {
    const response = await apiClient.patch<UpdatePasswordResponse>(
      `${USERS_ENDPOINT}/${userId}/password`,
      {
        password,
        confirmPassword,
      },
    );

    if (response?.data?.success !== true) {
      return {
        success: false,
        error: PASSWORD_ERROR_MESSAGE,
      };
    }

    return {
      success: true,
      error: null,
    };
  } catch (error) {
    return {
      success: false,
      error: isUnauthorizedError(error)
        ? UNAUTHORIZED_MESSAGE
        : getApiErrorMessage(error, PASSWORD_ERROR_MESSAGE),
    };
  }
}

export async function deleteAdminUser(userId: string): Promise<{
  success: boolean;
  error: string | null;
}> {
  try {
    const response = await apiClient.delete<DeleteAdminUserResponse>(
      `${USERS_ENDPOINT}/${userId}`,
    );

    if (response?.data?.success !== true) {
      return {
        success: false,
        error: DELETE_ERROR_MESSAGE,
      };
    }

    return {
      success: true,
      error: null,
    };
  } catch (error) {
    return {
      success: false,
      error: isUnauthorizedError(error)
        ? UNAUTHORIZED_MESSAGE
        : getApiErrorMessage(error, DELETE_ERROR_MESSAGE),
    };
  }
}

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string" &&
    error.message.trim()
  ) {
    return error.message;
  }

  return fallback;
}

export function formatAdminUserDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
