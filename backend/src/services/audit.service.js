const pool = require("../config/db");


// GET ALL AUDIT LOGS
async function getAllAuditLogs() {
    const result = await pool.query(
        `
        SELECT *
        FROM audit_logs
        ORDER BY created_at DESC
        `
    );

    return result.rows;
}


// GET AUDIT LOG BY ID
async function getAuditLogById(id) {
    const result = await pool.query(
        `
        SELECT *
        FROM audit_logs
        WHERE id = $1
        `,
        [id]
    );

    return result.rows[0];
}


// CREATE AUDIT LOG
async function createAuditLog(logData) {
    const result = await pool.query(
        `
        INSERT INTO audit_logs (
            user_id,
            action,
            resource_type,
            resource_id,
            description,
            ip_address
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
        `,
        [
            logData.user_id,
            logData.action,
            logData.resource_type,
            logData.resource_id,
            logData.description,
            logData.ip_address || null
        ]
    );

    return result.rows[0];
}

// RECORD AN ACTION DONE BY THE LOGGED-IN USER
// The user and IP come from the request, so clients cannot fake them.
// A failed log write is reported but never fails the user's request.
async function logAction(req, action, resourceType, resourceId, description) {
    try {
        await createAuditLog({
            user_id: req.user.id,
            action,
            resource_type: resourceType,
            resource_id: resourceId,
            description,
            ip_address: req.ip
        });
    } catch (error) {
        console.error("Failed to write audit log:", error.message);
    }
}


module.exports = {
    getAllAuditLogs,
    getAuditLogById,
    createAuditLog,
    logAction
};