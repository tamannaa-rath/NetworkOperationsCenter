import { getCurrentUser, type Role } from "./auth.service";

// Mirrors backend/src/config/permissions.js.
// The backend is what actually enforces these rules; the frontend only
// uses them to hide buttons and pages the user is not allowed to use.
const PERMISSIONS = {
  "devices.write": ["admin", "operator"],
  "devices.delete": ["admin"],
  "alerts.manage": ["admin", "operator"],
  "incidents.manage": ["admin", "operator"],
  "auditLogs.read": ["admin"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(permission: Permission): boolean {
  const user = getCurrentUser();

  if (!user) {
    return false;
  }

  const allowedRoles: readonly Role[] = PERMISSIONS[permission];

  return allowedRoles.includes(user.role);
}