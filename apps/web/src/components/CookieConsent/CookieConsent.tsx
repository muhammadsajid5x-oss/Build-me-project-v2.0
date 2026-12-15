import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Paper,
  Stack,
  Switch,
  Typography,
} from "@mui/material";

import { ANALYTICS_EVENTS, trackAnalyticsEvent } from "../../analytics";
import {
  getCookieConsent,
  getDefaultCookiePreferences,
  saveCookieConsent,
  type CookiePreferences,
} from "../../services/cookieConsent";

type CookieConsentMode = "banner" | "preferences";
type CookieConsentStatus = "accepted" | "rejected" | "custom";

function currentPath(): string {
  if (typeof window === "undefined") {
    return "/";
  }

  return window.location.pathname || "/";
}

function saveCookiePreferences(
  status: CookieConsentStatus,
  preferences: CookiePreferences,
): void {
  saveCookieConsent(status, preferences);

  if (status === "accepted") {
    trackAnalyticsEvent({
      name: ANALYTICS_EVENTS.COOKIE_CONSENT_ACCEPTED,
      eventType: "click",
      path: currentPath(),
    });
  }

  if (status === "rejected") {
    trackAnalyticsEvent({
      name: ANALYTICS_EVENTS.COOKIE_CONSENT_REJECTED,
      eventType: "click",
      path: currentPath(),
    });
  }

  if (status === "custom") {
    trackAnalyticsEvent({
      name: ANALYTICS_EVENTS.COOKIE_PREFERENCES_SAVED,
      eventType: "click",
      path: currentPath(),
    });
  }

  trackAnalyticsEvent({
    name: ANALYTICS_EVENTS.COOKIE_CONSENT_COMPLETED,
    eventType: "click",
    path: currentPath(),
  });
}

function trackCookieConsentClicked(): void {
  trackAnalyticsEvent({
    name: ANALYTICS_EVENTS.COOKIE_CONSENT_CLICKED,
    eventType: "click",
    path: currentPath(),
  });
}

function trackCookieConsentViewed(): void {
  trackAnalyticsEvent({
    name: ANALYTICS_EVENTS.COOKIE_CONSENT_VIEWED,
    eventType: "view",
    path: currentPath(),
  });
}

function trackCookieConsentAbandoned(): void {
  trackAnalyticsEvent({
    name: ANALYTICS_EVENTS.COOKIE_CONSENT_ABANDONED,
    eventType: "click",
    path: currentPath(),
  });
}

export default function CookieConsent() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<CookieConsentMode>("banner");
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    const consent = getCookieConsent();

    if (consent) {
      setAnalyticsEnabled(consent.preferences.analytics);
      return;
    }

    setMode("banner");
    setOpen(true);
    trackCookieConsentViewed();
  }, []);

  const acceptAll = () => {
    trackCookieConsentClicked();

    saveCookiePreferences("accepted", {
      analytics: true,
    });

    setAnalyticsEnabled(true);
    setMode("banner");
    setOpen(false);
  };

  const rejectNonEssential = () => {
    trackCookieConsentClicked();

    saveCookiePreferences("rejected", {
      analytics: false,
    });

    setAnalyticsEnabled(false);
    setMode("banner");
    setOpen(false);
  };

  const openPreferences = () => {
    const consent = getCookieConsent();

    setAnalyticsEnabled(
      consent?.preferences.analytics ?? getDefaultCookiePreferences().analytics,
    );

    setMode("preferences");
    setOpen(true);

    trackCookieConsentClicked();
    trackCookieConsentViewed();
  };

  const cancelPreferences = () => {
    setMode("banner");
    setOpen(true);
    trackCookieConsentAbandoned();
  };

  const saveCustomPreferences = () => {
    trackCookieConsentClicked();

    saveCookiePreferences("custom", {
      analytics: analyticsEnabled,
    });

    setMode("banner");
    setOpen(false);
  };

  return (
    <>
      {open && mode === "banner" ? (
        <Paper
          component="section"
          role="dialog"
          aria-labelledby="cookie-consent-title"
          aria-describedby="cookie-consent-description"
          elevation={8}
          sx={{
            position: "fixed",
            zIndex: 1400,
            left: { xs: 12, sm: 24 },
            right: { xs: 12, sm: 24 },
            bottom: { xs: 12, sm: 24 },
            maxWidth: 900,
            mx: "auto",
            p: { xs: 2, sm: 3 },
            border: "1px solid #1D4ED8",
            borderRadius: 3,
            backgroundColor: "#ffffff",
          }}
        >
          <Stack spacing={2}>
            <Box>
              <Typography
                id="cookie-consent-title"
                component="h2"
                variant="h6"
                sx={{
                  fontWeight: 700,
                  color: "#000000",
                }}
              >
                Cookie preferences
              </Typography>

              <Typography
                id="cookie-consent-description"
                variant="body2"
                sx={{
                  mt: 1,
                  color: "#333333",
                  lineHeight: 1.7,
                }}
              >
                We use essential technologies to operate Build Me. With your
                permission, we may also use analytics to understand how visitors
                interact with the website and improve the experience.
              </Typography>
            </Box>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              useFlexGap
              sx={{
                flexWrap: "wrap",
              }}
            >
              <Button
                type="button"
                variant="contained"
                onClick={acceptAll}
                sx={{
                  backgroundColor: "#000000",
                  "&:hover": {
                    backgroundColor: "#1D4ED8",
                  },
                }}
              >
                Accept all
              </Button>

              <Button
                type="button"
                variant="outlined"
                onClick={rejectNonEssential}
                sx={{
                  borderColor: "#000000",
                  color: "#000000",
                  "&:hover": {
                    borderColor: "#1D4ED8",
                    backgroundColor: "#DBEAFE",
                  },
                }}
              >
                Reject non-essential
              </Button>

              <Button
                type="button"
                variant="text"
                onClick={openPreferences}
                sx={{
                  color: "#1D4ED8",
                }}
              >
                Manage preferences
              </Button>
            </Stack>
          </Stack>
        </Paper>
      ) : null}

      <Dialog
        open={open && mode === "preferences"}
        onClose={cancelPreferences}
        fullWidth
        maxWidth="sm"
        aria-labelledby="cookie-preferences-title"
      >
        <DialogTitle
          id="cookie-preferences-title"
          sx={{
            fontWeight: 700,
          }}
        >
          Manage cookie preferences
        </DialogTitle>

        <DialogContent dividers>
          <Stack spacing={3}>
            <Typography variant="body2" color="text.secondary">
              Choose which optional technologies you allow. Essential
              functionality remains enabled because it is required to operate
              the website.
            </Typography>

            <Paper
              variant="outlined"
              sx={{
                p: 2,
                borderColor: "#1D4ED8",
              }}
            >
              <FormControlLabel
                control={
                  <Switch
                    checked
                    disabled
                    slotProps={{
                      input: {
                        "aria-label":
                          "Essential technologies are always enabled",
                      },
                    }}
                  />
                }
                label={
                  <Box>
                    <Typography
                      component="span"
                      sx={{
                        fontWeight: 700,
                      }}
                    >
                      Essential
                    </Typography>

                    <Typography
                      component="span"
                      variant="body2"
                      color="text.secondary"
                      sx={{
                        display: "block",
                      }}
                    >
                      Required for core website functionality.
                    </Typography>
                  </Box>
                }
              />
            </Paper>

            <Paper
              variant="outlined"
              sx={{
                p: 2,
                borderColor: "#1D4ED8",
              }}
            >
              <FormControlLabel
                control={
                  <Switch
                    checked={analyticsEnabled}
                    onChange={(event) => {
                      setAnalyticsEnabled(event.target.checked);
                    }}
                    slotProps={{
                      input: {
                        "aria-label": "Allow analytics",
                      },
                    }}
                  />
                }
                label={
                  <Box>
                    <Typography
                      component="span"
                      sx={{
                        fontWeight: 700,
                      }}
                    >
                      Analytics
                    </Typography>

                    <Typography
                      component="span"
                      variant="body2"
                      color="text.secondary"
                      sx={{
                        display: "block",
                      }}
                    >
                      Allows product analytics events used to understand visitor
                      behaviour.
                    </Typography>
                  </Box>
                }
              />
            </Paper>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button type="button" onClick={cancelPreferences}>
            Cancel
          </Button>

          <Button
            type="button"
            variant="contained"
            onClick={saveCustomPreferences}
            sx={{
              backgroundColor: "#000000",
              "&:hover": {
                backgroundColor: "#1D4ED8",
              },
            }}
          >
            Save preferences
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export function CookieSettingsButton() {
  const [open, setOpen] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    const consent = getCookieConsent();

    setAnalyticsEnabled(consent?.preferences.analytics ?? false);
  }, []);

  const savePreferences = () => {
    saveCookiePreferences("custom", {
      analytics: analyticsEnabled,
    });

    setOpen(false);
  };

  const openSettings = () => {
    const consent = getCookieConsent();

    setAnalyticsEnabled(consent?.preferences.analytics ?? false);
    setOpen(true);

    trackCookieConsentClicked();
    trackCookieConsentViewed();
  };

  const cancelSettings = () => {
    setOpen(false);
    trackCookieConsentAbandoned();
  };

  return (
    <>
      <Button
        type="button"
        size="small"
        variant="outlined"
        onClick={openSettings}
        sx={{
          borderColor: "#1D4ED8",
          color: "#1D4ED8",
          textTransform: "none",
        }}
      >
        Cookie settings
      </Button>

      <Dialog
        open={open}
        onClose={cancelSettings}
        fullWidth
        maxWidth="sm"
        aria-labelledby="cookie-settings-title"
      >
        <DialogTitle
          id="cookie-settings-title"
          sx={{
            fontWeight: 700,
          }}
        >
          Cookie settings
        </DialogTitle>

        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Update your optional cookie preferences at any time.
            </Typography>

            <FormControlLabel
              control={
                <Switch
                  checked={analyticsEnabled}
                  onChange={(event) => {
                    setAnalyticsEnabled(event.target.checked);
                  }}
                  slotProps={{
                    input: {
                      "aria-label": "Allow analytics",
                    },
                  }}
                />
              }
              label="Analytics"
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button type="button" onClick={cancelSettings}>
            Cancel
          </Button>

          <Button
            type="button"
            variant="contained"
            onClick={savePreferences}
            sx={{
              backgroundColor: "#000000",
              "&:hover": {
                backgroundColor: "#1D4ED8",
              },
            }}
          >
            Save preferences
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
