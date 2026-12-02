import {
  isNonEmptyString,
  isStringLengthValid,
  isValidEmail,
  type ValidationResult,
  validationFailure,
  validationSuccess,
} from "./common.js";
import { sanitizeString } from "./sanitize.js";

export type TalkToUsChannel = "message" | "call" | "whatsapp";

export type TalkToUsAudience = "founder" | "organization";

export type CreateTalkToUsRequest = {
  channel: TalkToUsChannel;
  name: string;
  email: string;
  audience: TalkToUsAudience;
  serviceContext: string;
  subject?: string;
  message?: string;
  callReason?: string;
  callNotes?: string;
  whatsappMessage?: string;
};

type ValidationError = {
  field: string;
  message: string;
};

type RequestBody = Record<string, unknown>;

const channels = new Set<TalkToUsChannel>(["message", "call", "whatsapp"]);

const audiences = new Set<TalkToUsAudience>(["founder", "organization"]);

function addError(errors: ValidationError[], field: string, message: string) {
  errors.push({
    field,
    message,
  });
}

function validateChannel(
  value: unknown,
  errors: ValidationError[],
): TalkToUsChannel | undefined {
  if (typeof value === "string" && channels.has(value as TalkToUsChannel)) {
    return value as TalkToUsChannel;
  }

  addError(errors, "channel", "A valid communication channel is required.");

  return undefined;
}

function validateName(value: unknown, errors: ValidationError[]) {
  if (!isNonEmptyString(value)) {
    addError(errors, "name", "Name is required.");
    return;
  }

  if (!isStringLengthValid(value, 2, 100)) {
    addError(errors, "name", "Name must be between 2 and 100 characters.");
  }
}

function validateEmailField(value: unknown, errors: ValidationError[]) {
  if (!isNonEmptyString(value)) {
    addError(errors, "email", "Email is required.");
    return;
  }

  if (!isStringLengthValid(value, 5, 254) || !isValidEmail(value)) {
    addError(errors, "email", "Please enter a valid email address.");
  }
}

function validateAudience(
  value: unknown,
  errors: ValidationError[],
): TalkToUsAudience | undefined {
  if (typeof value === "string" && audiences.has(value as TalkToUsAudience)) {
    return value as TalkToUsAudience;
  }

  addError(
    errors,
    "audience",
    "Please select whether this is for a founder or organization.",
  );

  return undefined;
}

function validateServiceContext(value: unknown, errors: ValidationError[]) {
  if (!isNonEmptyString(value)) {
    addError(errors, "serviceContext", "Please select a Cup&Commit context.");
    return;
  }

  if (!isStringLengthValid(value, 2, 150)) {
    addError(errors, "serviceContext", "The Cup&Commit context is invalid.");
  }
}

function validateRequiredText(
  value: unknown,
  field: string,
  requiredMessage: string,
  lengthMessage: string,
  minLength: number,
  maxLength: number,
  errors: ValidationError[],
) {
  if (!isNonEmptyString(value)) {
    addError(errors, field, requiredMessage);
    return;
  }

  if (!isStringLengthValid(value, minLength, maxLength)) {
    addError(errors, field, lengthMessage);
  }
}

function validateOptionalText(
  value: unknown,
  field: string,
  label: string,
  minLength: number,
  maxLength: number,
  errors: ValidationError[],
) {
  if (value === undefined) {
    return;
  }

  if (typeof value !== "string") {
    addError(errors, field, `${label} must be text.`);
    return;
  }

  const trimmed = value.trim();

  if (!isStringLengthValid(trimmed, minLength, maxLength)) {
    addError(
      errors,
      field,
      `${label} must be between ${minLength} and ${maxLength} characters.`,
    );
  }
}

function validateMessageChannel(body: RequestBody, errors: ValidationError[]) {
  validateRequiredText(
    body.subject,
    "subject",
    "Subject is required.",
    "Subject must be between 3 and 120 characters.",
    3,
    120,
    errors,
  );

  validateRequiredText(
    body.message,
    "message",
    "Your question or message is required.",
    "Your question or message must be between 10 and 2000 characters.",
    10,
    2000,
    errors,
  );
}

function validateCallChannel(body: RequestBody, errors: ValidationError[]) {
  validateRequiredText(
    body.callReason,
    "callReason",
    "Call reason is required.",
    "Call reason must be between 3 and 120 characters.",
    3,
    120,
    errors,
  );

  validateOptionalText(
    body.callNotes,
    "callNotes",
    "Call notes",
    10,
    1000,
    errors,
  );
}

function validateWhatsAppChannel(body: RequestBody, errors: ValidationError[]) {
  validateRequiredText(
    body.whatsappMessage,
    "whatsappMessage",
    "WhatsApp message is required.",
    "WhatsApp message must be between 10 and 2000 characters.",
    10,
    2000,
    errors,
  );
}

function validateChannelFields(
  body: RequestBody,
  channel: TalkToUsChannel,
  errors: ValidationError[],
) {
  if (channel === "message") {
    validateMessageChannel(body, errors);
    return;
  }

  if (channel === "call") {
    validateCallChannel(body, errors);
    return;
  }

  validateWhatsAppChannel(body, errors);
}

function validateCommonFields(body: RequestBody, errors: ValidationError[]) {
  validateName(body.name, errors);
  validateEmailField(body.email, errors);
  validateAudience(body.audience, errors);
  validateServiceContext(body.serviceContext, errors);
}

function sanitizeOptionalString(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  return sanitizeString(value).trim();
}

function buildValidatedRequest(
  body: RequestBody,
  channel: TalkToUsChannel,
  audience: TalkToUsAudience,
): CreateTalkToUsRequest {
  const result: CreateTalkToUsRequest = {
    channel,
    name: sanitizeString(body.name as string).trim(),
    email: sanitizeString(body.email as string).trim(),
    audience,
    serviceContext: sanitizeString(body.serviceContext as string).trim(),
  };

  const subject = sanitizeOptionalString(body.subject);
  const message = sanitizeOptionalString(body.message);
  const callReason = sanitizeOptionalString(body.callReason);
  const callNotes = sanitizeOptionalString(body.callNotes);
  const whatsappMessage = sanitizeOptionalString(body.whatsappMessage);

  if (subject !== undefined) {
    result.subject = subject;
  }

  if (message !== undefined) {
    result.message = message;
  }

  if (callReason !== undefined) {
    result.callReason = callReason;
  }

  if (callNotes !== undefined) {
    result.callNotes = callNotes;
  }

  if (whatsappMessage !== undefined) {
    result.whatsappMessage = whatsappMessage;
  }

  return result;
}

export function validateCreateTalkToUs(
  input: unknown,
): ValidationResult<CreateTalkToUsRequest> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return validationFailure([
      {
        field: "body",
        message: "Request body must be an object.",
      },
    ]);
  }

  const body = input as RequestBody;
  const errors: ValidationError[] = [];

  const channel = validateChannel(body.channel, errors);
  const audience = validateAudience(body.audience, errors);

  validateCommonFields(body, errors);

  if (channel !== undefined) {
    validateChannelFields(body, channel, errors);
  }

  if (errors.length > 0 || channel === undefined || audience === undefined) {
    return validationFailure(errors);
  }

  return validationSuccess(buildValidatedRequest(body, channel, audience));
}
