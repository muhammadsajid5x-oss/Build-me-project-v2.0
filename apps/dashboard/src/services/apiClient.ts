import { ApiClient } from "@build-me/services";
import { getAccessToken } from "@build-me/services/integrations";

const configuredApiUrl = import.meta.env.VITE_API_URL;

const apiUrl = import.meta.env.DEV
  ? typeof configuredApiUrl === "string" && configuredApiUrl.trim()
    ? configuredApiUrl.replace(/\/$/, "")
    : "http://localhost:3000"
  : window.location.origin;

export const apiClient = new ApiClient({
  baseUrl: apiUrl,
  getAccessToken,
});
