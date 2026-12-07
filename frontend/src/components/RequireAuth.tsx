import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

import { isLoggedIn } from "../services/auth.service";
import { can, type Permission } from "../services/permissions";

// Sends logged-out users to /login instead of showing a page
// whose API calls would all fail. If a permission is given, users
// without it are sent to the dashboard. This is for user experience only.
// The backend still checks the token and role on every request.
function RequireAuth({
  children,
  permission,
}: {
  children: ReactNode;
  permission?: Permission;
}) {
  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />;
  }

  if (permission && !can(permission)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default RequireAuth;