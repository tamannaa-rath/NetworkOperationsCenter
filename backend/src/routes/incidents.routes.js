const express = require("express");
const router = express.Router();
const incidentController = require("../controllers/incidents.controller");
const validate = require("../middleware/validate.middleware");
const roles = require("../middleware/role.middleware");
const { PERMISSIONS } = require("../config/permissions");
const { createIncidentSchema, updateIncidentSchema, assignIncidentSchema, resolveIncidentSchema, addIncidentCommentSchema } = require("../schemas/incidents.schema");


// GET /api/incidents
router.get("/", roles.requireRole(...PERMISSIONS.incidents.read), incidentController.getIncidents);
// GET /api/incidents/:id
router.get("/:id", roles.requireRole(...PERMISSIONS.incidents.read), incidentController.getIncident);

// POST /api/incidents
router.post("/", roles.requireRole(...PERMISSIONS.incidents.manage), validate(createIncidentSchema), incidentController.createIncident);

// PUT /api/incidents/:id
router.put("/:id", roles.requireRole(...PERMISSIONS.incidents.manage), validate(updateIncidentSchema), incidentController.updateIncident);

// DELETE /api/incidents/:id
router.delete("/:id", roles.requireRole(...PERMISSIONS.incidents.delete), incidentController.deleteIncident);

// POST /api/incidents/:id/assign
router.post("/:id/assign", roles.requireRole(...PERMISSIONS.incidents.manage), validate(assignIncidentSchema), incidentController.assignIncident);
// POST /api/incidents/:id/resolve
router.post("/:id/resolve", roles.requireRole(...PERMISSIONS.incidents.manage), validate(resolveIncidentSchema), incidentController.resolveIncident);
// POST /api/incidents/:id/comments
router.post("/:id/comments", roles.requireRole(...PERMISSIONS.incidents.manage), validate(addIncidentCommentSchema), incidentController.addComment);


module.exports = router;