const pool = require("../config/db");


// GET ALL METRICS
async function getAllMetrics() {
    const result = await pool.query(
        `
        SELECT
            metrics.*,
            devices.hostname
        FROM metrics
        JOIN devices
            ON metrics.device_id = devices.id
        ORDER BY metrics.recorded_at DESC
        `
    );

    return result.rows;
}


// GET METRIC BY ID
async function getMetricById(id) {
    const result = await pool.query(
        `
        SELECT *
        FROM metrics
        WHERE id = $1
        `,
        [id]
    );

    return result.rows[0];
}


// GET METRICS FOR A DEVICE
async function getMetricsByDeviceId(device_id) {
    const result = await pool.query(
        `
        SELECT *
        FROM metrics
        WHERE device_id = $1
        ORDER BY recorded_at DESC
        `,
        [device_id]
    );

    return result.rows;
}


// CREATE METRIC
async function createMetric(metric) {
    const result = await pool.query(
        `
        INSERT INTO metrics (
            device_id,
            cpu_usage,
            memory_usage,
            disk_usage,
            network_throughput,
            latency,
            packet_loss
        )
        VALUES (
            $1,
            $2,
            $3,
            $4,
            $5,
            $6,
            $7
        )
        RETURNING *
        `,
        [
            metric.device_id,
            metric.cpu_usage,
            metric.memory_usage,
            metric.disk_usage,
            metric.network_throughput,
            metric.latency,
            metric.packet_loss
        ]
    );

    return result.rows[0];
}


// CREATE MANY METRICS IN ONE QUERY
// UNNEST turns one array per column into rows, so N metrics cost one
// round trip to Postgres instead of N.
async function createMetricsBatch(metrics) {
    const result = await pool.query(
        `
        INSERT INTO metrics (
            device_id,
            cpu_usage,
            memory_usage,
            disk_usage,
            network_throughput,
            latency,
            packet_loss
        )
        SELECT *
        FROM UNNEST(
            $1::int[],
            $2::numeric[],
            $3::numeric[],
            $4::numeric[],
            $5::numeric[],
            $6::numeric[],
            $7::numeric[]
        )
        `,
        [
            metrics.map((m) => m.device_id),
            metrics.map((m) => m.cpu_usage),
            metrics.map((m) => m.memory_usage),
            metrics.map((m) => m.disk_usage),
            metrics.map((m) => m.network_throughput),
            metrics.map((m) => m.latency),
            metrics.map((m) => m.packet_loss)
        ]
    );

    return result.rowCount;
}


module.exports = {
    getAllMetrics,
    getMetricById,
    getMetricsByDeviceId,
    createMetric,
    createMetricsBatch
};