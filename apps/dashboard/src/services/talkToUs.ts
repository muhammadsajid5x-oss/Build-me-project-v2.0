import { isUnauthorizedError } from "@build-me/utils";

import { apiClient } from "./apiClient";

export type TalkToUsChannel = "message" | "call" | "whatsapp";

export type TalkToUsStatus = "pending" | "completed" | "failed";

export type TalkToUsAudience = "founder" | "organization";

export type TalkToUsRecord = {
  id: string;
  referenceId: string;
  channel: TalkToUsChannel;
  status: TalkToUsStatus;
  name: string;
  email: string;
  audience: TalkToUsAudience;
  serviceContext: string;
  subject: string | null;
  message: string | null;
  callReason: string | null;
  callNotes: string | null;
  whatsappMessage: string | null;
  createdAt: string;
  updatedAt: string;
};

type TalkToUsResponse = {
  data: TalkToUsRecord[];
};

const loadErrorMessage =
  "Talk To Us requests could not be loaded. Please try again.";

const unauthorizedMessage =
  "You are not authorised to view Talk To Us requests.";

export function formatTalkToUsDate(value: string): string {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getTalkToUsChannelLabel(channel: TalkToUsChannel): string {
  switch (channel) {
    case "message":
      return "Message Us";

    case "call":
      return "Call Us";

    case "whatsapp":
      return "WhatsApp";

    default:
      return channel;
  }
}

export function getTalkToUsAudienceLabel(audience: TalkToUsAudience): string {
  switch (audience) {
    case "founder":
      return "Founder";

    case "organization":
      return "Organization";

    default:
      return audience;
  }
}

export function getTalkToUsStatusLabel(status: TalkToUsStatus): string {
  switch (status) {
    case "pending":
      return "Pending";

    case "completed":
      return "Completed";

    case "failed":
      return "Failed";

    default:
      return status;
  }
}

export async function fetchTalkToUsRequests(): Promise<{
  data: TalkToUsRecord[];
  error: string | null;
}> {
  try {
    const response = await apiClient.get<TalkToUsResponse>("api/v1/talk-to-us");

    return {
      data: Array.isArray(response?.data) ? response.data : [],
      error: null,
    };
  } catch (error) {
    return {
      data: [],
      error: isUnauthorizedError(error)
        ? unauthorizedMessage
        : loadErrorMessage,
    };
  }
}
