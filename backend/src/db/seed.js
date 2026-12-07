/**
 * Seeds a local database with an admin user and demo devices.
 *
 * Run after migrations:  npm run seed
 * Safe to run more than once: existing rows are left alone.
 */

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", "..", ".env") });

const bcrypt = require("bcryptjs");
const pool = require("../config/db");   // same DB_* settings as the app


const DEMO_DEVICES = [
    { hostname: "core-router-01",  ip_address: "10.10.0.1",  status: "active" },
    { hostname: "edge-switch-01",  ip_address: "10.10.1.1",  status: "active" },
    { hostname: "fw-perimeter-01", ip_address: "10.10.2.1",  status: "maintenance" },
    { hostname: "app-node-01",     ip_address: "10.10.3.10", status: "active" },
];


async function seed() {
    if (process.env.NODE_ENV === "production") {
        throw new Error("Refusing to seed a production database.");
    }

    const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@noc.local";
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!";
    const passwordHash = await bcrypt.hash(adminPassword, 12);

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const seedUsers = [
            { name: "NOC Admin",    email: adminEmail,           role: "admin" },
            { name: "NOC Operator", email: "operator@noc.local", role: "operator" },
            { name: "NOC Viewer",   email: "viewer@noc.local",   role: "viewer" },
            // Service account the device simulator logs in with.
            { name: "Metrics Simulator", email: "simulator@noc.local", role: "operator" },
        ];

        for (const u of seedUsers) {
            const r = await client.query(
                `INSERT INTO users (name, email, password_hash, role)
                 VALUES ($1, $2, $3, $4)
                 ON CONFLICT (email) DO NOTHING`,
                [u.name, u.email, passwordHash, u.role]
            );
            console.log(r.rowCount > 0 ? `Created ${u.role} ${u.email}` : `${u.email} already exists, left unchanged`);
        }

        // Mark the simulator as a service account so it is not offered as an incident assignee.
        await client.query(
            "UPDATE users SET is_service_account = true WHERE email = $1",
            ["simulator@noc.local"]
        );

        let devicesAdded = 0;
        for (const device of DEMO_DEVICES) {
            // devices has no unique column, so skip by IP address explicitly.
            const result = await client.query(
                `INSERT INTO devices (hostname, ip_address, status)
                 SELECT $1, $2::text, $3
                 WHERE NOT EXISTS (
                     SELECT 1 FROM devices WHERE ip_address = $2::text
                 )`,
                [device.hostname, device.ip_address, device.status]
            );

            devicesAdded += result.rowCount;
        }

        console.log(`Added ${devicesAdded} of ${DEMO_DEVICES.length} demo devices`);

        await client.query("COMMIT");
        console.log("Seed completed successfully.");

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
}


seed()
    .catch((error) => {
        console.error("Seed failed:", error.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());