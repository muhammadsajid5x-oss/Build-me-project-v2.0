import { randomUUID } from "node:crypto";

import { createNotification } from "./notifications.js";
import type { CreateTalkToUsRequest } from "../validators/talk-to-us.js";

function generateReferenceId(): string {
  const timestamp = Date.now().toString(36).toUpperCase();

  const suffix = randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase();

  return `TTU-${timestamp}-${suffix}`;
}

async function getDatabase() {
  const [{ db }, { talkToUsRequests }] = await Promise.all([
    import("../../../../database/dist/drizzle/client.js"),
    import("../../../../database/dist/schema/talk-to-us.js"),
  ]);

  return {
    db,
    talkToUsRequests,
  };
}

export async function createTalkToUsRequest(input: CreateTalkToUsRequest) {
  const { db, talkToUsRequests } = await getDatabase();

  const referenceId = generateReferenceId();

  const [created] = await db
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
      createdAt: talkToUsRequests.createdAt,
    });

  if (created) {
    await createNotification({
      title: "New Talk To Us message",
      message: `${created.name} contacted you via ${created.channel}`,
      type: "info",
      href: "/leads",
    });
  }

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
