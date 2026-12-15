import { useEffect, useRef } from "react";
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
import { FEATURE_FLAGS } from "../config/featureFlags";

const journeyByPath: Partial<Record<string, ExplicitlyAbandonableJourney>> = {
  "/deliver-my-project": "deliver-my-project",
  "/mentor-me": "mentor-me",
  "/coffee-with-me": "coffee-with-me",
};

export default function AppLayout() {
  const location = useLocation();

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

  return (
    <div className="min-h-screen overflow-x-hidden bg-white">
      <Navbar />

      <main className="block w-full p-0">
        <Outlet />
      </main>

      {FEATURE_FLAGS.showFooter && <Footer />}

      {FEATURE_FLAGS.showGiveFeedback && <GiveFeedback />}

      {FEATURE_FLAGS.showTalkToUs && <TalkToUs />}

      <CookieConsent />
    </div>
  );
}
