export const dashboardFeatures = {
  overview: true,
  leads: true,
  bookings: true,
  feedback: true,
  analytics: true,

  users: false,
  quickWins: false,
  talkToUs: false,
  invoices: false,
  settings: false,

  search: false,
  notifications: false,
} as const;

export type DashboardFeature = keyof typeof dashboardFeatures;

export function isDashboardFeatureEnabled(feature: DashboardFeature): boolean {
  return dashboardFeatures[feature];
}
