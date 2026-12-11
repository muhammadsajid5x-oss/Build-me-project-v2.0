import { asc, count, desc, gte, sql } from "drizzle-orm";

export type AnalyticsSummary = {
  totalEvents: number;
  eventTypeCounts: Record<string, number>;
  eventCounts: Record<string, number>;
  dailyTotals: { date: string; count: number }[];
  recentEvents: {
    name: string;
    eventType: string;
    createdAt: string;
  }[];
};

const ANALYTICS_WINDOW_DAYS = 30;
const DETAIL_EVENT_LIMIT = 1000;

async function getDatabase() {
  const [{ db }, { analyticsEvents }] = await Promise.all([
    import("../../../../database/dist/drizzle/client.js"),
    import("../../../../database/dist/schema/analytics-events.js"),
  ]);

  return { db, analyticsEvents };
}

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

/**
 * Returns the admin analytics dataset for the trailing 30 days.
 *
 * The dashboard uses:
 * - aggregate totals for KPI cards
 * - daily totals for date-based behaviour
 * - up to 1000 detailed events for search/filter/sort/feature analysis
 *
 * The endpoint remains admin-protected by the route layer.
 */
export async function getAnalyticsSummary(): Promise<AnalyticsSummary> {
  const { db, analyticsEvents } = await getDatabase();

  const now = new Date();

  const windowStart = new Date(
    now.getTime() - ANALYTICS_WINDOW_DAYS * 24 * 60 * 60 * 1000,
  );

  const dateExpression = sql<string>`
    to_char(
      date_trunc('day', ${analyticsEvents.timestamp}),
      'YYYY-MM-DD'
    )
  `;

  const [totalRow] = await db
    .select({
      count: count(),
    })
    .from(analyticsEvents)
    .where(gte(analyticsEvents.timestamp, windowStart));

  const totalEvents = Number(totalRow?.count ?? 0);

  const eventTypeRows = await db
    .select({
      eventType: analyticsEvents.eventType,
      count: count(),
    })
    .from(analyticsEvents)
    .where(gte(analyticsEvents.timestamp, windowStart))
    .groupBy(analyticsEvents.eventType)
    .orderBy(desc(count()));

  const eventTypeCounts: Record<string, number> = {};

  for (const row of eventTypeRows) {
    eventTypeCounts[row.eventType] = Number(row.count);
  }

  const eventRows = await db
    .select({
      name: analyticsEvents.name,
      count: count(),
    })
    .from(analyticsEvents)
    .where(gte(analyticsEvents.timestamp, windowStart))
    .groupBy(analyticsEvents.name)
    .orderBy(desc(count()));

  const eventCounts: Record<string, number> = {};

  for (const row of eventRows) {
    eventCounts[row.name] = Number(row.count);
  }

  const dailyRows = await db
    .select({
      date: dateExpression,
      count: count(),
    })
    .from(analyticsEvents)
    .where(gte(analyticsEvents.timestamp, windowStart))
    .groupBy(dateExpression)
    .orderBy(asc(dateExpression));

  const dailyTotals = dailyRows.map((row) => ({
    date: String(row.date),
    count: Number(row.count),
  }));

  /*
   * The previous implementation returned only 10 events.
   *
   * Analytics detail now needs enough records for:
   * - feature selection
   * - date sorting
   * - event-type filtering
   * - outcome filtering
   * - search
   *
   * Keep a hard server-side limit so the dashboard cannot accidentally
   * request an unbounded analytics dataset.
   */
  const recentRows = await db
    .select({
      name: analyticsEvents.name,
      eventType: analyticsEvents.eventType,
      createdAt: analyticsEvents.timestamp,
    })
    .from(analyticsEvents)
    .where(gte(analyticsEvents.timestamp, windowStart))
    .orderBy(desc(analyticsEvents.timestamp))
    .limit(DETAIL_EVENT_LIMIT);

  const recentEvents = recentRows.map((row) => ({
    name: row.name,
    eventType: row.eventType,
    createdAt: toIsoString(row.createdAt),
  }));

  return {
    totalEvents,
    eventTypeCounts,
    eventCounts,
    dailyTotals,
    recentEvents,
  };
}
