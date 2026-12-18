import { createNotification } from "./notifications.js";
import type { CreateReferralInput } from "../validators/referral.js";

async function getDatabase() {
  const [{ db }, { leads }] = await Promise.all([
    import("../../../../database/dist/drizzle/client.js"),
    import("../../../../database/dist/schema/leads.js"),
  ]);

  return {
    db,
    leads,
  };
}

export async function createReferral(input: CreateReferralInput) {
  const { db, leads } = await getDatabase();

  const [created] = await db
    .insert(leads)
    .values({
      name: input.contactName,
      email: input.contactEmail,
      source: "referral",
      origin: "Referral",
      status: "new",
      topic: `${input.relationship} referral`,
      projectDescription: input.reason,
      expectedOutcome: `Referred by ${input.referrerName} (${input.referrerEmail})`,
    })
    .returning({
      id: leads.id,
      name: leads.name,
      email: leads.email,
      source: leads.source,
      origin: leads.origin,
      status: leads.status,
      createdAt: leads.createdAt,
    });

  if (!created) {
    throw new Error("Failed to persist the referral.");
  }

  await createNotification({
    title: "New referral",
    message: `${input.referrerName} referred ${created.name}`,
    type: "info",
    href: "/leads",
  });

  return created;
}
