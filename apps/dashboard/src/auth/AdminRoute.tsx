import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "./AuthContext";

export default function AdminRoute() {
  const { loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return <output>Checking authorisation...</output>;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (user.app_metadata?.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
