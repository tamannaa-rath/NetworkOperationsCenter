const express = require("express");
const router = express.Router();
const auditController = require("../controllers/audit.controller");
const roles = require("../middleware/role.middleware");
const { PERMISSIONS } = require("../config/permissions");


// GET /api/audit-logs
router.get(
    "/",
    roles.requireRole(...PERMISSIONS.auditLogs.read),
    auditController.getAuditLogs
);
// GET /api/audit-logs/:id
router.get(
    "/:id",
    roles.requireRole(...PERMISSIONS.auditLogs.read),
    auditController.getAuditLog
);
// No POST route: audit logs are written by the server itself
// (see auditService.logAction), never by clients.


module.exports = router;