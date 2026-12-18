import { getApiBaseUrl } from "./api-url";
import { hasAnalyticsConsent } from "./services/cookieConsent";

const apiBaseUrl = getApiBaseUrl(import.meta.env.VITE_API_URL);

type AnalyticsEventType = "view" | "click";

export type AnalyticsEventName =
  | "hero.viewed"
  | "hero.right.viewed"
  | "page.viewed"
  | "navbar.home.clicked"
  | "work.with.me.clicked"
  | "get.quick.wins.clicked"
  | "deliver.my.project.clicked"
  | "deliver.my.project.viewed"
  | "deliver.my.project.completed"
  | "deliver.my.project.abandoned"
  | "mentor.me.clicked"
  | "mentor.me.viewed"
  | "mentor.me.submitted"
  | "mentor.me.completed"
  | "mentor.me.abandoned"
  | "coffee.with.me.clicked"
  | "coffee.with.me.viewed"
  | "coffee.with.me.submitted"
  | "coffee.with.me.completed"
  | "coffee.with.me.abandoned"
  | "ownership.audit.clicked"
  | "ownership.audit.viewed"
  | "ownership.audit.started"
  | "ownership.audit.completed"
  | "ownership.audit.abandoned"
  | "ownership.toolkit.clicked"
  | "ownership.toolkit.viewed"
  | "ownership.toolkit.completed"
  | "ownership.toolkit.downloaded"
  | "ownership.toolkit.abandoned"
  | "ownership.learning.circle.clicked"
  | "ownership.learning.circle.completed"
  | "ownership.learning.circle.abandoned"
  | "circle.view"
  | "circle.join.click"
  | "circle.telegram.redirect"
  | "testimonials.viewed"
  | "testimonials.pagination.clicked"
  | "testimonial.helpful.clicked"
  | "testimonial.story.clicked"
  | "case.studies.viewed"
  | "case.studies.pagination.clicked"
  | "case.study.details.clicked"
  | "follow.us.viewed"
  | "follow.us.clicked"
  | "follow.us.whatsapp.clicked"
  | "follow.us.telegram.clicked"
  | "follow.us.linkedin.clicked"
  | "follow.us.facebook.clicked"
  | "follow.us.youtube.clicked"
  | "share.this.page.viewed"
  | "share.this.page.clicked"
  | "share.this.page.facebook.clicked"
  | "share.this.page.instagram.clicked"
  | "share.this.page.twitter.clicked"
  | "share.this.page.linkedin.clicked"
  | "share.this.page.pinterest.clicked"
  | "share.this.page.tiktok.clicked"
  | "share.this.page.telegram.clicked"
  | "share.this.page.whatsapp.clicked"
  | "share.this.page.youtube.clicked"
  | "share.this.page.snapchat.clicked"
  | "share.this.page.email.clicked"
  | "share.this.page.app.clicked"
  | "share.this.page.copy.link.clicked"
  | "give.referrals.viewed"
  | "give.referrals.clicked"
  | "give.referrals.step.one.completed"
  | "give.referrals.step.two.completed"
  | "give.referrals.completed"
  | "give.feedback.viewed"
  | "give.feedback.clicked"
  | "give.feedback.step.one.completed"
  | "give.feedback.step.two.completed"
  | "give.feedback.completed"
  | "give.feedback.abandoned"
  | "about.cta.clicked"
  | "about.terms.clicked"
  | "about.privacy.clicked"
  | "about.cookie.clicked"
  | "cookie.consent.viewed"
  | "cookie.consent.clicked"
  | "cookie.consent.completed"
  | "cookie.consent.abandoned"
  | "cookie.consent.accepted"
  | "cookie.consent.rejected"
  | "cookie.preferences.saved"
  | "talk.to.us.launcher.hovered"
  | "talk.to.us.launcher.opened"
  | "talk.to.us.drawer.closed"
  | "talk.to.us.message.clicked"
  | "talk.to.us.call.clicked"
  | "talk.to.us.whatsapp.clicked"
  | "talk.to.us.work.with.me.clicked"
  | "talk.to.us.quick.wins.clicked"
  | "talk.to.us.feedback.clicked"
  | "talk.to.us.referrals.clicked"
  | "talk.to.us.channel.selected"
  | "talk.to.us.step.one.completed"
  | "talk.to.us.step.two.completed"
  | "talk.to.us.step.three.viewed"
  | "talk.to.us.validation.error"
  | "talk.to.us.message.submitted"
  | "talk.to.us.call.submitted"
  | "talk.to.us.whatsapp.submitted"
  | "talk.to.us.submission.failed"
  | "talk.to.us.submission.completed"
  | "talk.to.us.abandoned"
  | "talk.to.us.external.action.opened"
  | "notification.alerts.viewed"
  | "notification.alerts.clicked"
  | "notification.push.completed"
  | "notification.guides.completed"
  | "notification.toolkit.completed"
  | "notification.learning.circle.completed"
  | "notification.offers.completed"
  | "notification.abandoned";

export const ANALYTICS_EVENTS = {
  HERO_VIEWED: "hero.viewed",
  HERO_RIGHT_VIEWED: "hero.right.viewed",
  PAGE_VIEWED: "page.viewed",
  NAVBAR_HOME_CLICKED: "navbar.home.clicked",

  WORK_WITH_ME_CLICKED: "work.with.me.clicked",
  GET_QUICK_WINS_CLICKED: "get.quick.wins.clicked",

  DELIVER_MY_PROJECT_CLICKED: "deliver.my.project.clicked",
  DELIVER_MY_PROJECT_VIEWED: "deliver.my.project.viewed",
  DELIVER_MY_PROJECT_COMPLETED: "deliver.my.project.completed",
  DELIVER_MY_PROJECT_ABANDONED: "deliver.my.project.abandoned",

  MENTOR_ME_CLICKED: "mentor.me.clicked",
  MENTOR_ME_VIEWED: "mentor.me.viewed",
  MENTOR_ME_SUBMITTED: "mentor.me.submitted",
  MENTOR_ME_COMPLETED: "mentor.me.completed",
  MENTOR_ME_ABANDONED: "mentor.me.abandoned",

  COFFEE_WITH_ME_CLICKED: "coffee.with.me.clicked",
  COFFEE_WITH_ME_VIEWED: "coffee.with.me.viewed",
  COFFEE_WITH_ME_SUBMITTED: "coffee.with.me.submitted",
  COFFEE_WITH_ME_COMPLETED: "coffee.with.me.completed",
  COFFEE_WITH_ME_ABANDONED: "coffee.with.me.abandoned",

  OWNERSHIP_AUDIT_CLICKED: "ownership.audit.clicked",
  OWNERSHIP_AUDIT_VIEWED: "ownership.audit.viewed",
  OWNERSHIP_AUDIT_STARTED: "ownership.audit.started",
  OWNERSHIP_AUDIT_COMPLETED: "ownership.audit.completed",
  OWNERSHIP_AUDIT_ABANDONED: "ownership.audit.abandoned",

  OWNERSHIP_TOOLKIT_CLICKED: "ownership.toolkit.clicked",
  OWNERSHIP_TOOLKIT_VIEWED: "ownership.toolkit.viewed",
  OWNERSHIP_TOOLKIT_COMPLETED: "ownership.toolkit.completed",
  OWNERSHIP_TOOLKIT_DOWNLOADED: "ownership.toolkit.downloaded",
  OWNERSHIP_TOOLKIT_ABANDONED: "ownership.toolkit.abandoned",

  OWNERSHIP_LEARNING_CIRCLE_CLICKED: "ownership.learning.circle.clicked",
  OWNERSHIP_LEARNING_CIRCLE_COMPLETED: "ownership.learning.circle.completed",
  OWNERSHIP_LEARNING_CIRCLE_ABANDONED: "ownership.learning.circle.abandoned",

  CIRCLE_VIEW: "circle.view",
  CIRCLE_JOIN_CLICK: "circle.join.click",
  CIRCLE_TELEGRAM_REDIRECT: "circle.telegram.redirect",

  TESTIMONIALS_VIEWED: "testimonials.viewed",
  TESTIMONIALS_PAGINATION_CLICKED: "testimonials.pagination.clicked",
  TESTIMONIAL_HELPFUL_CLICKED: "testimonial.helpful.clicked",
  TESTIMONIAL_STORY_CLICKED: "testimonial.story.clicked",

  CASE_STUDIES_VIEWED: "case.studies.viewed",
  CASE_STUDIES_PAGINATION_CLICKED: "case.studies.pagination.clicked",
  CASE_STUDY_DETAILS_CLICKED: "case.study.details.clicked",

  FOLLOW_US_VIEWED: "follow.us.viewed",
  FOLLOW_US_CLICKED: "follow.us.clicked",
  FOLLOW_US_WHATSAPP_CLICKED: "follow.us.whatsapp.clicked",
  FOLLOW_US_TELEGRAM_CLICKED: "follow.us.telegram.clicked",
  FOLLOW_US_LINKEDIN_CLICKED: "follow.us.linkedin.clicked",
  FOLLOW_US_FACEBOOK_CLICKED: "follow.us.facebook.clicked",
  FOLLOW_US_YOUTUBE_CLICKED: "follow.us.youtube.clicked",

  SHARE_THIS_PAGE_VIEWED: "share.this.page.viewed",
  SHARE_THIS_PAGE_CLICKED: "share.this.page.clicked",
  SHARE_THIS_PAGE_FACEBOOK_CLICKED: "share.this.page.facebook.clicked",
  SHARE_THIS_PAGE_INSTAGRAM_CLICKED: "share.this.page.instagram.clicked",
  SHARE_THIS_PAGE_TWITTER_CLICKED: "share.this.page.twitter.clicked",
  SHARE_THIS_PAGE_LINKEDIN_CLICKED: "share.this.page.linkedin.clicked",
  SHARE_THIS_PAGE_PINTEREST_CLICKED: "share.this.page.pinterest.clicked",
  SHARE_THIS_PAGE_TIKTOK_CLICKED: "share.this.page.tiktok.clicked",
  SHARE_THIS_PAGE_TELEGRAM_CLICKED: "share.this.page.telegram.clicked",
  SHARE_THIS_PAGE_WHATSAPP_CLICKED: "share.this.page.whatsapp.clicked",
  SHARE_THIS_PAGE_YOUTUBE_CLICKED: "share.this.page.youtube.clicked",
  SHARE_THIS_PAGE_SNAPCHAT_CLICKED: "share.this.page.snapchat.clicked",
  SHARE_THIS_PAGE_EMAIL_CLICKED: "share.this.page.email.clicked",
  SHARE_THIS_PAGE_APP_CLICKED: "share.this.page.app.clicked",
  SHARE_THIS_PAGE_COPY_LINK_CLICKED: "share.this.page.copy.link.clicked",

  GIVE_REFERRALS_VIEWED: "give.referrals.viewed",
  GIVE_REFERRALS_CLICKED: "give.referrals.clicked",
  GIVE_REFERRALS_STEP_ONE_COMPLETED: "give.referrals.step.one.completed",
  GIVE_REFERRALS_STEP_TWO_COMPLETED: "give.referrals.step.two.completed",
  GIVE_REFERRALS_COMPLETED: "give.referrals.completed",

  GIVE_FEEDBACK_VIEWED: "give.feedback.viewed",
  GIVE_FEEDBACK_CLICKED: "give.feedback.clicked",
  GIVE_FEEDBACK_STEP_ONE_COMPLETED: "give.feedback.step.one.completed",
  GIVE_FEEDBACK_STEP_TWO_COMPLETED: "give.feedback.step.two.completed",
  GIVE_FEEDBACK_COMPLETED: "give.feedback.completed",
  GIVE_FEEDBACK_ABANDONED: "give.feedback.abandoned",

  ABOUT_CTA_CLICKED: "about.cta.clicked",
  ABOUT_TERMS_CLICKED: "about.terms.clicked",
  ABOUT_PRIVACY_CLICKED: "about.privacy.clicked",
  ABOUT_COOKIE_CLICKED: "about.cookie.clicked",

  COOKIE_CONSENT_VIEWED: "cookie.consent.viewed",
  COOKIE_CONSENT_CLICKED: "cookie.consent.clicked",
  COOKIE_CONSENT_COMPLETED: "cookie.consent.completed",
  COOKIE_CONSENT_ABANDONED: "cookie.consent.abandoned",
  COOKIE_CONSENT_ACCEPTED: "cookie.consent.accepted",
  COOKIE_CONSENT_REJECTED: "cookie.consent.rejected",
  COOKIE_PREFERENCES_SAVED: "cookie.preferences.saved",

  NOTIFICATION_ALERTS_VIEWED: "notification.alerts.viewed",
  NOTIFICATION_ALERTS_CLICKED: "notification.alerts.clicked",
  NOTIFICATION_PUSH_COMPLETED: "notification.push.completed",
  NOTIFICATION_GUIDES_COMPLETED: "notification.guides.completed",
  NOTIFICATION_TOOLKIT_COMPLETED: "notification.toolkit.completed",
  NOTIFICATION_LEARNING_CIRCLE_COMPLETED:
    "notification.learning.circle.completed",
  NOTIFICATION_OFFERS_COMPLETED: "notification.offers.completed",
  NOTIFICATION_ABANDONED: "notification.abandoned",

  TALK_TO_US_LAUNCHER_HOVERED: "talk.to.us.launcher.hovered",
  TALK_TO_US_LAUNCHER_OPENED: "talk.to.us.launcher.opened",
  TALK_TO_US_DRAWER_CLOSED: "talk.to.us.drawer.closed",
  TALK_TO_US_MESSAGE_CLICKED: "talk.to.us.message.clicked",
  TALK_TO_US_CALL_CLICKED: "talk.to.us.call.clicked",
  TALK_TO_US_WHATSAPP_CLICKED: "talk.to.us.whatsapp.clicked",
  TALK_TO_US_WORK_WITH_ME_CLICKED: "talk.to.us.work.with.me.clicked",
  TALK_TO_US_QUICK_WINS_CLICKED: "talk.to.us.quick.wins.clicked",
  TALK_TO_US_FEEDBACK_CLICKED: "talk.to.us.feedback.clicked",
  TALK_TO_US_REFERRALS_CLICKED: "talk.to.us.referrals.clicked",
  TALK_TO_US_CHANNEL_SELECTED: "talk.to.us.channel.selected",
  TALK_TO_US_STEP_ONE_COMPLETED: "talk.to.us.step.one.completed",
  TALK_TO_US_STEP_TWO_COMPLETED: "talk.to.us.step.two.completed",
  TALK_TO_US_STEP_THREE_VIEWED: "talk.to.us.step.three.viewed",
  TALK_TO_US_VALIDATION_ERROR: "talk.to.us.validation.error",
  TALK_TO_US_MESSAGE_SUBMITTED: "talk.to.us.message.submitted",
  TALK_TO_US_CALL_SUBMITTED: "talk.to.us.call.submitted",
  TALK_TO_US_WHATSAPP_SUBMITTED: "talk.to.us.whatsapp.submitted",
  TALK_TO_US_SUBMISSION_FAILED: "talk.to.us.submission.failed",
  TALK_TO_US_SUBMISSION_COMPLETED: "talk.to.us.submission.completed",
  TALK_TO_US_ABANDONED: "talk.to.us.abandoned",
  TALK_TO_US_EXTERNAL_ACTION_OPENED: "talk.to.us.external.action.opened",
} as const satisfies Record<string, AnalyticsEventName>;

type Journey =
  | "deliver-my-project"
  | "mentor-me"
  | "coffee-with-me"
  | "ownership-audit"
  | "ownership-toolkit"
  | "ownership-learning-circle"
  | "give-feedback"
  | "talk-to-us"
  | "cookie-consent";

export type ExplicitlyAbandonableJourney = Exclude<
  Journey,
  "give-feedback" | "talk-to-us"
>;

const pendingJourneys = new Set<Journey>();

const clickJourneyMap: Partial<Record<AnalyticsEventName, Journey>> = {
  "deliver.my.project.clicked": "deliver-my-project",
  "mentor.me.clicked": "mentor-me",
  "coffee.with.me.clicked": "coffee-with-me",
  "ownership.audit.clicked": "ownership-audit",
  "ownership.toolkit.clicked": "ownership-toolkit",
  "ownership.learning.circle.clicked": "ownership-learning-circle",
  "give.feedback.clicked": "give-feedback",
  "talk.to.us.launcher.opened": "talk-to-us",
  "cookie.consent.clicked": "cookie-consent",
};

const completionJourneyMap: Partial<Record<AnalyticsEventName, Journey>> = {
  "deliver.my.project.completed": "deliver-my-project",
  "mentor.me.completed": "mentor-me",
  "coffee.with.me.completed": "coffee-with-me",
  "ownership.audit.completed": "ownership-audit",
  "ownership.toolkit.completed": "ownership-toolkit",
  "ownership.learning.circle.completed": "ownership-learning-circle",
  "give.feedback.completed": "give-feedback",
  "talk.to.us.submission.completed": "talk-to-us",
  "cookie.consent.completed": "cookie-consent",
};

const abandonedEventMap: Record<Journey, AnalyticsEventName> = {
  "deliver-my-project": "deliver.my.project.abandoned",
  "mentor-me": "mentor.me.abandoned",
  "coffee-with-me": "coffee.with.me.abandoned",
  "ownership-audit": "ownership.audit.abandoned",
  "ownership-toolkit": "ownership.toolkit.abandoned",
  "ownership-learning-circle": "ownership.learning.circle.abandoned",
  "give-feedback": "give.feedback.abandoned",
  "talk-to-us": "talk.to.us.abandoned",
  "cookie-consent": "cookie.consent.abandoned",
};

export function abandonAnalyticsJourney(
  journey: ExplicitlyAbandonableJourney,
): void {
  if (!pendingJourneys.has(journey)) {
    return;
  }

  trackAnalyticsEvent({
    name: abandonedEventMap[journey],
    eventType: "click",
  });
}

function sendAnalyticsRequest(
  name: AnalyticsEventName,
  eventType: AnalyticsEventType,
  path?: string,
): void {
  const body: {
    name: AnalyticsEventName;
    eventType: AnalyticsEventType;
    path?: string;
  } = {
    name,
    eventType,
  };

  if (path) {
    body.path = path;
  }

  try {
    const request = fetch(`${apiBaseUrl}/api/v1/analytics/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      keepalive: true,
    }) as Promise<Response> | undefined;

    request?.catch(() => undefined);
  } catch {
    // Analytics failures must never interrupt the visitor journey.
  }
}

function handleJourneyState(eventName: AnalyticsEventName): void {
  const startedJourney = clickJourneyMap[eventName];

  if (startedJourney) {
    pendingJourneys.add(startedJourney);
  }

  const completedJourney = completionJourneyMap[eventName];

  if (completedJourney) {
    pendingJourneys.delete(completedJourney);
  }

  const abandonedJourney = (Object.keys(abandonedEventMap) as Journey[]).find(
    (journey) => abandonedEventMap[journey] === eventName,
  );

  if (abandonedJourney) {
    pendingJourneys.delete(abandonedJourney);
  }

  if (eventName === "circle.join.click") {
    pendingJourneys.delete("ownership-learning-circle");
  }
}

function emitPendingAbandonedJourneys(): void {
  if (pendingJourneys.size === 0) {
    return;
  }

  for (const journey of pendingJourneys) {
    sendAnalyticsRequest(abandonedEventMap[journey], "click");
  }

  pendingJourneys.clear();
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", emitPendingAbandonedJourneys);
}

export function trackAnalyticsEvent(event: {
  name: AnalyticsEventName;
  eventType: AnalyticsEventType;
  path?: string;
}): void {
  const isConsentEvent =
    event.name === "cookie.consent.viewed" ||
    event.name === "cookie.consent.clicked" ||
    event.name === "cookie.consent.completed" ||
    event.name === "cookie.consent.abandoned" ||
    event.name === "cookie.consent.accepted" ||
    event.name === "cookie.consent.rejected" ||
    event.name === "cookie.preferences.saved";

  if (!isConsentEvent && !hasAnalyticsConsent()) {
    return;
  }

  if (
    event.name === "talk.to.us.abandoned" &&
    !pendingJourneys.has("talk-to-us")
  ) {
    return;
  }

  handleJourneyState(event.name);

  sendAnalyticsRequest(event.name, event.eventType, event.path);

  if (event.name === "circle.join.click") {
    sendAnalyticsRequest("ownership.learning.circle.completed", "click");
  }
}

export type TalkToUsEventPayload = {
  channel?: "message" | "call" | "whatsapp";
  step?: 1 | 2 | 3;
  action?: string;
  field?: string;
  reason?: string;
};

export function trackTalkToUsEvent(
  eventName: AnalyticsEventName,
  payload?: TalkToUsEventPayload,
): void {
  const isStepThreeView = eventName === "talk.to.us.step.three.viewed";

  const analyticsPath = isStepThreeView ? window.location.pathname : undefined;

  /*
- Keep the payload parameter for compatibility with TalkToUs.tsx.
- The analytics API currently stores only:
- name, eventType and path.
   */
  const hasTalkToUsPayload =
    payload !== undefined && Object.keys(payload).length > 0;

  const eventPath =
    isStepThreeView || hasTalkToUsPayload ? analyticsPath : undefined;

  trackAnalyticsEvent({
    name: eventName,
    eventType: isStepThreeView ? "view" : "click",
    ...(eventPath ? { path: eventPath } : {}),
  });
}
