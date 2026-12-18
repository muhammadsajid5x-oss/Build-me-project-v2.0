import { useEffect, useRef, useState } from "react";

import { Outlet, useLocation } from "react-router-dom";

import CookieConsent from "../components/CookieConsent/CookieConsent";
import {
  abandonAnalyticsJourney,
  type ExplicitlyAbandonableJourney,
  trackAnalyticsEvent,
} from "../analytics";
import Footer from "../components/Footer/Footer";
import GiveFeedback from "../components/GiveFeedback/GiveFeedback";
import TalkToUs from "../components/TalkToUs/TalkToUs";
import Navbar from "../components/Navbar/Navbar";
import NotificationPreferencesDialog from "../components/NotificationPreferences/NotificationPreferencesDialog";
import { FEATURE_FLAGS } from "../config/featureFlags";

const journeyByPath: Partial<Record<string, ExplicitlyAbandonableJourney>> = {
  "/deliver-my-project": "deliver-my-project",
  "/mentor-me": "mentor-me",
  "/coffee-with-me": "coffee-with-me",
};

export default function AppLayout() {
  const location = useLocation();
  const [notificationOpen, setNotificationOpen] = useState(false);

  const lastTrackedLocationKey = useRef<string | null>(null);
  const lastPathname = useRef(location.pathname);

  useEffect(() => {
    if (lastPathname.current !== location.pathname) {
      const previousJourney = journeyByPath[lastPathname.current];

      if (previousJourney) {
        abandonAnalyticsJourney(previousJourney);
      }

      lastPathname.current = location.pathname;
    }

    if (lastTrackedLocationKey.current === location.key) {
      return;
    }

    lastTrackedLocationKey.current = location.key;

    trackAnalyticsEvent({
      name: "page.viewed",
      eventType: "view",
      path: location.pathname,
    });
  }, [location.key, location.pathname]);

  const openNotifications = () => {
    setNotificationOpen(true);

    trackAnalyticsEvent({
      name: "notification.alerts.clicked",
      eventType: "click",
      path: window.location.pathname,
    });
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-white">
      <Navbar />

      <main className="block w-full p-0 pb-12">
        <Outlet />
      </main>

      {FEATURE_FLAGS.showFooter && <Footer />}

      {FEATURE_FLAGS.showGiveFeedback && <GiveFeedback />}

      {FEATURE_FLAGS.showTalkToUs && <TalkToUs />}

      <button
        type="button"
        onClick={openNotifications}
        aria-label="Cup&Commit Alerts"
        className="fixed right-0 top-[calc(50%+96px)] z-900 flex h-12 w-12 items-center justify-center rounded-l-md border border-black bg-white text-black shadow-lg transition hover:border-blue-700 hover:bg-blue-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>
      </button>

      <NotificationPreferencesDialog
        open={notificationOpen}
        onClose={() => setNotificationOpen(false)}
      />

      <CookieConsent />
    </div>
  );
}
