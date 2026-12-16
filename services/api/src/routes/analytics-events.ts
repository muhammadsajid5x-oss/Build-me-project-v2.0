import { rateLimit } from "express-rate-limit";
import { Router } from "express";
import { logger } from "@build-me/utils/logging";

const router = Router();

type AnalyticsEventType = "view" | "click";

const databaseErrorDetails = (
  error: unknown,
  seen = new Set<object>(),
  depth = 0,
): Record<string, unknown> => {
  if (typeof error !== "object" || error === null) {
    return { message: String(error) };
  }

  if (seen.has(error)) {
    return { name: "CircularErrorCause" };
  }
  seen.add(error);

  const details: Record<string, unknown> = {};
  for (const key of [
    "name",
    "message",
    "severity",
    "code",
    "detail",
    "hint",
    "constraint",
    "schema",
    "table",
    "column",
    "dataType",
    "where",
    "routine",
  ]) {
    const value = Reflect.get(error, key);
    if (typeof value === "string") {
      details[key] = value;
    }
  }

  const cause = Reflect.get(error, "cause");
  if (cause !== undefined && depth < 4) {
    details.cause = databaseErrorDetails(cause, seen, depth + 1);
  }

  return details;
};

type AnalyticsEventDefinition = {
  readonly eventType: AnalyticsEventType;
  readonly buildProperties: (path?: string) => Record<string, unknown>;
};

const pageViewProperties = (path?: string): Record<string, unknown> => ({
  feature: "page",
  data: { path },
});

const deliveryProjectProperties = (): Record<string, unknown> => ({
  feature: "deliver-my-project",
  data: { destination: "/deliver-my-project" },
});

const coffeeWithMeProperties = (): Record<string, unknown> => ({
  feature: "coffee-with-me",
  data: { destination: "/coffee-with-me" },
});

const testimonialsViewProperties = (
  path?: string,
): Record<string, unknown> => ({
  feature: "testimonials",
  data: {
    action: "viewed",
    path,
  },
});

const testimonialsPaginationProperties = (): Record<string, unknown> => ({
  feature: "testimonials",
  data: { action: "pagination-clicked" },
});

const testimonialHelpfulProperties = (): Record<string, unknown> => ({
  feature: "testimonial",
  data: { action: "helpful-clicked" },
});

const testimonialStoryProperties = (): Record<string, unknown> => ({
  feature: "testimonial",
  data: { action: "story-clicked" },
});

const caseStudiesViewProperties = (path?: string): Record<string, unknown> => ({
  feature: "case-studies",
  data: {
    action: "viewed",
    path,
  },
});

const caseStudiesPaginationProperties = (): Record<string, unknown> => ({
  feature: "case-studies",
  data: { action: "pagination-clicked" },
});

const caseStudyDetailsProperties = (): Record<string, unknown> => ({
  feature: "case-study",
  data: { action: "details-clicked" },
});

const followUsViewProperties = (path?: string): Record<string, unknown> => ({
  feature: "follow-us",
  data: {
    action: "viewed",
    path,
  },
});

const followUsClickProperties = (): Record<string, unknown> => ({
  feature: "follow-us",
  data: { action: "clicked" },
});

const followUsPlatformClickProperties = (
  platform: "whatsapp" | "telegram" | "linkedin" | "facebook" | "youtube",
): Record<string, unknown> => ({
  feature: "follow-us",
  data: {
    action: `${platform}-clicked`,
  },
});

const shareThisPageViewProperties = (
  path?: string,
): Record<string, unknown> => ({
  feature: "share-this-page",
  data: {
    action: "viewed",
    path,
  },
});

const shareThisPageClickProperties = (): Record<string, unknown> => ({
  feature: "share-this-page",
  data: {
    action: "clicked",
  },
});

const shareThisPageChannelClickProperties = (
  channel:
    | "facebook"
    | "instagram"
    | "twitter"
    | "linkedin"
    | "pinterest"
    | "tiktok"
    | "telegram"
    | "whatsapp"
    | "youtube"
    | "snapchat"
    | "email"
    | "app"
    | "copy-link",
): Record<string, unknown> => ({
  feature: "share-this-page",
  data: {
    action: `${channel}-clicked`,
  },
});

const giveReferralsViewProperties = (
  path?: string,
): Record<string, unknown> => ({
  feature: "give-referrals",
  data: {
    action: "viewed",
    path,
  },
});

const giveReferralsClickProperties = (
  action: string,
): Record<string, unknown> => ({
  feature: "give-referrals",
  data: {
    action,
  },
});

type CookieConsentAction =
  | "viewed"
  | "clicked"
  | "completed"
  | "abandoned"
  | "accepted"
  | "rejected"
  | "preferences-saved";

const cookieConsentProperties = (
  action: CookieConsentAction,
): ((path?: string) => Record<string, unknown>) => {
  return (path?: string): Record<string, unknown> => ({
    feature: "cookie-consent",
    data: {
      action,
      ...(path ? { path } : {}),
    },
  });
};

type NotificationAction =
  | "viewed"
  | "clicked"
  | "push-completed"
  | "guides-completed"
  | "toolkit-completed"
  | "learning-circle-completed"
  | "offers-completed"
  | "abandoned";

const notificationProperties = (
  action: NotificationAction,
): ((path?: string) => Record<string, unknown>) => {
  return (path?: string): Record<string, unknown> => ({
    feature: "notifications",
    data: {
      action,
      ...(path ? { path } : {}),
    },
  });
};

const eventDefinitions: Record<string, AnalyticsEventDefinition> = {
  "hero.viewed": {
    eventType: "view",
    buildProperties: pageViewProperties,
  },

  "mentor.me.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "mentor-me",
      data: { action: "clicked" },
    }),
  },

  "mentor.me.viewed": {
    eventType: "view",
    buildProperties: pageViewProperties,
  },

  "mentor.me.submitted": {
    eventType: "click",
    buildProperties: () => ({
      feature: "mentor-me",
      data: { action: "submitted" },
    }),
  },

  "mentor.me.completed": {
    eventType: "click",
    buildProperties: () => ({
      feature: "mentor-me",
      data: { action: "completed" },
    }),
  },

  "hero.right.viewed": {
    eventType: "view",
    buildProperties: pageViewProperties,
  },

  "page.viewed": {
    eventType: "view",
    buildProperties: pageViewProperties,
  },

  "coffee.with.me.viewed": {
    eventType: "view",
    buildProperties: pageViewProperties,
  },

  "navbar.home.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "navbar",
      data: { destination: "/" },
    }),
  },

  "work.with.me.clicked": {
    eventType: "click",
    buildProperties: deliveryProjectProperties,
  },

  "get.quick.wins.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "quick-wins",
      data: { action: "clicked" },
    }),
  },

  "coffee.with.me.clicked": {
    eventType: "click",
    buildProperties: coffeeWithMeProperties,
  },

  "coffee.with.me.submitted": {
    eventType: "click",
    buildProperties: () => ({
      feature: "coffee-with-me",
      data: { action: "submitted" },
    }),
  },

  "coffee.with.me.completed": {
    eventType: "click",
    buildProperties: () => ({
      feature: "coffee-with-me",
      data: { action: "completed" },
    }),
  },

  "deliver.my.project.clicked": {
    eventType: "click",
    buildProperties: deliveryProjectProperties,
  },

  "deliver.my.project.viewed": {
    eventType: "view",
    buildProperties: pageViewProperties,
  },

  "deliver.my.project.completed": {
    eventType: "click",
    buildProperties: deliveryProjectProperties,
  },

  "ownership.audit.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "ownership-audit",
      data: { action: "clicked" },
    }),
  },

  "ownership.audit.viewed": {
    eventType: "view",
    buildProperties: pageViewProperties,
  },

  "ownership.audit.started": {
    eventType: "click",
    buildProperties: () => ({
      feature: "ownership-audit",
      data: { action: "started" },
    }),
  },

  "ownership.audit.completed": {
    eventType: "click",
    buildProperties: () => ({
      feature: "ownership-audit",
      data: { action: "completed" },
    }),
  },

  "ownership.toolkit.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "ownership-toolkit",
      data: { action: "clicked" },
    }),
  },

  "ownership.toolkit.viewed": {
    eventType: "view",
    buildProperties: pageViewProperties,
  },

  "ownership.toolkit.completed": {
    eventType: "click",
    buildProperties: () => ({
      feature: "ownership-toolkit",
      data: { action: "completed" },
    }),
  },

  "ownership.toolkit.downloaded": {
    eventType: "click",
    buildProperties: () => ({
      feature: "ownership-toolkit",
      data: { action: "downloaded" },
    }),
  },

  "ownership.learning.circle.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "ownership-learning-circle",
      data: { action: "open" },
    }),
  },

  "circle.view": {
    eventType: "view",
    buildProperties: pageViewProperties,
  },

  "circle.join.click": {
    eventType: "click",
    buildProperties: () => ({
      feature: "ownership-learning-circle",
      data: { action: "join" },
    }),
  },

  "circle.telegram.redirect": {
    eventType: "click",
    buildProperties: () => ({
      feature: "ownership-learning-circle",
      data: { action: "telegram-redirect" },
    }),
  },

  "testimonials.viewed": {
    eventType: "view",
    buildProperties: testimonialsViewProperties,
  },

  "testimonials.pagination.clicked": {
    eventType: "click",
    buildProperties: testimonialsPaginationProperties,
  },

  "testimonial.helpful.clicked": {
    eventType: "click",
    buildProperties: testimonialHelpfulProperties,
  },

  "testimonial.story.clicked": {
    eventType: "click",
    buildProperties: testimonialStoryProperties,
  },

  "case.studies.viewed": {
    eventType: "view",
    buildProperties: caseStudiesViewProperties,
  },

  "case.studies.pagination.clicked": {
    eventType: "click",
    buildProperties: caseStudiesPaginationProperties,
  },

  "case.study.details.clicked": {
    eventType: "click",
    buildProperties: caseStudyDetailsProperties,
  },

  "follow.us.viewed": {
    eventType: "view",
    buildProperties: followUsViewProperties,
  },

  "follow.us.clicked": {
    eventType: "click",
    buildProperties: followUsClickProperties,
  },

  "follow.us.whatsapp.clicked": {
    eventType: "click",
    buildProperties: () => followUsPlatformClickProperties("whatsapp"),
  },

  "follow.us.telegram.clicked": {
    eventType: "click",
    buildProperties: () => followUsPlatformClickProperties("telegram"),
  },

  "follow.us.linkedin.clicked": {
    eventType: "click",
    buildProperties: () => followUsPlatformClickProperties("linkedin"),
  },

  "follow.us.facebook.clicked": {
    eventType: "click",
    buildProperties: () => followUsPlatformClickProperties("facebook"),
  },

  "share.this.page.viewed": {
    eventType: "view",
    buildProperties: shareThisPageViewProperties,
  },

  "share.this.page.clicked": {
    eventType: "click",
    buildProperties: shareThisPageClickProperties,
  },

  "share.this.page.facebook.clicked": {
    eventType: "click",
    buildProperties: () => shareThisPageChannelClickProperties("facebook"),
  },

  "share.this.page.instagram.clicked": {
    eventType: "click",
    buildProperties: () => shareThisPageChannelClickProperties("instagram"),
  },

  "share.this.page.twitter.clicked": {
    eventType: "click",
    buildProperties: () => shareThisPageChannelClickProperties("twitter"),
  },

  "share.this.page.linkedin.clicked": {
    eventType: "click",
    buildProperties: () => shareThisPageChannelClickProperties("linkedin"),
  },

  "share.this.page.pinterest.clicked": {
    eventType: "click",
    buildProperties: () => shareThisPageChannelClickProperties("pinterest"),
  },

  "share.this.page.tiktok.clicked": {
    eventType: "click",
    buildProperties: () => shareThisPageChannelClickProperties("tiktok"),
  },

  "share.this.page.telegram.clicked": {
    eventType: "click",
    buildProperties: () => shareThisPageChannelClickProperties("telegram"),
  },

  "share.this.page.whatsapp.clicked": {
    eventType: "click",
    buildProperties: () => shareThisPageChannelClickProperties("whatsapp"),
  },

  "share.this.page.youtube.clicked": {
    eventType: "click",
    buildProperties: () => shareThisPageChannelClickProperties("youtube"),
  },

  "share.this.page.snapchat.clicked": {
    eventType: "click",
    buildProperties: () => shareThisPageChannelClickProperties("snapchat"),
  },

  "share.this.page.email.clicked": {
    eventType: "click",
    buildProperties: () => shareThisPageChannelClickProperties("email"),
  },

  "share.this.page.app.clicked": {
    eventType: "click",
    buildProperties: () => shareThisPageChannelClickProperties("app"),
  },

  "share.this.page.copy.link.clicked": {
    eventType: "click",
    buildProperties: () => shareThisPageChannelClickProperties("copy-link"),
  },

  "give.referrals.viewed": {
    eventType: "view",
    buildProperties: giveReferralsViewProperties,
  },

  "give.referrals.clicked": {
    eventType: "click",
    buildProperties: () => giveReferralsClickProperties("clicked"),
  },

  "give.referrals.step.one.completed": {
    eventType: "click",
    buildProperties: () => giveReferralsClickProperties("step-one-completed"),
  },

  "give.referrals.step.two.completed": {
    eventType: "click",
    buildProperties: () => giveReferralsClickProperties("step-two-completed"),
  },

  "give.referrals.completed": {
    eventType: "click",
    buildProperties: () => giveReferralsClickProperties("completed"),
  },

  "talk.to.us.launcher.hovered": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "launcher-hovered",
      },
    }),
  },

  "talk.to.us.launcher.opened": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "launcher-opened",
      },
    }),
  },

  "talk.to.us.drawer.closed": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "drawer-closed",
      },
    }),
  },

  "talk.to.us.message.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "message-clicked",
      },
    }),
  },

  "talk.to.us.call.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "call-clicked",
      },
    }),
  },

  "talk.to.us.whatsapp.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "whatsapp-clicked",
      },
    }),
  },

  "talk.to.us.work.with.me.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "work-with-me-clicked",
      },
    }),
  },

  "talk.to.us.quick.wins.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "quick-wins-clicked",
      },
    }),
  },

  "talk.to.us.feedback.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "feedback-clicked",
      },
    }),
  },

  "talk.to.us.referrals.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "referrals-clicked",
      },
    }),
  },

  "talk.to.us.channel.selected": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "channel-selected",
      },
    }),
  },

  "talk.to.us.step.one.completed": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "step-one-completed",
      },
    }),
  },

  "talk.to.us.step.two.completed": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "step-two-completed",
      },
    }),
  },

  "talk.to.us.step.three.viewed": {
    eventType: "view",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "step-three-viewed",
      },
    }),
  },

  "talk.to.us.validation.error": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "validation-error",
      },
    }),
  },

  "talk.to.us.message.submitted": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "message-submitted",
      },
    }),
  },

  "talk.to.us.call.submitted": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "call-submitted",
      },
    }),
  },

  "talk.to.us.whatsapp.submitted": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "whatsapp-submitted",
      },
    }),
  },

  "talk.to.us.submission.failed": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "submission-failed",
      },
    }),
  },

  "talk.to.us.submission.completed": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "submission-completed",
      },
    }),
  },

  "talk.to.us.external.action.opened": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: {
        action: "external-action-opened",
      },
    }),
  },

  "about.cta.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "about",
      data: {
        action: "cta-clicked",
        destination: "/deliver-my-project",
      },
    }),
  },

  "about.terms.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "about",
      data: {
        action: "terms-clicked",
        destination: "/terms-and-conditions",
      },
    }),
  },

  "about.privacy.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "about",
      data: {
        action: "privacy-clicked",
        destination: "/privacy-policy",
      },
    }),
  },

  "about.cookie.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "about",
      data: {
        action: "cookie-clicked",
        destination: "/cookie-policy",
      },
    }),
  },

  "give.feedback.viewed": {
    eventType: "view",
    buildProperties: (path?: string) => ({
      feature: "give-feedback",
      data: {
        action: "viewed",
        path,
      },
    }),
  },

  "give.feedback.clicked": {
    eventType: "click",
    buildProperties: () => ({
      feature: "give-feedback",
      data: {
        action: "clicked",
      },
    }),
  },

  "give.feedback.step.one.completed": {
    eventType: "click",
    buildProperties: () => ({
      feature: "give-feedback",
      data: {
        action: "step-one-completed",
      },
    }),
  },

  "give.feedback.step.two.completed": {
    eventType: "click",
    buildProperties: () => ({
      feature: "give-feedback",
      data: {
        action: "step-two-completed",
      },
    }),
  },

  "give.feedback.completed": {
    eventType: "click",
    buildProperties: () => ({
      feature: "give-feedback",
      data: {
        action: "completed",
      },
    }),
  },

  "deliver.my.project.abandoned": {
    eventType: "click",
    buildProperties: () => ({
      feature: "deliver-my-project",
      data: { action: "abandoned" },
    }),
  },

  "mentor.me.abandoned": {
    eventType: "click",
    buildProperties: () => ({
      feature: "mentor-me",
      data: { action: "abandoned" },
    }),
  },

  "coffee.with.me.abandoned": {
    eventType: "click",
    buildProperties: () => ({
      feature: "coffee-with-me",
      data: { action: "abandoned" },
    }),
  },

  "ownership.audit.abandoned": {
    eventType: "click",
    buildProperties: () => ({
      feature: "ownership-audit",
      data: { action: "abandoned" },
    }),
  },

  "ownership.toolkit.abandoned": {
    eventType: "click",
    buildProperties: () => ({
      feature: "ownership-toolkit",
      data: { action: "abandoned" },
    }),
  },

  "ownership.learning.circle.completed": {
    eventType: "click",
    buildProperties: () => ({
      feature: "ownership-learning-circle",
      data: { action: "completed" },
    }),
  },

  "ownership.learning.circle.abandoned": {
    eventType: "click",
    buildProperties: () => ({
      feature: "ownership-learning-circle",
      data: { action: "abandoned" },
    }),
  },

  "give.feedback.abandoned": {
    eventType: "click",
    buildProperties: () => ({
      feature: "give-feedback",
      data: { action: "abandoned" },
    }),
  },

  "talk.to.us.abandoned": {
    eventType: "click",
    buildProperties: () => ({
      feature: "talk-to-us",
      data: { action: "abandoned" },
    }),
  },

  "cookie.consent.viewed": {
    eventType: "view",
    buildProperties: cookieConsentProperties("viewed"),
  },

  "cookie.consent.clicked": {
    eventType: "click",
    buildProperties: cookieConsentProperties("clicked"),
  },

  "cookie.consent.completed": {
    eventType: "click",
    buildProperties: cookieConsentProperties("completed"),
  },

  "cookie.consent.abandoned": {
    eventType: "click",
    buildProperties: cookieConsentProperties("abandoned"),
  },

  "cookie.consent.accepted": {
    eventType: "click",
    buildProperties: cookieConsentProperties("accepted"),
  },

  "cookie.consent.rejected": {
    eventType: "click",
    buildProperties: cookieConsentProperties("rejected"),
  },

  "cookie.preferences.saved": {
    eventType: "click",
    buildProperties: cookieConsentProperties("preferences-saved"),
  },

  "notification.alerts.viewed": {
    eventType: "view",
    buildProperties: notificationProperties("viewed"),
  },

  "notification.alerts.clicked": {
    eventType: "click",
    buildProperties: notificationProperties("clicked"),
  },

  "notification.push.completed": {
    eventType: "click",
    buildProperties: notificationProperties("push-completed"),
  },

  "notification.guides.completed": {
    eventType: "click",
    buildProperties: notificationProperties("guides-completed"),
  },

  "notification.toolkit.completed": {
    eventType: "click",
    buildProperties: notificationProperties("toolkit-completed"),
  },

  "notification.learning.circle.completed": {
    eventType: "click",
    buildProperties: notificationProperties("learning-circle-completed"),
  },

  "notification.offers.completed": {
    eventType: "click",
    buildProperties: notificationProperties("offers-completed"),
  },

  "notification.abandoned": {
    eventType: "click",
    buildProperties: notificationProperties("abandoned"),
  },
};

router.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
);

router.post("/", async (request, response, next) => {
  if (typeof request.body !== "object" || request.body === null) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "The analytics event is invalid.",
      },
    });
    return;
  }

  const { name, path } = request.body;

  const eventDefinition =
    typeof name === "string" && Object.hasOwn(eventDefinitions, name)
      ? eventDefinitions[name]
      : undefined;

  const expectedEventType = eventDefinition?.eventType;
  const eventType = expectedEventType;

  const validViewPath =
    expectedEventType !== "view" ||
    (typeof path === "string" &&
      path.startsWith("/") &&
      !path.startsWith("//") &&
      path.length <= 2048);

  const validationDiagnostic = {
    name: typeof name === "string" ? name.slice(0, 128) : null,
    bodyType: typeof request.body,
    eventType:
      typeof request.body.eventType === "string"
        ? request.body.eventType.slice(0, 32)
        : null,
    expectedEventType: expectedEventType ?? null,
    path: typeof path === "string" ? path.slice(0, 2048) : null,
    validViewPath,
    eventTypeIsUndefined: request.body.eventType === undefined,
  };

  if (
    !expectedEventType ||
    (request.body.eventType !== undefined &&
      request.body.eventType !== expectedEventType) ||
    !validViewPath
  ) {
    console.warn(validationDiagnostic);

    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "The analytics event is invalid.",
      },
      diagnostic: validationDiagnostic,
    });

    return;
  }

  try {
    const [{ db }, { analyticsEvents }] = await Promise.all([
      import("../../../../database/dist/drizzle/client.js"),
      import("../../../../database/dist/schema/analytics-events.js"),
    ]);

    await db.insert(analyticsEvents).values({
      name,
      eventType,
      properties: eventDefinition.buildProperties(path),
    });

    response.status(202).json({
      data: {
        accepted: true,
      },
    });
  } catch (error) {
    logger.error("Analytics event insert failed.", {
      service: "api",
      operation: "analytics_event_insert",
      eventName: name,
      databaseError: databaseErrorDetails(error),
    });
    next(error);
  }
});

export default router;
