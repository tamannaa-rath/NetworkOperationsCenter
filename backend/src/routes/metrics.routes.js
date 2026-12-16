const express = require("express");
const router = express.Router();
const metricsController = require("../controllers/metrics.controller");
const validate = require("../middleware/validate.middleware");
const roles = require("../middleware/role.middleware");
const { PERMISSIONS } = require("../config/permissions");
const {
    createMetricSchema,
    createMetricsBatchSchema
} = require("../schemas/metrics.schema");


router.get(
    "/",
    roles.requireRole(...PERMISSIONS.metrics.read),
    metricsController.getMetrics
);
router.get(
    "/device/:device_id",
    roles.requireRole(...PERMISSIONS.metrics.read),
    metricsController.getDeviceMetrics
);router.get(
    "/:id",
    roles.requireRole(...PERMISSIONS.metrics.read),
    metricsController.getMetric
);


router.post(
    "/",
    roles.requireRole(...PERMISSIONS.metrics.ingest),
    validate(createMetricSchema),
    metricsController.createMetric
);

router.post(
    "/batch",
    roles.requireRole(...PERMISSIONS.metrics.ingest),
    validate(createMetricsBatchSchema),
    metricsController.createMetricsBatch
);


module.exports = router;