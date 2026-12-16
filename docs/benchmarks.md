# Benchmarks

Measured results for the metrics ingestion API, with the exact setup used, so every number can be reproduced.

## Ingestion throughput

**Question:** how many metrics per second can the backend store, and how much does batching help?

**What is compared:**

| Mode | Endpoint | What happens per request |
|---|---|---|
| Single | `POST /api/metrics` | 1 metric, 1 `INSERT`, alert rules checked |
| Batch | `POST /api/metrics/batch` | 100 metrics, 1 `INSERT ... SELECT FROM UNNEST(...)`, alert rules checked for each |

Both modes go through the full request path: JWT check, role check, Zod validation, PostgreSQL insert and the alert engine.

### How to run

1. Start PostgreSQL and Redis: `docker compose up -d`
2. In `backend/`: `npm run migrate`, `npm run seed`, then `npm start`. Use `npm start`, not `npm run dev`, so nodemon is not part of the measurement.
3. In `benchmarks/`:

   ```bash
   npm install
   npm run ingest:compare
   ```

Each run warms up for 5 seconds, measures each mode for 30 seconds with 20 concurrent connections, prints a summary and saves the full result to `benchmarks/results/`.

Useful options (add after `--`, for example `npm run ingest:compare -- --connections 50`):

| Option | Default | Meaning |
|---|---|---|
| `--connections` | 20 | Requests in flight at once |
| `--duration` | 30 | Seconds measured per mode |
| `--batch-size` | 100 | Metrics per request in batch mode (max 1000) |
| `--alert-percent` | 0 | Share of metrics that break an alert threshold |

### Rules for a fair measurement

- Run the comparison **3 times** and report the **median** run. Results vary between runs.
- Close other heavy programs. The API, PostgreSQL and the load generator share the same CPU.
- Only report runs with **0 failed requests**.
- Record the machine and commit. The script saves both in the result file.

### Results

Machine: AMD Ryzen 7 7730U (8 cores / 16 threads), 14 GB RAM, Windows 11, PostgreSQL and Redis in Docker Desktop · Node v22.22.3 · Commit `2aeb19f` · Date 2026-12-16

Median of 3 runs, 20 connections, 30 seconds per mode, 0 failed requests.

| Mode | Metrics stored / s | Requests / s | p50 latency | p99 latency |
|---|---|---|---|---|
| Single | 534 | 534.47 | 36 ms | 61 ms |
| Batch (100 per request) | 29,268 | 292.68 | 58 ms | 166 ms |

Speed-up from batching: **54.8×**

Raw results: [`benchmarks/results/`](../benchmarks/results/)

### What the numbers mean

- **Metrics stored / s** is the headline number: how much telemetry the system can absorb.
- **p50 latency** is the typical response time; **p99** is the slowest 1 in 100 requests.
- Batch requests take longer each, because they carry 100 metrics, but far more metrics are stored per second. One database round trip per request is the main cost, and batching shares it across many metrics.
