const express = require("express");
const router = express.Router();
const auditController = require("../controllers/audit.controller");
const validate = require("../middleware/validate.middleware");
const roles = require("../middleware/role.middleware");
const { PERMISSIONS } = require("../config/permissions");
const { createAuditLogSchema } = require("../schemas/audit.schema");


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
// POST /api/audit-logs
router.post(
    "/",
    roles.requireRole(...PERMISSIONS.auditLogs.create),
    validate(createAuditLogSchema),
    auditController.createAuditLog
);


module.exports = router;