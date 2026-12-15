export const COOKIE_CONSENT_STORAGE_KEY = "build-me-cookie-consent";
export const COOKIE_CONSENT_VERSION = 1;

export type CookieConsentStatus = "accepted" | "rejected" | "custom";

export type CookiePreferences = {
  readonly analytics: boolean;
};

export type CookieConsent = {
  readonly version: number;
  readonly status: CookieConsentStatus;
  readonly preferences: CookiePreferences;
  readonly updatedAt: string;
};

const DEFAULT_PREFERENCES: CookiePreferences = {
  analytics: false,
};

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function isValidConsentStatus(value: unknown): value is CookieConsentStatus {
  return value === "accepted" || value === "rejected" || value === "custom";
}

function isValidUpdatedAt(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0) {
    return false;
  }

  return !Number.isNaN(Date.parse(value));
}

function parseConsent(value: string | null): CookieConsent | null {
  if (!value) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(value);

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("version" in parsed) ||
      !("status" in parsed) ||
      !("preferences" in parsed) ||
      !("updatedAt" in parsed)
    ) {
      return null;
    }

    const candidate = parsed as {
      version?: unknown;
      status?: unknown;
      preferences?: unknown;
      updatedAt?: unknown;
    };

    if (
      candidate.version !== COOKIE_CONSENT_VERSION ||
      !isValidConsentStatus(candidate.status) ||
      !isValidUpdatedAt(candidate.updatedAt) ||
      typeof candidate.preferences !== "object" ||
      candidate.preferences === null
    ) {
      return null;
    }

    const preferences = candidate.preferences as {
      analytics?: unknown;
    };

    if (typeof preferences.analytics !== "boolean") {
      return null;
    }

    return {
      version: COOKIE_CONSENT_VERSION,
      status: candidate.status,
      preferences: {
        analytics: preferences.analytics,
      },
      updatedAt: candidate.updatedAt,
    };
  } catch {
    return null;
  }
}

export function getCookieConsent(): CookieConsent | null {
  if (!isBrowser()) {
    return null;
  }

  return parseConsent(window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY));
}

export function hasCookieConsentDecision(): boolean {
  return getCookieConsent() !== null;
}

export function hasAnalyticsConsent(): boolean {
  return getCookieConsent()?.preferences.analytics === true;
}

export function saveCookieConsent(
  status: CookieConsentStatus,
  preferences: CookiePreferences,
): CookieConsent {
  const consent: CookieConsent = {
    version: COOKIE_CONSENT_VERSION,
    status,
    preferences: {
      analytics: preferences.analytics,
    },
    updatedAt: new Date().toISOString(),
  };

  if (isBrowser()) {
    window.localStorage.setItem(
      COOKIE_CONSENT_STORAGE_KEY,
      JSON.stringify(consent),
    );

    window.dispatchEvent(
      new CustomEvent("build-me-cookie-consent-changed", {
        detail: consent,
      }),
    );
  }

  return consent;
}

export function getDefaultCookiePreferences(): CookiePreferences {
  return {
    ...DEFAULT_PREFERENCES,
  };
}

export function resetCookieConsent(): void {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.removeItem(COOKIE_CONSENT_STORAGE_KEY);

  window.dispatchEvent(new CustomEvent("build-me-cookie-consent-changed"));
}
