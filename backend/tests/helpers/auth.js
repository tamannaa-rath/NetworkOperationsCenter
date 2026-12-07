const jwt = require("jsonwebtoken");

// Must match the secret src/middleware/auth.middleware.js verifies with.
const SECRET = process.env.JWT_SECRET || "development-secret";

// Returns an "Authorization" header value for a fake logged-in user.
// Defaults to an admin with id 7, so every route allows the request.
function authHeader(role = "admin", id = 7) {
    const token = jwt.sign(
        { id, email: `${role}@test.local`, role },
        SECRET,
        { expiresIn: "5m" }
    );
    return `Bearer ${token}`;
}

module.exports = { authHeader };
