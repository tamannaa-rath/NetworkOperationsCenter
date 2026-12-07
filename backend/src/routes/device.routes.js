const express = require("express");
const router = express.Router();
const deviceController = require("../controllers/device.controller");
const validate = require("../middleware/validate.middleware");
const roles = require("../middleware/role.middleware");
const { PERMISSIONS } = require("../config/permissions");
const deviceSchema = require("../schemas/device.schema").deviceSchema;
const updateDeviceSchema = require("../schemas/device.schema").updateDeviceSchema;

router.get("/", roles.requireRole(...PERMISSIONS.devices.read), deviceController.getDevices);
router.get("/:id", roles.requireRole(...PERMISSIONS.devices.read), deviceController.getDevice);

router.post("/", roles.requireRole(...PERMISSIONS.devices.write), validate(deviceSchema), deviceController.postDevices);

router.put("/:id", roles.requireRole(...PERMISSIONS.devices.write), validate(updateDeviceSchema), deviceController.updateDevice);

router.delete("/:id", roles.requireRole(...PERMISSIONS.devices.delete), deviceController.deleteDevice);

module.exports = router;