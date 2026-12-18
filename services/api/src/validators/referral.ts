import {
  isNonEmptyString,
  isStringLengthValid,
  isValidEmail,
  type ValidationResult,
  validationFailure,
  validationSuccess,
} from "./common.js";
import { sanitizeString } from "./sanitize.js";

export type ReferralRelationship = "friend" | "family" | "colleague";

export type CreateReferralInput = {
  referrerName: string;
  referrerEmail: string;
  contactName: string;
  contactEmail: string;
  relationship: ReferralRelationship;
  reason: string;
};

const relationships: ReferralRelationship[] = ["friend", "family", "colleague"];

type ValidationError = {
  field: string;
  message: string;
};

export function validateCreateReferral(
  input: unknown,
): ValidationResult<CreateReferralInput> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return validationFailure([
      {
        field: "body",
        message: "Request body must be an object.",
      },
    ]);
  }

  const body = input as Record<string, unknown>;
  const errors: ValidationError[] = [];

  const requiredTextFields = [
    ["referrerName", "Referrer name", 2, 100],
    ["contactName", "Referral name", 2, 100],
    ["reason", "Referral reason", 1, 2000],
  ] as const;

  for (const [field, label, minLength, maxLength] of requiredTextFields) {
    if (!isNonEmptyString(body[field])) {
      errors.push({
        field,
        message: `${label} is required.`,
      });
      continue;
    }

    if (!isStringLengthValid(body[field], minLength, maxLength)) {
      errors.push({
        field,
        message: `${label} must be between ${minLength} and ${maxLength} characters.`,
      });
    }
  }

  const emailFields = [
    ["referrerEmail", "Referrer email"],
    ["contactEmail", "Referral email"],
  ] as const;

  for (const [field, label] of emailFields) {
    if (!isNonEmptyString(body[field])) {
      errors.push({
        field,
        message: `${label} is required.`,
      });
      continue;
    }

    if (
      !isStringLengthValid(body[field], 5, 254) ||
      !isValidEmail(body[field])
    ) {
      errors.push({
        field,
        message: `Please enter a valid ${label.toLowerCase()}.`,
      });
    }
  }

  if (
    typeof body.relationship !== "string" ||
    !relationships.includes(body.relationship as ReferralRelationship)
  ) {
    errors.push({
      field: "relationship",
      message: "A valid relationship is required.",
    });
  }

  if (errors.length > 0) {
    return validationFailure(errors);
  }

  return validationSuccess({
    referrerName: sanitizeString(body.referrerName as string).trim(),
    referrerEmail: sanitizeString(body.referrerEmail as string).trim(),
    contactName: sanitizeString(body.contactName as string).trim(),
    contactEmail: sanitizeString(body.contactEmail as string).trim(),
    relationship: body.relationship as ReferralRelationship,
    reason: sanitizeString(body.reason as string).trim(),
  });
}
