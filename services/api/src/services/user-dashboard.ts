import { desc, eq } from "drizzle-orm";
import { getDashboardOverview } from "./dashboard-overview.js";

async function getDatabase() {
  const [{ db }, { profiles }, { projects }] = await Promise.all([
    import("../../../../database/dist/drizzle/client.js"),
    import("../../../../database/dist/schema/profiles.js"),
    import("../../../../database/dist/schema/projects.js"),
  ]);

  return { db, profiles, projects };
}

export async function getUserDashboard(userId: string) {
  const { db, profiles, projects } = await getDatabase();

  const [overview, profileRows, projectRows] = await Promise.all([
    getDashboardOverview(),
    db
      .select({
        displayName: profiles.displayName,
        bio: profiles.bio,
      })
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .limit(1),
    db
      .select({
        id: projects.id,
        name: projects.name,
        description: projects.description,
        status: projects.status,
        createdAt: projects.createdAt,
        updatedAt: projects.updatedAt,
      })
      .from(projects)
      .where(eq(projects.ownerId, userId))
      .orderBy(desc(projects.updatedAt)),
  ]);

  return {
    overview,
    profile: profileRows[0] ?? null,
    projects: projectRows.map((project) => ({
      ...project,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
    })),
  };
}
