const incidentService = require("../services/incidents.service");
const userService = require("../services/user.service");
const auditService = require("../services/audit.service");


// GET /api/incidents
async function getIncidents(req, res) {
    const incidents =
        await incidentService.getAllIncidents();

    res.json(incidents);
}


// GET /api/incidents/:id
async function getIncident(req, res) {
    const id = Number(req.params.id);

    const incident =
        await incidentService.getIncidentById(id);

    if (!incident) {
        return res.status(404).json({
            message: "Incident not found"
        });
    }

    res.json(incident);
}


// POST /api/incidents
async function createIncident(req, res) {
    const incident = req.body;

    const newIncident =
        await incidentService.createIncident(incident);

    await auditService.logAction(req, "CREATE", "INCIDENT", newIncident.id, `Created incident "${newIncident.title}"`);

    res.status(201).json(newIncident);
}


// PUT /api/incidents/:id
async function updateIncident(req, res) {
    const id = Number(req.params.id);

    const update = req.body;

    const updatedIncident =
        await incidentService.updateIncident(
            id,
            update
        );

    if (!updatedIncident) {
        return res.status(404).json({
            message: "Incident not found"
        });
    }

    await auditService.logAction(req, "UPDATE", "INCIDENT", id, `Updated incident "${updatedIncident.title}"`);

    res.json(updatedIncident);
}


// DELETE /api/incidents/:id
async function deleteIncident(req, res) {
    const id = Number(req.params.id);

    const deletedIncident =
        await incidentService.deleteIncident(id);

    if (!deletedIncident) {
        return res.status(404).json({
            message: "Incident not found"
        });
    }

    await auditService.logAction(req, "DELETE", "INCIDENT", id, `Deleted incident "${deletedIncident.title}"`);

    res.json({
        message: "Incident deleted successfully",
        incident: deletedIncident
    });
}


// POST /api/incidents/:id/assign
async function assignIncident(req, res) {
    const id = Number(req.params.id);

    const user_id = req.body.user_id;

    // Only admins and operators (not viewers or service accounts) can work on incidents.
    if (!(await userService.isAssignableUser(user_id))) {
        return res.status(400).json({
            message: "This user cannot be assigned incidents"
        });
    }

    const incident =
        await incidentService.assignIncident(
            id,
            user_id
        );

    if (!incident) {
        return res.status(404).json({
            message: "Incident not found"
        });
    }

    await auditService.logAction(req, "ASSIGN", "INCIDENT", id, `Assigned to user ${user_id}`);

    res.json(incident);
}


// POST /api/incidents/:id/resolve
async function resolveIncident(req, res) {
    const id = Number(req.params.id);

    const resolution = req.body.resolution;

    const incident =
        await incidentService.resolveIncident(
            id,
            resolution
        );

    if (!incident) {
        return res.status(404).json({
            message: "Incident not found"
        });
    }

    await auditService.logAction(req, "RESOLVE", "INCIDENT", id, `Resolved: ${resolution}`);

    res.json(incident);
}


// POST /api/incidents/:id/comments
async function addComment(req, res) {
    const id = Number(req.params.id);

    const user_id = req.user.id;
    const message = req.body.message;

    const comment =
        await incidentService.addIncidentComment(
            id,
            user_id,
            message
        );

    if (!comment) {
        return res.status(404).json({
            message: "Incident not found"
        });
    }

    await auditService.logAction(req, "COMMENT", "INCIDENT", id, "Added a comment");

    res.status(201).json(comment);
}


module.exports = {
    getIncidents,
    getIncident,
    createIncident,
    updateIncident,
    deleteIncident,
    assignIncident,
    resolveIncident,
    addComment
};