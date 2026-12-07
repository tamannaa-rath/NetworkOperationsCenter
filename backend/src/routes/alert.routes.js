const express = require("express");
const router = express.Router();
const alertController = require("../controllers/alert.controller");
const validate = require("../middleware/validate.middleware");
const roles = require("../middleware/role.middleware");
const { PERMISSIONS } = require("../config/permissions");
const { createAlertSchema, updateAlertSchema, acknowledgeAlertSchema } = require("../schemas/alert.schema");

router.get("/", roles.requireRole(...PERMISSIONS.alerts.read), alertController.getAlerts);
router.get("/:id", roles.requireRole(...PERMISSIONS.alerts.read), alertController.getAlert);

router.put("/:id", roles.requireRole(...PERMISSIONS.alerts.manage), validate(updateAlertSchema), alertController.updateAlert);

router.post("/", roles.requireRole(...PERMISSIONS.alerts.manage), validate(createAlertSchema), alertController.createAlert);
router.post("/:id/acknowledge", roles.requireRole(...PERMISSIONS.alerts.manage), validate(acknowledgeAlertSchema), alertController.acknowledgeAlert);

router.delete("/:id", roles.requireRole(...PERMISSIONS.alerts.manage), alertController.deleteAlert);

module.exports = router;