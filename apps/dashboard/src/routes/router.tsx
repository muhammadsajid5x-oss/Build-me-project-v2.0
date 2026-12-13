import { createBrowserRouter } from "react-router-dom";

import ProtectedRoute from "../auth/ProtectedRoute";
import AppLayout from "../layouts/AppLayout";
import AnalyticsPage from "../pages/AnalyticsPage";
import BookingsPage from "../pages/BookingsPage";
import DashboardPage from "../pages/DashboardPage";
import FeedbackPage from "../pages/FeedbackPage";
import InvoicesPage from "../pages/InvoicesPage";
import LeadsPage from "../pages/LeadsPage";
import LoginPage from "../pages/LoginPage";
import NotFoundPage from "../pages/NotFoundPage";
import QuickWinsPage from "../pages/QuickWinsPage";
import RequestsPage from "../pages/RequestsPage";
import SettingsPage from "../pages/SettingsPage";
import TalkToUsPage from "../pages/TalkToUsPage";
import UsersPage from "../pages/UsersPage";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/",
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        errorElement: <NotFoundPage />,
        children: [
          {
            index: true,
            element: <DashboardPage />,
          },
          {
            path: "users",
            element: <UsersPage />,
          },
          {
            path: "analytics",
            element: <AnalyticsPage />,
          },
          {
            path: "quick-wins",
            element: <QuickWinsPage />,
          },
          {
            path: "requests",
            element: <RequestsPage />,
          },
          {
            path: "feedback",
            element: <FeedbackPage />,
          },
          {
            path: "talk-to-us",
            element: <TalkToUsPage />,
          },
          {
            path: "leads",
            element: <LeadsPage />,
          },
          {
            path: "bookings",
            element: <BookingsPage />,
          },
          {
            path: "invoices",
            element: <InvoicesPage />,
          },
          {
            path: "settings",
            element: <SettingsPage />,
          },
          {
            path: "*",
            element: <NotFoundPage />,
          },
        ],
      },
    ],
  },
]);
