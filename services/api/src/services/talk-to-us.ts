import { randomUUID } from "node:crypto";

import { createNotification } from "./notifications.js";
import type { CreateTalkToUsRequest } from "../validators/talk-to-us.js";

function generateReferenceId(): string {
  const timestamp = Date.now().toString(36).toUpperCase();

  const suffix = randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase();

  return `TTU-${timestamp}-${suffix}`;
}

function getLeadSource(serviceContext: string): string {
  const sourceMap: Record<string, string> = {
    "Deliver My Project": "deliver-my-project",
    "Mentor Me": "mentor-me",
    "Coffee With Me": "coffee-with-me",
    "Project Inquiry": "project-inquiry",
    "General Cup&Commit Question": "general-cup-commit-question",
  };

  return sourceMap[serviceContext] ?? "talk-to-us";
}

function getLeadDescription(input: CreateTalkToUsRequest): string | null {
  if (input.message?.trim()) {
    return input.message.trim();
  }

  if (input.callNotes?.trim()) {
    return input.callNotes.trim();
  }

  if (input.whatsappMessage?.trim()) {
    return input.whatsappMessage.trim();
  }

  return null;
}

async function getDatabase() {
  const [{ db }, { talkToUsRequests }, { leads }] = await Promise.all([
    import("../../../../database/dist/drizzle/client.js"),
    import("../../../../database/dist/schema/talk-to-us.js"),
    import("../../../../database/dist/schema/leads.js"),
  ]);

  return {
    db,
    talkToUsRequests,
    leads,
  };
}

export async function createTalkToUsRequest(input: CreateTalkToUsRequest) {
  const { db, talkToUsRequests, leads } = await getDatabase();

  const referenceId = generateReferenceId();

  const created = await db.transaction(async (tx) => {
    const [talkToUsRequest] = await tx
      .insert(talkToUsRequests)
      .values({
        referenceId,
        channel: input.channel,
        status: "pending",

        name: input.name,
        email: input.email,

        audience: input.audience,
        serviceContext: input.serviceContext,

        subject: input.subject,
        message: input.message,

        callReason: input.callReason,
        callNotes: input.callNotes,

        whatsappMessage: input.whatsappMessage,
      })
      .returning({
        id: talkToUsRequests.id,
        referenceId: talkToUsRequests.referenceId,
        channel: talkToUsRequests.channel,
        name: talkToUsRequests.name,
        email: talkToUsRequests.email,
        createdAt: talkToUsRequests.createdAt,
      });

    if (!talkToUsRequest) {
      throw new Error("Failed to persist the Talk To Us request.");
    }

    await tx.insert(leads).values({
      name: talkToUsRequest.name,
      email: talkToUsRequest.email,
      source: getLeadSource(input.serviceContext),
      origin: "Talk To Us",
      status: "new",
      topic: input.subject?.trim() || input.serviceContext,
      projectDescription: getLeadDescription(input),
      expectedOutcome: input.audience ? `Audience: ${input.audience}` : null,
    });

    return talkToUsRequest;
  });

  await createNotification({
    title: "New Talk To Us message",
    message: `${created.name} contacted you via ${created.channel}`,
    type: "info",
    href: "/leads",
  });

  return created;
}

export async function listTalkToUsRequests() {
  const { db, talkToUsRequests } = await getDatabase();

  return db
    .select({
      id: talkToUsRequests.id,
      referenceId: talkToUsRequests.referenceId,
      channel: talkToUsRequests.channel,
      status: talkToUsRequests.status,

      name: talkToUsRequests.name,
      email: talkToUsRequests.email,

      audience: talkToUsRequests.audience,
      serviceContext: talkToUsRequests.serviceContext,

      subject: talkToUsRequests.subject,
      message: talkToUsRequests.message,

      callReason: talkToUsRequests.callReason,
      callNotes: talkToUsRequests.callNotes,

      whatsappMessage: talkToUsRequests.whatsappMessage,

      createdAt: talkToUsRequests.createdAt,
      updatedAt: talkToUsRequests.updatedAt,
    })
    .from(talkToUsRequests)
    .orderBy(talkToUsRequests.createdAt);
}
