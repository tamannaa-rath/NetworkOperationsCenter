const bcrypt = require("bcryptjs");
const pool = require("../config/db");

// Columns that are safe to send to clients. Never include password_hash.
const PUBLIC_COLUMNS = "id, name, email, role, created_at, updated_at";

const SALT_ROUNDS = 12;

async function getAllUsers() {
    const users = await pool.query(
        `SELECT ${PUBLIC_COLUMNS} FROM users ORDER BY id`
    );
    return users.rows;
}

async function getUserById(id) {
    const user = await pool.query(
        `SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`,
        [id]
    );
    return user.rows[0];
}

// People who can work on incidents: admins and operators, excluding service accounts.
async function getAssignableUsers() {
    const users = await pool.query(
        `SELECT id, name, role
         FROM users
         WHERE role IN ('admin', 'operator')
           AND is_service_account = false
         ORDER BY name`
    );
    return users.rows;
}

// True if the user exists and may be assigned incidents (same rules as getAssignableUsers).
async function isAssignableUser(id) {
    const result = await pool.query(
        `SELECT 1
         FROM users
         WHERE id = $1
           AND role IN ('admin', 'operator')
           AND is_service_account = false`,
        [id]
    );
    return result.rowCount > 0;
}

async function createNewUser(user) {
    const passwordHash = await bcrypt.hash(user.password, SALT_ROUNDS);

    const result = await pool.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         RETURNING ${PUBLIC_COLUMNS}`,
        [user.name, user.email, passwordHash, user.role ?? "viewer"]
    );
    return result.rows[0];
}

// Only the fields that are sent are changed; a new password is hashed.
async function updateUser(id, update) {
    const passwordHash = update.password
        ? await bcrypt.hash(update.password, SALT_ROUNDS)
        : null;

    const result = await pool.query(
        `UPDATE users
         SET name          = COALESCE($1, name),
             email         = COALESCE($2, email),
             role          = COALESCE($3, role),
             password_hash = COALESCE($4, password_hash),
             updated_at    = NOW()
         WHERE id = $5
         RETURNING ${PUBLIC_COLUMNS}`,
        [update.name ?? null, update.email ?? null, update.role ?? null, passwordHash, id]
    );
    return result.rows[0] || null;
}

async function deleteUser(id){
    const result = await pool.query("DELETE FROM users WHERE id = $1", [id]);
    return result.rowCount > 0;
}

module.exports = {
    getAllUsers,
    getUserById,
    getAssignableUsers,
    isAssignableUser,
    createNewUser,
    updateUser,
    deleteUser,
};