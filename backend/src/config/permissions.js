const ROLES = Object.freeze({
  ADMIN: "admin",
  OPERATOR: "operator",
  VIEWER: "viewer",
});

const PERMISSIONS = Object.freeze({
  devices: Object.freeze({
    read: [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER],
    write: [ROLES.ADMIN, ROLES.OPERATOR],
    delete: [ROLES.ADMIN],
  }),
  metrics: Object.freeze({
    read: [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER],
    ingest: [ROLES.ADMIN, ROLES.OPERATOR],
  }),
  alerts: Object.freeze({
    read: [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER],
    manage: [ROLES.ADMIN, ROLES.OPERATOR],
  }),
  incidents: Object.freeze({
    read: [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER],
    manage: [ROLES.ADMIN, ROLES.OPERATOR],
    delete: [ROLES.ADMIN],
  }),
  users: Object.freeze({
    read: [ROLES.ADMIN],
    manage: [ROLES.ADMIN],
  }),
  auditLogs: Object.freeze({
    read: [ROLES.ADMIN],
    create: [ROLES.ADMIN],
  }),
});

module.exports = { ROLES, PERMISSIONS };