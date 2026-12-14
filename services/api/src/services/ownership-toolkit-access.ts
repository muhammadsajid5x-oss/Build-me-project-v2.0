import { desc } from "drizzle-orm";

import { db } from "@build-me/database/drizzle/client";
import { ownershipToolkitAccesses } from "@build-me/database/schema/ownership-toolkit-accesses";

async function getLeadsTable() {
  const { leads } = await import("../../../../database/dist/schema/leads.js");

  return leads;
}

export type CreateOwnershipToolkitAccessInput = {
  fullName: string;
  visitorEmail: string;
};

export type OwnershipToolkitAccessResult = {
  id: string;
  fullName: string;
  visitorEmail: string;
  createdAt: string;
};

export async function createOwnershipToolkitAccess(
  input: CreateOwnershipToolkitAccessInput,
): Promise<OwnershipToolkitAccessResult> {
  const leads = await getLeadsTable();

  const result = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(ownershipToolkitAccesses)
      .values({
        fullName: input.fullName,
        visitorEmail: input.visitorEmail,
      })
      .returning({
        id: ownershipToolkitAccesses.id,
        fullName: ownershipToolkitAccesses.fullName,
        visitorEmail: ownershipToolkitAccesses.visitorEmail,
        createdAt: ownershipToolkitAccesses.createdAt,
      });

    if (!created) {
      throw new Error("Failed to persist the Ownership Toolkit access.");
    }

    await tx.insert(leads).values({
      name: created.fullName,
      email: created.visitorEmail,
      source: "ownership-toolkit",
      origin: "Ownership Toolkit",
      status: "new",
      topic: "Ownership Toolkit Access",
    });

    return created;
  });

  return {
    id: result.id,
    fullName: result.fullName,
    visitorEmail: result.visitorEmail,
    createdAt: result.createdAt.toISOString(),
  };
}

export async function listOwnershipToolkitAccesses(): Promise<
  OwnershipToolkitAccessResult[]
> {
  const accesses = await db
    .select({
      id: ownershipToolkitAccesses.id,
      fullName: ownershipToolkitAccesses.fullName,
      visitorEmail: ownershipToolkitAccesses.visitorEmail,
      createdAt: ownershipToolkitAccesses.createdAt,
    })
    .from(ownershipToolkitAccesses)
    .orderBy(desc(ownershipToolkitAccesses.createdAt));

  return accesses.map((access) => ({
    id: access.id,
    fullName: access.fullName,
    visitorEmail: access.visitorEmail,
    createdAt: access.createdAt.toISOString(),
  }));
}
