import { apiClient } from "./apiClient";

export type UserDirectoryEntry = {
  id: string;
  name: string;
  createdAt: string;
};

export type UserDirectory = {
  total: number;
  users: UserDirectoryEntry[];
};

type UserDirectoryResponse = {
  data: UserDirectory;
};

export async function fetchUserDirectory(): Promise<UserDirectory> {
  const response = await apiClient.get<UserDirectoryResponse>(
    "api/v1/users/directory",
  );

  return response.data;
}
