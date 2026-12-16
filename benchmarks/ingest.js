/**
 * Ingestion load test for the metrics API.
 *
 * Logs in like the simulator, then sends metrics as fast as the API accepts
 * them for a fixed time, and reports throughput and latency.
 *
 *   node ingest.js                      one metric per request (POST /api/metrics)
 *   node ingest.js --mode batch         many metrics per request (POST /api/metrics/batch)
 *   node ingest.js --mode both          both, one after the other, plus the speed-up
 *
 * Options (all optional):
 *   --connections 20     requests in flight at once
 *   --duration 30        seconds to measure, per mode
 *   --warmup 5           seconds to run first without measuring
 *   --batch-size 100     metrics per request in batch mode
 *   --alert-percent 0    share of metrics that break an alert threshold
 *   --api http://localhost:3000/api
 *
 * Every run is saved to results/ as JSON, with the machine and commit it ran on.
 */

const autocannon = require("autocannon");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execSync } = require("child_process");


// ---------- options ----------

function readOptions() {
    const defaults = {
        mode: "single",
        connections: 20,
        duration: 30,
        warmup: 5,
        "batch-size": 100,
        "alert-percent": 0,
        api: process.env.API_URL || "http://localhost:3000/api",
    };

    const args = process.argv.slice(2);

    for (let i = 0; i < args.length; i += 2) {
        const key = args[i].replace(/^--/, "");

        if (!(key in defaults)) {
            throw new Error(`Unknown option --${key}`);
        }

        defaults[key] = typeof defaults[key] === "number" ? Number(args[i + 1]) : args[i + 1];
    }

    if (!["single", "batch", "both"].includes(defaults.mode)) {
        throw new Error("--mode must be single, batch or both");
    }

    return defaults;
}


// ---------- API helpers ----------

async function login(api) {
    const email = process.env.BENCH_EMAIL || "simulator@noc.local";
    const password = process.env.BENCH_PASSWORD || "ChangeMe123!";

    const response = await fetch(`${api}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
        throw new Error(`Login as ${email} failed with HTTP ${response.status}. Did you run npm run seed?`);
    }

    return (await response.json()).accessToken;
}


async function getDeviceIds(api, token) {
    const response = await fetch(`${api}/devices`, {
        headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
        throw new Error(`GET /devices failed with HTTP ${response.status}`);
    }

    const ids = (await response.json()).map((device) => device.id);

    if (ids.length === 0) {
        throw new Error("No devices found. Run npm run seed in backend/ first.");
    }

    return ids;
}


// ---------- fake metrics ----------

const round2 = (n) => Math.round(n * 100) / 100;
const between = (min, max) => round2(min + Math.random() * (max - min));

// Values stay under every alert threshold, except for alertPercent of metrics,
// so the test measures ingestion rather than alert creation unless asked to.
function makeMetric(deviceIds, alertPercent) {
    const breach = Math.random() * 100 < alertPercent;

    return {
        device_id: deviceIds[Math.floor(Math.random() * deviceIds.length)],
        cpu_usage: breach ? between(91, 100) : between(5, 85),
        memory_usage: between(20, 85),
        disk_usage: between(30, 80),
        network_throughput: between(10, 900),
        latency: between(1, 80),
        packet_loss: between(0, 2),
    };
}


// ---------- one load test ----------

function runLoad({ api, token, mode, connections, duration, batchSize, deviceIds, alertPercent }) {
    const url = mode === "batch" ? `${api}/metrics/batch` : `${api}/metrics`;

    // A fresh random body for every request, so Postgres sees varied data.
    const body = () =>
        mode === "batch"
            ? JSON.stringify({
                metrics: Array.from({ length: batchSize }, () => makeMetric(deviceIds, alertPercent)),
            })
            : JSON.stringify(makeMetric(deviceIds, alertPercent));

    return new Promise((resolve, reject) => {
        autocannon(
            {
                url,
                method: "POST",
                connections,
                duration,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                requests: [{ setupRequest: (request) => ({ ...request, body: body() }) }],
            },
            (error, result) => (error ? reject(error) : resolve(result))
        );
    });
}


function summarise(result, mode, batchSize) {
    const perRequest = mode === "batch" ? batchSize : 1;
    const okRequests = result["2xx"];

    return {
        mode,
        metricsPerRequest: perRequest,
        connections: result.connections,
        seconds: result.duration,
        requestsPerSecond: round2(okRequests / result.duration),
        metricsPerSecond: Math.round((okRequests * perRequest) / result.duration),
        latencyMs: {
            p50: result.latency.p50,
            p90: result.latency.p90,
            p99: result.latency.p99,
            max: result.latency.max,
        },
        okRequests,
        failedRequests: result.non2xx + result.errors + result.timeouts,
    };
}


function printSummary(s) {
    console.log(`\n=== ${s.mode} (${s.metricsPerRequest} metric${s.metricsPerRequest > 1 ? "s" : ""} per request) ===`);
    console.log(`Metrics stored per second : ${s.metricsPerSecond}`);
    console.log(`Requests per second       : ${s.requestsPerSecond}`);
    console.log(`Latency p50 / p90 / p99   : ${s.latencyMs.p50} / ${s.latencyMs.p90} / ${s.latencyMs.p99} ms`);
    console.log(`Successful / failed       : ${s.okRequests} / ${s.failedRequests}`);

    if (s.failedRequests > 0) {
        console.log("WARNING: some requests failed. Check the backend terminal; these numbers are not valid.");
    }
}


// ---------- where it ran ----------

function environment() {
    let commit = "unknown";

    try {
        commit = execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] })
            .toString()
            .trim();
    } catch {
        // not a git checkout
    }

    return {
        date: new Date().toISOString(),
        commit,
        cpu: os.cpus()[0]?.model,
        cpuCores: os.cpus().length,
        memoryGB: Math.round(os.totalmem() / 1024 ** 3),
        os: `${os.type()} ${os.release()}`,
        node: process.version,
    };
}


// ---------- main ----------

async function main() {
    const options = readOptions();
    const modes = options.mode === "both" ? ["single", "batch"] : [options.mode];

    const token = await login(options.api);
    const deviceIds = await getDeviceIds(options.api, token);

    console.log(
        `Sending to ${options.api} with ${options.connections} connections, ` +
        `${options.duration}s per mode, ${deviceIds.length} devices.`
    );

    const summaries = [];

    for (const mode of modes) {
        const run = {
            api: options.api,
            token,
            mode,
            connections: options.connections,
            batchSize: options["batch-size"],
            deviceIds,
            alertPercent: options["alert-percent"],
        };

        if (options.warmup > 0) {
            process.stdout.write(`\nWarming up ${mode} for ${options.warmup}s... `);
            await runLoad({ ...run, duration: options.warmup });
            console.log("done");
        }

        process.stdout.write(`Measuring ${mode} for ${options.duration}s... `);
        const result = await runLoad({ ...run, duration: options.duration });
        console.log("done");

        const summary = summarise(result, mode, options["batch-size"]);
        summaries.push(summary);
        printSummary(summary);
    }

    if (summaries.length === 2) {
        const speedUp = summaries[1].metricsPerSecond / summaries[0].metricsPerSecond;
        console.log(`\nBatching stores ${speedUp.toFixed(1)}x more metrics per second.`);
    }

    const env = environment();
    console.log(`\nMachine: ${env.cpu} (${env.cpuCores} cores), ${env.memoryGB} GB, ${env.os}, Node ${env.node}, commit ${env.commit}`);

    const resultsDir = path.join(__dirname, "results");
    fs.mkdirSync(resultsDir, { recursive: true });

    const file = path.join(resultsDir, `${env.date.replace(/[:.]/g, "-")}-ingest-${options.mode}.json`);
    fs.writeFileSync(
        file,
        JSON.stringify({ environment: env, options: { ...options, api: undefined }, results: summaries }, null, 2) + "\n"
    );

    console.log(`Saved to ${path.relative(process.cwd(), file)}`);
}


main().catch((error) => {
    console.error(`Benchmark failed: ${error.message}`);
    process.exitCode = 1;
});
