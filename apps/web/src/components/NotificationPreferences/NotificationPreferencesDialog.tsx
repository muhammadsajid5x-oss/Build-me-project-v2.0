import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Switch,
  Typography,
} from "@mui/material";

import { trackAnalyticsEvent, type AnalyticsEventName } from "../../analytics";

const STORAGE_KEY = "cupcommit-notification-preferences";

type NotificationPreferences = {
  push: boolean;
  guides: boolean;
  toolkit: boolean;
  learningCircle: boolean;
  offers: boolean;
};

const DEFAULT_PREFERENCES: NotificationPreferences = {
  push: false,
  guides: false,
  toolkit: false,
  learningCircle: false,
  offers: false,
};

type NotificationPreferencesDialogProps = {
  readonly open: boolean;
  readonly onClose: () => void;
};

function loadPreferences(): NotificationPreferences {
  if (typeof window === "undefined") {
    return DEFAULT_PREFERENCES;
  }

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return DEFAULT_PREFERENCES;
    }

    const parsed = JSON.parse(stored) as Partial<NotificationPreferences>;

    return {
      push: parsed.push === true,
      guides: parsed.guides === true,
      toolkit: parsed.toolkit === true,
      learningCircle: parsed.learningCircle === true,
      offers: parsed.offers === true,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }

  return Notification.permission;
}

function getPushDescription(
  permission: NotificationPermission | "unsupported",
): string {
  if (permission === "unsupported" || permission === "denied") {
    return "Blocked in your browser. Allow notifications in site settings first.";
  }

  if (permission === "default") {
    return "Allow browser alerts when important updates go live.";
  }

  return "Browser push notifications are enabled on this device.";
}

export default function NotificationPreferencesDialog({
  open,
  onClose,
}: NotificationPreferencesDialogProps) {
  const [preferences, setPreferences] =
    useState<NotificationPreferences>(DEFAULT_PREFERENCES);

  const [permission, setPermission] = useState<
    NotificationPermission | "unsupported"
  >("unsupported");

  useEffect(() => {
    if (!open) {
      return;
    }

    setPreferences(loadPreferences());
    setPermission(getNotificationPermission());

    trackAnalyticsEvent({
      name: "notification.alerts.viewed",
      eventType: "view",
      path: window.location.pathname,
    });
  }, [open]);

  const updatePreference = (
    key: keyof NotificationPreferences,
    value: boolean,
  ) => {
    setPreferences((current) => ({
      ...current,
      [key]: value,
    }));

    if (!value) {
      return;
    }

    const eventByKey: Record<
      keyof NotificationPreferences,
      AnalyticsEventName
    > = {
      push: "notification.push.completed",
      guides: "notification.guides.completed",
      toolkit: "notification.toolkit.completed",
      learningCircle: "notification.learning.circle.completed",
      offers: "notification.offers.completed",
    };

    trackAnalyticsEvent({
      name: eventByKey[key],
      eventType: "click",
      path: window.location.pathname,
    });
  };

  const handlePushChange = async (enabled: boolean) => {
    if (!enabled) {
      updatePreference("push", false);
      return;
    }

    if (
      typeof window === "undefined" ||
      !("Notification" in window) ||
      Notification.permission === "denied"
    ) {
      return;
    }

    if (Notification.permission === "default") {
      try {
        const nextPermission = await Notification.requestPermission();

        setPermission(nextPermission);

        if (nextPermission !== "granted") {
          setPreferences((current) => ({
            ...current,
            push: false,
          }));

          return;
        }
      } catch {
        setPreferences((current) => ({
          ...current,
          push: false,
        }));

        return;
      }
    }

    setPermission(getNotificationPermission());
    updatePreference("push", true);
  };

  const handleDone = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Preferences are best-effort and must not interrupt the visitor.
    }

    onClose();
  };

  const handleClose = () => {
    trackAnalyticsEvent({
      name: "notification.abandoned",
      eventType: "click",
      path: window.location.pathname,
    });

    onClose();
  };

  const pushUnsupported =
    permission === "unsupported" || permission === "denied";

  const pushDescription = getPushDescription(permission);

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="notification-preferences-title"
      sx={{
        "& .MuiDialog-paper": {
          borderRadius: "6px",
          border: "1px solid #000000",
          backgroundColor: "#FFFFFF",
          margin: {
            xs: "8px",
            sm: "12px",
          },
          width: {
            xs: "calc(100% - 16px)",
            sm: "calc(100% - 24px)",
          },
        },
      }}
    >
      <DialogTitle
        id="notification-preferences-title"
        sx={{
          position: "relative",
          px: {
            xs: 1.75,
            sm: 3,
          },
          pt: {
            xs: 1.75,
            sm: 3,
          },
          pb: {
            xs: 1.25,
            sm: 2,
          },
          pr: {
            xs: 5.5,
            sm: 7,
          },
          borderBottom: "1px solid #DBEAFE",
          backgroundColor: "#FFFFFF",
        }}
      >
        <Typography
          component="div"
          sx={{
            fontSize: {
              xs: "1.15rem",
              sm: "1.35rem",
            },
            lineHeight: 1.2,
            fontWeight: 800,
            color: "#1D4ED8",
          }}
        >
          Cup&Commit Alerts
        </Typography>

        <Typography
          component="div"
          sx={{
            mt: {
              xs: 0.5,
              sm: 0.75,
            },
            fontSize: {
              xs: "0.78rem",
              sm: "0.9rem",
            },
            lineHeight: {
              xs: 1.35,
              sm: 1.5,
            },
            fontWeight: 400,
            color: "#000000",
          }}
        >
          Control which Cup&Commit updates reach you. Stored directly on this
          device.
        </Typography>

        <Button
          type="button"
          onClick={handleClose}
          aria-label="Close notification preferences"
          sx={{
            position: "absolute",
            right: {
              xs: 8,
              sm: 12,
            },
            top: {
              xs: 8,
              sm: 12,
            },
            minWidth: 36,
            width: 36,
            height: 36,
            p: 0,
            color: "#000000",
            border: "1px solid #000000",
            borderRadius: "6px",
            fontSize: "1.4rem",
            lineHeight: 1,
            "&:hover": {
              color: "#FFFFFF",
              backgroundColor: "#1D4ED8",
              borderColor: "#1D4ED8",
            },
          }}
        >
          ×
        </Button>
      </DialogTitle>

      <DialogContent
        dividers
        sx={{
          px: {
            xs: 1.5,
            sm: 3,
          },
          py: {
            xs: 1,
            sm: 1.5,
          },
          borderColor: "#DBEAFE",
          backgroundColor: "#FFFFFF",
          overflow: "visible",
        }}
      >
        <Stack spacing={0.75}>
          <NotificationPreferenceCard
            title="Push notifications"
            description={pushDescription}
            checked={preferences.push}
            disabled={pushUnsupported}
            ariaLabel="Enable push notifications"
            onChange={(checked) => {
              void handlePushChange(checked);
            }}
          />

          <NotificationPreferenceCard
            title="New guides & case studies"
            description="Fresh articles, delivery breakdowns, and engineering insights."
            checked={preferences.guides}
            ariaLabel="Enable New guides and case studies notifications"
            onChange={(checked) => updatePreference("guides", checked)}
          />

          <NotificationPreferenceCard
            title="Toolkit & audit updates"
            description="New Ownership Toolkit templates, checklists, and audit improvements."
            checked={preferences.toolkit}
            ariaLabel="Enable Toolkit and audit updates notifications"
            onChange={(checked) => updatePreference("toolkit", checked)}
          />

          <NotificationPreferenceCard
            title="Learning Circle & sessions"
            description="Live Learning Circle meet-ups, workshops, and community discussions."
            checked={preferences.learningCircle}
            ariaLabel="Enable Learning Circle and sessions notifications"
            onChange={(checked) => updatePreference("learningCircle", checked)}
          />

          <NotificationPreferenceCard
            title="Service availability & offers"
            description="Open project delivery slots, mentoring availability, and quick-win packages."
            checked={preferences.offers}
            ariaLabel="Enable Service availability and offers notifications"
            onChange={(checked) => updatePreference("offers", checked)}
          />
        </Stack>
      </DialogContent>

      <DialogActions
        sx={{
          px: {
            xs: 1.5,
            sm: 3,
          },
          py: {
            xs: 1,
            sm: 1.5,
          },
          backgroundColor: "#FFFFFF",
        }}
      >
        <Button
          type="button"
          fullWidth
          onClick={handleDone}
          sx={{
            minHeight: 44,
            backgroundColor: "#1D4ED8",
            color: "#FFFFFF",
            border: "1px solid #1D4ED8",
            borderRadius: "6px",
            fontWeight: 800,
            textTransform: "none",
            "&:hover": {
              backgroundColor: "#000000",
              borderColor: "#000000",
            },
            "&:focus-visible": {
              outline: "2px solid #1D4ED8",
              outlineOffset: "2px",
            },
          }}
        >
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function NotificationPreferenceCard({
  title,
  description,
  checked,
  disabled = false,
  ariaLabel,
  onChange,
}: {
  readonly title: string;
  readonly description: string;
  readonly checked: boolean;
  readonly disabled?: boolean;
  readonly ariaLabel: string;
  readonly onChange: (checked: boolean) => void;
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        width: "100%",
        boxSizing: "border-box",
        border: "1px solid #1D4ED8",
        borderRadius: "6px",
        backgroundColor: "#FFFFFF",
        transition: "background-color 150ms ease",
        "&:hover": {
          backgroundColor: "#DBEAFE",
        },
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: {
            xs: 1,
            sm: 2,
          },
          width: "100%",
          minHeight: 64,
          px: {
            xs: 1.25,
            sm: 1.75,
          },
          py: 1,
          boxSizing: "border-box",
        }}
      >
        <Box
          sx={{
            minWidth: 0,
            flex: 1,
          }}
        >
          <Typography
            component="div"
            sx={{
              fontSize: {
                xs: "0.82rem",
                sm: "0.9rem",
              },
              lineHeight: 1.25,
              fontWeight: 800,
              color: "#1D4ED8",
            }}
          >
            {title}
          </Typography>

          <Typography
            component="div"
            sx={{
              mt: 0.35,
              fontSize: {
                xs: "0.7rem",
                sm: "0.75rem",
              },
              lineHeight: 1.3,
              color: "#000000",
            }}
          >
            {description}
          </Typography>
        </Box>

        <Switch
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          slotProps={{
            input: {
              "aria-label": ariaLabel,
            },
          }}
          sx={{
            flexShrink: 0,
            mr: 0,
            "& .MuiSwitch-switchBase": {
              color: "#FFFFFF",
            },
            "& .MuiSwitch-switchBase.Mui-checked": {
              color: "#FFFFFF",
            },
            "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
              backgroundColor: "#1D4ED8",
              opacity: 1,
            },
            "& .MuiSwitch-track": {
              backgroundColor: "#DBEAFE",
              border: "1px solid #1D4ED8",
              opacity: 1,
            },
            "& .MuiSwitch-thumb": {
              backgroundColor: "#FFFFFF",
              border: "1px solid #1D4ED8",
              boxShadow: "none",
            },
            "& .MuiSwitch-switchBase.Mui-disabled": {
              color: "#FFFFFF",
              opacity: 0.7,
            },
            "& .MuiSwitch-switchBase.Mui-disabled + .MuiSwitch-track": {
              backgroundColor: "#DBEAFE",
              borderColor: "#1D4ED8",
              opacity: 0.7,
            },
          }}
        />
      </Box>
    </Paper>
  );
}
