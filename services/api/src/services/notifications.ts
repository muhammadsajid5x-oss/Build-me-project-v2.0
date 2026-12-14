import { desc } from "drizzle-orm";

export type NotificationType = "info" | "success" | "warning" | "error";

export type CreateNotificationInput = {
  title: string;
  message?: string;
  type?: NotificationType;
  href?: string;
};

async function getDatabase() {
  const [{ db }, { notifications }] = await Promise.all([
    import("../../../../database/dist/drizzle/client.js"),
    import("../../../../database/dist/schema/notifications.js"),
  ]);

  return {
    db,
    notifications,
  };
}

export async function createNotification(
  input: CreateNotificationInput,
): Promise<void> {
  try {
    const { db, notifications } = await getDatabase();

    await db.insert(notifications).values({
      title: input.title,
      message: input.message,
      type: input.type ?? "info",
      href: input.href,
    });
  } catch {
    // Notification creation must not break the visitor's successful submission.
  }
}

export async function listNotifications() {
  const { db, notifications } = await getDatabase();

  return db
    .select({
      id: notifications.id,
      title: notifications.title,
      message: notifications.message,
      type: notifications.type,
      href: notifications.href,
      createdAt: notifications.createdAt,
    })
    .from(notifications)
    .orderBy(desc(notifications.createdAt))
    .limit(50);
}
