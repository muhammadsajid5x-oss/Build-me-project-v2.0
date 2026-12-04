import { useEffect, useMemo, useState, type ReactNode } from "react";
import { IconButton } from "@mui/material";

import { ANALYTICS_EVENTS, trackTalkToUsEvent } from "../../analytics";
import { getApiBaseUrl } from "../../api-url";
import AIOwnershipAssistant from "./AIOwnershipAssistant";

type Channel = "message" | "call" | "whatsapp";

type Audience = "founder" | "organization";

type Step = 1 | 2 | 3;

type SubmissionState = "idle" | "submitting" | "success" | "error";

type FormState = {
  name: string;
  email: string;
  audience: Audience | "";
  serviceContext: string;
  subject: string;
  message: string;
  callReason: string;
  callNotes: string;
  whatsappMessage: string;
};

type ApiResponse = {
  data?: {
    referenceId?: string;
  };
  error?: {
    message?: string;
  };
};

type FieldErrors = Record<string, string>;

const INITIAL_FORM: FormState = {
  name: "",
  email: "",
  audience: "",
  serviceContext: "",
  subject: "",
  message: "",
  callReason: "",
  callNotes: "",
  whatsappMessage: "",
};

const SERVICE_CONTEXTS = [
  "Deliver My Project",
  "Mentor Me",
  "Coffee With Me",
  "Project Inquiry",
  "General Cup&Commit Question",
];

const QUICK_ACTIONS = [
  {
    id: "message" as const,
    label: "Message Us",
    description: "Send a question or project inquiry.",
  },
  {
    id: "call" as const,
    label: "Call Us",
    description: "Request a call or call directly.",
  },
  {
    id: "whatsapp" as const,
    label: "WhatsApp",
    description: "Start a WhatsApp conversation.",
  },
];

const AUDIENCE_OPTIONS = [
  {
    value: "founder" as const,
    label: "Founder",
  },
  {
    value: "organization" as const,
    label: "Organization",
  },
];

function MessageIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
      <path
        d="M4 5.75A2.75 2.75 0 0 1 6.75 3h10.5A2.75 2.75 0 0 1 20 5.75v7.5A2.75 2.75 0 0 1 17.25 16H10l-4.5 4v-4.25A2.75 2.75 0 0 1 3 13.25v-7.5h1Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.5 8h9M7.5 11.5h6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
      <path
        d="M7.25 4.5h2.1l1.1 4.05-1.8 1.65a14.4 14.4 0 0 0 5.15 5.15l1.65-1.8 4.05 1.1v2.1A2.25 2.25 0 0 1 17.25 19C10.49 19 5 13.51 5 6.75A2.25 2.25 0 0 1 7.25 4.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
      <path
        d="M12 3.5a8.5 8.5 0 0 0-7.34 12.79L3.5 20.5l4.4-1.14A8.5 8.5 0 1 0 12 3.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.9 8.15c.22-.27.48-.28.72-.1l1.02.78c.23.18.29.43.15.69l-.45.8c.55 1.03 1.38 1.86 2.41 2.41l.8-.45c.26-.14.51-.08.69.15l.78 1.02c.18.24.17.5-.1.72-.43.35-.98.5-1.52.4-2.7-.51-4.84-2.65-5.35-5.35-.1-.54.05-1.09.4-1.52Z"
        fill="currentColor"
      />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
      <path
        d="M4 5.75A2.75 2.75 0 0 1 6.75 3h10.5A2.75 2.75 0 0 1 20 5.75v7.5A2.75 2.75 0 0 1 17.25 16H10l-4.5 4v-4.25A2.75 2.75 0 0 1 3 13.25v-7.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 8.5h8M8 12h5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ToolkitIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M9 6.5V5.25A2.25 2.25 0 0 1 11.25 3h1.5A2.25 2.25 0 0 1 15 5.25V6.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect
        x="3"
        y="6.5"
        width="18"
        height="13.5"
        rx="2.25"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M3 11.5h18M10 11.5v2h4v-2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LearningCircleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M3.5 5.75A2.25 2.25 0 0 1 5.75 3.5h5.1A2.15 2.15 0 0 1 13 5.65v14.1a2.15 2.15 0 0 0-2.15-2.15h-5.1a2.25 2.25 0 0 0-2.25 2.25V5.75Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20.5 5.75a2.25 2.25 0 0 0-2.25-2.25h-5.1A2.15 2.15 0 0 0 11 5.65v14.1a2.15 2.15 0 0 1 2.15-2.15h5.1a2.25 2.25 0 0 1 2.25 2.25V5.75Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 7h3.5M6.5 10h3.5M14 7h3.5M14 10h3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function FeedbackIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M5 5.5A2.5 2.5 0 0 1 7.5 3h9A2.5 2.5 0 0 1 19 5.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4.05A2.5 2.5 0 0 1 5 12.5v-7Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 8h7M8.5 11h4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function GiftIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <rect
        x="3"
        y="9"
        width="18"
        height="11"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M3 9h18M12 9v11M5.5 5.5h13"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M12 9H8.25a2.25 2.25 0 1 1 2.25-2.25L12 9ZM12 9h3.75A2.25 2.25 0 1 0 13.5 6.75L12 9Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function getQuickActionIcon(channel: Channel) {
  if (channel === "message") {
    return <MessageIcon />;
  }

  if (channel === "call") {
    return <PhoneIcon />;
  }

  return <WhatsAppIcon />;
}

function validateEmail(email: string): boolean {
  const value = email.trim();

  if (value.length < 5 || value.length > 254) {
    return false;
  }

  const atIndex = value.indexOf("@");

  if (atIndex <= 0 || atIndex === value.length - 1) {
    return false;
  }

  const domain = value.slice(atIndex + 1);
  const dotIndex = domain.indexOf(".");

  return dotIndex > 0 && dotIndex < domain.length - 1 && !domain.includes(" ");
}

function validateIdentityStep(form: FormState, errors: FieldErrors) {
  const name = form.name.trim();
  const email = form.email.trim();

  if (!name) {
    errors.name = "Name is required.";
  } else if (name.length < 2) {
    errors.name = "Name must be at least 2 characters.";
  }

  if (!email) {
    errors.email = "Email is required.";
  } else if (!validateEmail(email)) {
    errors.email = "Enter a valid email address.";
  }
}

function validateContextStep(form: FormState, errors: FieldErrors) {
  if (!form.audience) {
    errors.audience = "Please select Founder or Organization.";
  }

  if (!form.serviceContext) {
    errors.serviceContext = "Please select a Cup&Commit context.";
  }
}

function validateMessageStep(form: FormState, errors: FieldErrors) {
  const subject = form.subject.trim();
  const message = form.message.trim();

  if (!subject) {
    errors.subject = "Subject is required.";
  } else if (subject.length < 3) {
    errors.subject = "Subject must be at least 3 characters.";
  }

  if (!message) {
    errors.message = "Your question or message is required.";
  } else if (message.length < 10) {
    errors.message = "Please provide at least 10 characters.";
  }
}

function validateCallStep(form: FormState, errors: FieldErrors) {
  const reason = form.callReason.trim();
  const notes = form.callNotes.trim();

  if (!reason) {
    errors.callReason = "Call reason is required.";
  } else if (reason.length < 3) {
    errors.callReason = "Call reason must be at least 3 characters.";
  }

  if (!notes) {
    errors.callNotes = "Please provide a few notes about the call.";
  } else if (notes.length < 10) {
    errors.callNotes = "Please provide at least 10 characters.";
  }
}

function validateWhatsAppStep(form: FormState, errors: FieldErrors) {
  const message = form.whatsappMessage.trim();

  if (!message) {
    errors.whatsappMessage = "WhatsApp message is required.";
  } else if (message.length < 10) {
    errors.whatsappMessage = "Please provide at least 10 characters.";
  }
}

function getStepThreeErrors(form: FormState, channel: Channel): FieldErrors {
  const errors: FieldErrors = {};

  if (channel === "message") {
    validateMessageStep(form, errors);
  }

  if (channel === "call") {
    validateCallStep(form, errors);
  }

  if (channel === "whatsapp") {
    validateWhatsAppStep(form, errors);
  }

  return errors;
}

function getFieldErrors(
  form: FormState,
  channel: Channel | null,
  step: Step,
): FieldErrors {
  const errors: FieldErrors = {};

  if (step === 1) {
    validateIdentityStep(form, errors);
  }

  if (step === 2) {
    validateContextStep(form, errors);
  }

  if (step === 3 && channel) {
    return getStepThreeErrors(form, channel);
  }

  return errors;
}

function getWhatsAppUrl(phone: string, message: string): string {
  const normalizedPhone = phone.replace(/\D/g, "");

  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}

function buildDefaultWhatsAppMessage(form: FormState): string {
  const context = form.serviceContext || "General Inquiry";

  return `Hi Cup&Commit, my name is ${form.name}. I am reaching out regarding ${context}. I would like to discuss how Cup&Commit can help.`;
}

function getChannelTitle(channel: Channel): string {
  if (channel === "message") {
    return "Message Us";
  }

  if (channel === "call") {
    return "Call Us";
  }

  return "WhatsApp";
}

function getSuccessTitle(channel: Channel): string {
  if (channel === "message") {
    return "Message Sent";
  }

  if (channel === "call") {
    return "Call Request Received";
  }

  return "WhatsApp Ready";
}

function getSubmitButtonLabel(
  channel: Channel,
  submissionState: SubmissionState,
): string {
  if (submissionState === "submitting") {
    return "Submitting...";
  }

  if (channel === "message") {
    return "Send Message";
  }

  if (channel === "call") {
    return "Request Call";
  }

  return "Continue to WhatsApp";
}

function getSubmissionEvent(channel: Channel) {
  if (channel === "message") {
    return ANALYTICS_EVENTS.TALK_TO_US_MESSAGE_SUBMITTED;
  }

  if (channel === "call") {
    return ANALYTICS_EVENTS.TALK_TO_US_CALL_SUBMITTED;
  }

  return ANALYTICS_EVENTS.TALK_TO_US_WHATSAPP_SUBMITTED;
}

function buildSubmissionPayload(
  form: FormState,
  channel: Channel,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    channel,
    name: form.name.trim(),
    email: form.email.trim(),
    audience: form.audience,
    serviceContext: form.serviceContext.trim(),
  };

  if (channel === "message") {
    payload.subject = form.subject.trim();
    payload.message = form.message.trim();
  }

  if (channel === "call") {
    payload.callReason = form.callReason.trim();
    payload.callNotes = form.callNotes.trim();
  }

  if (channel === "whatsapp") {
    payload.whatsappMessage = form.whatsappMessage.trim();
  }

  return payload;
}

function navigateTo(path: string) {
  window.location.href = path;
}

function dispatchElementClick(selector: string) {
  document.querySelector(selector)?.dispatchEvent(
    new MouseEvent("click", {
      bubbles: true,
    }),
  );
}

function getExternalActionLabel(channel: Channel): string {
  return channel === "call" ? "Call Cup&Commit" : "Open WhatsApp";
}

function getExternalConfigurationError(channel: Channel): string {
  if (channel === "call") {
    return "Calling is not configured yet. Please use Message Us or WhatsApp.";
  }

  return "WhatsApp is not configured yet. Please use Message Us or Call Us.";
}

function useTalkToUsFlow(
  apiBaseUrl: string,
  phoneNumber: string,
  whatsappNumber: string,
) {
  const [launcherHovered, setLauncherHovered] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [channel, setChannel] = useState<Channel | null>(null);
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submissionState, setSubmissionState] =
    useState<SubmissionState>("idle");
  const [serverError, setServerError] = useState("");
  const [referenceId, setReferenceId] = useState<string | null>(null);

  function resetFlow() {
    setChannel(null);
    setStep(1);
    setForm(INITIAL_FORM);
    setErrors({});
    setSubmissionState("idle");
    setServerError("");
    setReferenceId(null);
  }

  function closeExperience() {
    trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_DRAWER_CLOSED);
    setDrawerOpen(false);
    resetFlow();
  }

  function openDrawer() {
    trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_LAUNCHER_OPENED);
    setDrawerOpen(true);
  }

  function selectChannel(nextChannel: Channel) {
    setChannel(nextChannel);
    setStep(1);
    setErrors({});
    setSubmissionState("idle");
    setServerError("");

    trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_CHANNEL_SELECTED, {
      channel: nextChannel,
    });

    trackChannelSelectionEvent(nextChannel);
  }

  function updateField<K extends keyof FormState>(
    field: K,
    value: FormState[K],
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (errors[field]) {
      setErrors((current) => {
        const next = {
          ...current,
        };

        delete next[field];

        return next;
      });
    }

    if (serverError) {
      setServerError("");
    }
  }

  function validateCurrentStep(): boolean {
    const currentErrors = getFieldErrors(form, channel, step);

    setErrors(currentErrors);

    if (Object.keys(currentErrors).length === 0) {
      return true;
    }

    trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_VALIDATION_ERROR, {
      channel: channel ?? undefined,
      step,
    });

    return false;
  }

  function goNext() {
    if (!validateCurrentStep()) {
      return;
    }

    if (step === 1) {
      trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_STEP_ONE_COMPLETED, {
        channel: channel ?? undefined,
        step: 1,
      });

      setStep(2);
      return;
    }

    if (step === 2) {
      trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_STEP_TWO_COMPLETED, {
        channel: channel ?? undefined,
        step: 2,
      });

      setStep(3);

      trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_STEP_THREE_VIEWED, {
        channel: channel ?? undefined,
        step: 3,
      });
    }
  }

  function goBack() {
    if (step === 1) {
      setChannel(null);
      setErrors({});
      return;
    }

    setStep((current) => (current === 3 ? 2 : 1));
    setErrors({});
    setServerError("");
  }

  async function submitRequest() {
    if (!channel || !validateCurrentStep()) {
      return;
    }

    setSubmissionState("submitting");
    setServerError("");

    const payload = buildSubmissionPayload(form, channel);

    try {
      const response = await fetch(`${apiBaseUrl}/api/v1/talk-to-us`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = (await response.json().catch(() => ({}))) as ApiResponse;

      if (!response.ok) {
        throw new Error(
          result.error?.message ??
            "We could not submit your request. Please try again.",
        );
      }

      const createdReference = result.data?.referenceId ?? null;

      setReferenceId(createdReference);
      setSubmissionState("success");

      trackTalkToUsEvent(getSubmissionEvent(channel), {
        channel,
        step: 3,
      });

      trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_SUBMISSION_COMPLETED, {
        channel,
        step: 3,
      });
    } catch (error) {
      setSubmissionState("error");

      setServerError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );

      trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_SUBMISSION_FAILED, {
        channel,
        step: 3,
      });
    }
  }

  function openExternalAction() {
    if (!channel) {
      return;
    }

    if (channel === "call") {
      openCallAction(phoneNumber, setServerError);
      return;
    }

    openWhatsAppAction(whatsappNumber, form.whatsappMessage, setServerError);
  }

  const canGoNext =
    Object.keys(getFieldErrors(form, channel, step)).length === 0;

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeExperience();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [drawerOpen]);

  useEffect(() => {
    if (channel !== "whatsapp" || step !== 3 || form.whatsappMessage) {
      return;
    }

    setForm((current) => ({
      ...current,
      whatsappMessage: buildDefaultWhatsAppMessage(current),
    }));
  }, [channel, step, form.whatsappMessage]);

  return {
    launcherHovered,
    setLauncherHovered,
    drawerOpen,
    channel,
    step,
    form,
    errors,
    submissionState,
    serverError,
    referenceId,
    canGoNext,
    openDrawer,
    closeExperience,
    selectChannel,
    updateField,
    goNext,
    goBack,
    submitRequest,
    openExternalAction,
  };
}

function trackChannelSelectionEvent(channel: Channel) {
  if (channel === "message") {
    trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_MESSAGE_CLICKED, {
      channel,
    });
  }

  if (channel === "call") {
    trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_CALL_CLICKED, {
      channel,
    });
  }

  if (channel === "whatsapp") {
    trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_WHATSAPP_CLICKED, {
      channel,
    });
  }
}

function openCallAction(
  phoneNumber: string,
  setServerError: (message: string) => void,
) {
  if (!phoneNumber) {
    setServerError(getExternalConfigurationError("call"));
    return;
  }

  trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_EXTERNAL_ACTION_OPENED, {
    channel: "call",
  });

  window.location.href = `tel:${phoneNumber}`;
}

function openWhatsAppAction(
  whatsappNumber: string,
  message: string,
  setServerError: (message: string) => void,
) {
  if (!whatsappNumber) {
    setServerError(getExternalConfigurationError("whatsapp"));
    return;
  }

  trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_EXTERNAL_ACTION_OPENED, {
    channel: "whatsapp",
  });

  window.open(
    getWhatsAppUrl(whatsappNumber, message),
    "_blank",
    "noopener,noreferrer",
  );
}

export default function TalkToUs() {
  const apiBaseUrl = useMemo(
    () => getApiBaseUrl(import.meta.env.VITE_API_URL),
    [],
  );

  const phoneNumber = import.meta.env.VITE_TALK_TO_US_PHONE ?? "";
  const whatsappNumber = import.meta.env.VITE_TALK_TO_US_WHATSAPP_PHONE ?? "";

  const flow = useTalkToUsFlow(apiBaseUrl, phoneNumber, whatsappNumber);

  const channelTitle = flow.channel
    ? getChannelTitle(flow.channel)
    : "Talk To Us";

  const isSubmitting = flow.submissionState === "submitting";
  const isSuccess = flow.submissionState === "success";

  return (
    <>
      <button
        type="button"
        aria-label="Talk to Us"
        aria-expanded={flow.drawerOpen}
        onMouseEnter={() => {
          flow.setLauncherHovered(true);
          trackTalkToUsEvent(ANALYTICS_EVENTS.TALK_TO_US_LAUNCHER_HOVERED);
        }}
        onMouseLeave={() => flow.setLauncherHovered(false)}
        onFocus={() => flow.setLauncherHovered(true)}
        onBlur={() => flow.setLauncherHovered(false)}
        onClick={flow.openDrawer}
        className={[
          "group fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full",
          "bg-blue-700 text-white shadow-lg transition-all duration-200",
          "hover:bg-black focus:outline-none focus:ring-4 focus:ring-blue-100",
          "active:scale-95",
          flow.launcherHovered ? "scale-105" : "",
        ].join(" ")}
      >
        <ChatIcon />

        <span className="sr-only">Talk to Us</span>

        {flow.launcherHovered && (
          <span
            role="tooltip"
            className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-black px-3 py-2 text-xs font-bold text-white shadow-lg"
          >
            Talk to Us
          </span>
        )}
      </button>

      {flow.drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30"
          aria-hidden="true"
          onClick={flow.closeExperience}
        />
      )}

      {flow.drawerOpen && (
        <dialog
          open
          aria-label="Talk To Us"
          className="fixed left-1/2 top-1/2 z-50 m-0 flex max-h-[calc(100vh-1rem)] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border-2 border-blue-700 bg-white p-0 shadow-2xl"
        >
          <div className="flex shrink-0 items-start justify-between gap-2 border-b-2 border-blue-700 bg-blue-100 px-4 py-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
                Cup&Commit
              </p>

              <h2 className="mt-0.5 text-lg font-bold text-black">
                Talk To Us
              </h2>

              <p className="mt-0.5 text-xs leading-4 text-black">
                Practical ways to connect with Cup&Commit.
              </p>
            </div>

            <IconButton
              type="button"
              onClick={flow.closeExperience}
              aria-label="Close Talk To Us"
              disableRipple
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-blue-700 bg-white text-base font-bold text-black transition hover:bg-blue-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              sx={{
                padding: 0,
                borderRadius: "0.5rem",
                color: "inherit",
              }}
            >
              ×
            </IconButton>
          </div>

          <div className="border-b-2 border-blue-100 p-5">
            <AIOwnershipAssistant apiBaseUrl={apiBaseUrl} />
          </div>

          {!flow.channel && (
            <div className="min-h-0 p-4">
              <div className="space-y-2">
                {QUICK_ACTIONS.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => flow.selectChannel(action.id)}
                    className="w-full rounded-lg border-2 border-blue-700 bg-white p-3 text-left transition hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700"
                      >
                        {getQuickActionIcon(action.id)}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-black">
                          {action.label}
                        </p>

                        <p className="mt-0.5 text-xs leading-4 text-black">
                          {action.description}
                        </p>
                      </div>

                      <span
                        aria-hidden="true"
                        className="text-lg font-bold text-blue-700"
                      >
                        →
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-4 border-t-2 border-blue-100 pt-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-blue-700">
                  More Cup&Commit
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      trackTalkToUsEvent(
                        ANALYTICS_EVENTS.OWNERSHIP_TOOLKIT_CLICKED,
                      );
                      navigateTo("/ownership-toolkit");
                    }}
                    className="flex items-center gap-2 rounded-lg border-2 border-blue-700 bg-white px-3 py-2.5 text-left text-xs font-bold text-black transition hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  >
                    <span className="shrink-0 text-blue-700">
                      <ToolkitIcon />
                    </span>
                    <span>Ownership Toolkit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      trackTalkToUsEvent(
                        ANALYTICS_EVENTS.OWNERSHIP_LEARNING_CIRCLE_CLICKED,
                      );
                      navigateTo("/learning-circle");
                    }}
                    className="flex items-center gap-2 rounded-lg border-2 border-blue-700 bg-white px-3 py-2.5 text-left text-xs font-bold text-black transition hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  >
                    <span className="shrink-0 text-blue-700">
                      <LearningCircleIcon />
                    </span>
                    <span>Learning Circle</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      trackTalkToUsEvent(
                        ANALYTICS_EVENTS.TALK_TO_US_FEEDBACK_CLICKED,
                      );
                      dispatchElementClick("[aria-label='Give Feedback']");
                    }}
                    className="flex items-center gap-2 rounded-lg border-2 border-blue-700 bg-white px-3 py-2.5 text-left text-xs font-bold text-black transition hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  >
                    <span className="shrink-0 text-blue-700">
                      <FeedbackIcon />
                    </span>
                    <span>Feedback</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      trackTalkToUsEvent(
                        ANALYTICS_EVENTS.TALK_TO_US_REFERRALS_CLICKED,
                      );
                      dispatchElementClick("[aria-label='Give Referrals']");
                    }}
                    className="flex items-center gap-2 rounded-lg border-2 border-blue-700 bg-white px-3 py-2.5 text-left text-xs font-bold text-black transition hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  >
                    <span className="shrink-0 text-blue-700">
                      <GiftIcon />
                    </span>
                    <span>Give Referrals</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {flow.channel && (
            <div className="min-h-0 p-4">
              <div className="mb-4">
                <button
                  type="button"
                  onClick={flow.goBack}
                  disabled={isSubmitting}
                  className="text-xs font-bold text-blue-700 hover:text-black focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  ← Back
                </button>

                <div className="mt-2 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                      {channelTitle}
                    </p>

                    <h3 className="mt-0.5 text-base font-bold text-black">
                      Step {flow.step} of 3
                    </h3>
                  </div>

                  <span className="text-xs font-bold text-black">
                    {flow.step}/3
                  </span>
                </div>

                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className={[
                        "h-1.5 rounded-full",
                        item <= flow.step ? "bg-blue-700" : "bg-blue-100",
                      ].join(" ")}
                    />
                  ))}
                </div>
              </div>

              {flow.step === 1 && (
                <div className="space-y-3">
                  <div>
                    <h4 className="text-lg font-bold text-black">
                      Who are you?
                    </h4>

                    <p className="mt-0.5 text-xs text-black">
                      Start with your basic contact details.
                    </p>
                  </div>

                  <Field
                    label="Name"
                    fieldId="talk-to-us-name"
                    required
                    error={flow.errors.name}
                  >
                    <input
                      id="talk-to-us-name"
                      name="name"
                      autoComplete="name"
                      value={flow.form.name}
                      onChange={(event) =>
                        flow.updateField("name", event.target.value)
                      }
                      placeholder="Your name"
                      disabled={isSubmitting}
                      className={inputClass(Boolean(flow.errors.name))}
                    />
                  </Field>

                  <Field
                    label="Email"
                    fieldId="talk-to-us-email"
                    required
                    error={flow.errors.email}
                  >
                    <input
                      id="talk-to-us-email"
                      name="email"
                      autoComplete="email"
                      type="email"
                      value={flow.form.email}
                      onChange={(event) =>
                        flow.updateField("email", event.target.value)
                      }
                      placeholder="you@example.com"
                      disabled={isSubmitting}
                      className={inputClass(Boolean(flow.errors.email))}
                    />
                  </Field>
                </div>
              )}

              {flow.step === 2 && (
                <div className="space-y-3">
                  <div>
                    <h4 className="text-lg font-bold text-black">
                      About Cup&Commit
                    </h4>

                    <p className="mt-0.5 text-xs text-black">
                      Tell us what best describes your context.
                    </p>
                  </div>

                  <Field
                    label="I am contacting Cup&Commit as"
                    required
                    error={flow.errors.audience}
                  >
                    <div className="grid grid-cols-2 gap-2">
                      {AUDIENCE_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() =>
                            flow.updateField("audience", option.value)
                          }
                          className={[
                            "rounded-lg border-2 px-3 py-2.5 text-xs font-bold transition",
                            flow.form.audience === option.value
                              ? "border-blue-700 bg-blue-700 text-white"
                              : "border-blue-700 bg-white text-black hover:bg-blue-100",
                          ].join(" ")}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </Field>

                  <Field
                    label="Cup&Commit context"
                    fieldId="talk-to-us-service-context"
                    required
                    error={flow.errors.serviceContext}
                  >
                    <select
                      id="talk-to-us-service-context"
                      name="serviceContext"
                      autoComplete="off"
                      value={flow.form.serviceContext}
                      onChange={(event) =>
                        flow.updateField("serviceContext", event.target.value)
                      }
                      className={inputClass(
                        Boolean(flow.errors.serviceContext),
                      )}
                    >
                      <option value="">Select a context</option>

                      {SERVICE_CONTEXTS.map((context) => (
                        <option key={context} value={context}>
                          {context}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              )}

              {flow.step === 3 && flow.channel === "message" && (
                <div className="space-y-3">
                  <div>
                    <h4 className="text-lg font-bold text-black">
                      Your Message
                    </h4>

                    <p className="mt-0.5 text-xs text-black">
                      Send a clear question or inquiry to Cup&Commit.
                    </p>
                  </div>

                  <Field
                    label="Subject"
                    fieldId="talk-to-us-subject"
                    required
                    error={flow.errors.subject}
                  >
                    <input
                      id="talk-to-us-subject"
                      name="subject"
                      autoComplete="off"
                      value={flow.form.subject}
                      onChange={(event) =>
                        flow.updateField("subject", event.target.value)
                      }
                      placeholder="What would you like to discuss?"
                      className={inputClass(Boolean(flow.errors.subject))}
                    />
                  </Field>

                  <Field
                    label="Your Question / Message"
                    fieldId="talk-to-us-message"
                    required
                    error={flow.errors.message}
                  >
                    <textarea
                      id="talk-to-us-message"
                      name="message"
                      autoComplete="off"
                      value={flow.form.message}
                      onChange={(event) =>
                        flow.updateField("message", event.target.value)
                      }
                      rows={3}
                      maxLength={2000}
                      placeholder="Tell Cup&Commit what you need help with..."
                      className={inputClass(Boolean(flow.errors.message))}
                    />

                    <p className="mt-0.5 text-right text-[10px] text-black">
                      {flow.form.message.length}/2000
                    </p>
                  </Field>
                </div>
              )}

              {flow.step === 3 && flow.channel === "call" && (
                <div className="space-y-3">
                  <div>
                    <h4 className="text-lg font-bold text-black">Your Call</h4>

                    <p className="mt-0.5 text-xs text-black">
                      Tell Cup&Commit why you would like to connect.
                    </p>
                  </div>

                  <Field
                    label="Preferred Call Reason"
                    fieldId="talk-to-us-call-reason"
                    required
                    error={flow.errors.callReason}
                  >
                    <input
                      id="talk-to-us-call-reason"
                      name="callReason"
                      autoComplete="off"
                      value={flow.form.callReason}
                      onChange={(event) =>
                        flow.updateField("callReason", event.target.value)
                      }
                      placeholder="e.g. Discuss a project"
                      className={inputClass(Boolean(flow.errors.callReason))}
                    />
                  </Field>

                  <Field
                    label="Call Notes"
                    fieldId="talk-to-us-call-notes"
                    required
                    error={flow.errors.callNotes}
                  >
                    <textarea
                      id="talk-to-us-call-notes"
                      name="callNotes"
                      autoComplete="off"
                      value={flow.form.callNotes}
                      onChange={(event) =>
                        flow.updateField("callNotes", event.target.value)
                      }
                      rows={3}
                      maxLength={1000}
                      placeholder="Add a few details so the call can start with context..."
                      className={inputClass(Boolean(flow.errors.callNotes))}
                    />
                  </Field>
                </div>
              )}

              {flow.step === 3 && flow.channel === "whatsapp" && (
                <div className="space-y-3">
                  <div>
                    <h4 className="text-lg font-bold text-black">
                      Your WhatsApp Message
                    </h4>

                    <p className="mt-0.5 text-xs text-black">
                      Review or customize the message before opening WhatsApp.
                    </p>
                  </div>

                  <Field
                    label="Message"
                    fieldId="talk-to-us-whatsapp-message"
                    required
                    error={flow.errors.whatsappMessage}
                  >
                    <textarea
                      id="talk-to-us-whatsapp-message"
                      name="whatsappMessage"
                      autoComplete="off"
                      value={flow.form.whatsappMessage}
                      onChange={(event) =>
                        flow.updateField("whatsappMessage", event.target.value)
                      }
                      rows={3}
                      maxLength={2000}
                      placeholder="Your WhatsApp message..."
                      className={inputClass(
                        Boolean(flow.errors.whatsappMessage),
                      )}
                    />

                    <p className="mt-0.5 text-right text-[10px] text-black">
                      {flow.form.whatsappMessage.length}/2000
                    </p>
                  </Field>
                </div>
              )}

              {flow.serverError && (
                <div className="mt-3 rounded-lg border-2 border-blue-700 bg-blue-100 p-2.5 text-xs font-bold text-black">
                  {flow.serverError}
                </div>
              )}

              {isSuccess && flow.channel && (
                <div className="mt-4 rounded-xl border-2 border-blue-700 bg-blue-100 p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-700 text-lg font-bold text-white">
                    ✓
                  </div>

                  <h4 className="mt-3 text-lg font-bold text-black">
                    {getSuccessTitle(flow.channel)}
                  </h4>

                  <p className="mt-1 text-xs leading-4 text-black">
                    Your Cup&Commit request has been received.
                  </p>

                  {flow.referenceId && (
                    <p className="mt-2 text-xs font-bold text-blue-700">
                      Reference: {flow.referenceId}
                    </p>
                  )}

                  {(flow.channel === "call" || flow.channel === "whatsapp") && (
                    <button
                      type="button"
                      onClick={flow.openExternalAction}
                      className="mt-3 w-full rounded-lg border-2 border-blue-700 bg-blue-700 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-black focus:outline-none focus:ring-2 focus:ring-blue-700"
                    >
                      {getExternalActionLabel(flow.channel)}
                    </button>
                  )}
                </div>
              )}

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={flow.goBack}
                  disabled={isSubmitting}
                  className="flex-1 rounded-lg border-2 border-blue-700 bg-white px-3 py-2.5 text-xs font-bold text-black hover:bg-blue-100 disabled:opacity-50"
                >
                  Back
                </button>

                {flow.step < 3 && (
                  <button
                    type="button"
                    onClick={flow.goNext}
                    disabled={isSubmitting || !flow.canGoNext}
                    className="flex-1 rounded-lg bg-blue-700 px-3 py-2.5 text-xs font-bold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                )}

                {flow.step === 3 && !isSuccess && flow.channel && (
                  <button
                    type="button"
                    onClick={flow.submitRequest}
                    disabled={isSubmitting}
                    className="flex-1 rounded-lg bg-blue-700 px-3 py-2.5 text-xs font-bold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {getSubmitButtonLabel(flow.channel, flow.submissionState)}
                  </button>
                )}

                {flow.step === 3 && isSuccess && (
                  <button
                    type="button"
                    onClick={flow.closeExperience}
                    className="flex-1 rounded-lg bg-blue-700 px-3 py-2.5 text-xs font-bold text-white hover:bg-black"
                  >
                    Close
                  </button>
                )}
              </div>
            </div>
          )}
        </dialog>
      )}
    </>
  );
}

function Field({
  label,
  fieldId,
  required,
  error,
  children,
}: {
  readonly label: string;
  readonly fieldId?: string;
  readonly required?: boolean;
  readonly error?: string;
  readonly children: ReactNode;
}) {
  return (
    <div>
      {fieldId ? (
        <label
          htmlFor={fieldId}
          className="mb-1.5 block text-sm font-bold text-black"
        >
          {label} {required && <span className="text-blue-700">*</span>}
        </label>
      ) : (
        <div className="mb-1.5 block text-sm font-bold text-black">
          {label} {required && <span className="text-blue-700">*</span>}
        </div>
      )}

      {children}

      {error && (
        <p role="alert" className="mt-1.5 text-sm font-bold text-black">
          {error}
        </p>
      )}
    </div>
  );
}

function inputClass(hasError: boolean) {
  return [
    "w-full rounded-lg border-2 bg-white px-3 py-3 text-sm text-black outline-none transition",
    "focus:ring-2 focus:ring-blue-700",
    hasError ? "border-black" : "border-blue-700",
  ].join(" ");
}
