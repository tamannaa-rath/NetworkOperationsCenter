import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

import { isLoggedIn } from "../services/auth.service";

// Sends logged-out users to /login instead of showing a page
// whose API calls would all fail. This is for user experience only:
// the backend still checks the token on every request.
function RequireAuth({ children }: { children: ReactNode }) {
  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default RequireAuth;