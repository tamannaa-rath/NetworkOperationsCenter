# Network Operations Center Dashboard

A real-time Network Operations Center dashboard for monitoring devices, tracking network performance, managing alerts and incidents, and keeping an audit trail of system activity.

I built this project to go beyond a typical CRUD dashboard. The goal was to understand what happens behind a monitoring system: how telemetry enters the system, how it is stored, how abnormal conditions become alerts, and how those events reach an operator in real time.

---

## Overview

The system simulates a small network environment where devices continuously produce metrics such as:

- CPU usage
- Memory usage
- Disk usage
- Network throughput
- Latency
- Packet loss

These metrics are sent to the backend and stored in PostgreSQL. An alert engine evaluates incoming metrics against predefined thresholds. When a threshold is exceeded, an alert can be generated and pushed to connected clients through Socket.IO.

Operators can then acknowledge alerts, create and manage incidents, assign incidents to users, resolve incidents, and inspect the audit history.

The project currently focuses on building the core monitoring and event flow first, with additional infrastructure and observability improvements planned.

---

## Architecture

```mermaid
flowchart TB

    subgraph CLIENT["Client"]
        UI["React Dashboard"]
    end

    subgraph APPLICATION["Application"]
        API["Node.js + Express<br/>REST API"]
        ENGINE["Alert Generation Engine"]
        SOCKET["Socket.IO"]
    end

    subgraph DATA["Data"]
        DB[("PostgreSQL")]
        REDIS[("Redis")]
    end

    SIM["Device / Metric Simulator"]

    SIM -->|"Telemetry"| API

    UI <-->|"REST API"| API
    API --> ENGINE
    ENGINE --> DB

    API <--> REDIS
    API <--> DB

    ENGINE -->|"New Alert"| SOCKET
    SOCKET -->|"Real-time Events"| UI

    classDef client fill:#0f172a,stroke:#3b82f6,color:#e2e8f0,stroke-width:2px
    classDef application fill:#1e1b4b,stroke:#8b5cf6,color:#ede9fe,stroke-width:2px
    classDef database fill:#052e16,stroke:#22c55e,color:#dcfce7,stroke-width:2px
    classDef simulator fill:#431407,stroke:#f97316,color:#ffedd5,stroke-width:2px

    class UI client
    class API,ENGINE,SOCKET application
    class DB,REDIS database
    class SIM simulator
```

---

## How the system works

The main flow of the application is:

```mermaid
flowchart LR

    DEVICE["Simulated Device"]
    METRIC["Generated Metric"]
    API["Metrics API"]
    DB[("PostgreSQL")]
    ENGINE["Alert Engine"]
    ALERT["Alert"]
    SOCKET["Socket.IO"]
    DASHBOARD["Live Dashboard"]

    DEVICE --> METRIC
    METRIC -->|"POST /metrics"| API
    API --> DB
    API --> ENGINE

    ENGINE -->|"Threshold exceeded"| ALERT
    ALERT --> DB
    ALERT --> SOCKET
    SOCKET -->|"alert:created"| DASHBOARD

    classDef source fill:#431407,stroke:#f97316,color:#ffedd5,stroke-width:2px
    classDef application fill:#1e1b4b,stroke:#8b5cf6,color:#ede9fe,stroke-width:2px
    classDef database fill:#052e16,stroke:#22c55e,color:#dcfce7,stroke-width:2px
    classDef realtime fill:#0f172a,stroke:#3b82f6,color:#dbeafe,stroke-width:2px
    classDef alert fill:#450a0a,stroke:#ef4444,color:#fee2e2,stroke-width:2px

    class DEVICE,METRIC source
    class API,ENGINE application
    class DB database
    class SOCKET,DASHBOARD realtime
    class ALERT alert
```

This is the part of the project I wanted to get right first: the dashboard is not just displaying hardcoded values. Data is generated, processed, persisted, evaluated, and delivered to the frontend as part of an actual flow.

---

# Features

## Device Management

The dashboard maintains a device inventory containing information such as:

- Device ID
- Hostname
- IP address
- Status
- Creation time

Devices are stored in PostgreSQL and accessed through REST APIs.

The frontend provides device listing, searching, filtering, and device management operations.

---

## Network Metrics

The metrics system tracks:

| Metric | Description |
|---|---|
| CPU Usage | Current CPU utilization |
| Memory Usage | Current memory utilization |
| Disk Usage | Current disk utilization |
| Network Throughput | Network traffic in Mbps |
| Latency | Network response latency |
| Packet Loss | Percentage of lost packets |
| Timestamp | Time at which the metric was collected |

The metrics page provides summary statistics and time-series visualizations using Recharts.

---

## Device and Metric Simulator

Since the project does not depend on physical network hardware, I built a small simulator that behaves like a collection of network devices.

The simulator:

1. Fetches the available devices.
2. Generates telemetry for each device.
3. Sends the metrics to the backend.
4. Repeats the process periodically.

A typical metric looks like:

```json
{
  "device_id": 14,
  "cpu_usage": 46.3,
  "memory_usage": 42.62,
  "disk_usage": 54.15,
  "network_throughput": 82.67,
  "latency": 35.19,
  "packet_loss": 0.43
}
```

This makes it possible to test the monitoring and alerting pipeline continuously without requiring actual network equipment.

---

# Alert Generation

The backend evaluates incoming metrics against predefined thresholds.

Current examples include:

```text
CPU > 90%
    → CRITICAL

Memory > 90%
    → CRITICAL

Latency > 100 ms
    → WARNING

Packet Loss > 5%
    → WARNING
```

The alert engine checks whether an equivalent active alert already exists before creating another one.

This prevents the simulator from producing hundreds of identical active alerts while a device remains in a bad state.

```mermaid
flowchart TD

    START(["Metric Received"])

    CPU{"CPU > 90%?"}
    MEMORY{"Memory > 90%?"}
    LATENCY{"Latency > 100ms?"}
    LOSS{"Packet Loss > 5%?"}

    CPU_ALERT["Critical Alert<br/>High CPU"]
    MEMORY_ALERT["Critical Alert<br/>High Memory"]

    LATENCY_ALERT["Warning Alert<br/>High Latency"]
    LOSS_ALERT["Warning Alert<br/>High Packet Loss"]

    CHECK["Check for Existing Active Alert"]
    CREATE["Create Alert"]
    SKIP["Skip Duplicate"]

    DB[("PostgreSQL")]
    SOCKET["Socket.IO"]
    UI["React Dashboard"]

    START --> CPU

    CPU -->|Yes| CPU_ALERT
    CPU -->|No| MEMORY

    MEMORY -->|Yes| MEMORY_ALERT
    MEMORY -->|No| LATENCY

    LATENCY -->|Yes| LATENCY_ALERT
    LATENCY -->|No| LOSS

    LOSS -->|Yes| LOSS_ALERT
    LOSS -->|No| CHECK

    CPU_ALERT --> CHECK
    MEMORY_ALERT --> CHECK
    LATENCY_ALERT --> CHECK
    LOSS_ALERT --> CHECK

    CHECK -->|New alert| CREATE
    CHECK -->|Already active| SKIP

    CREATE --> DB
    CREATE --> SOCKET
    SOCKET --> UI

    classDef input fill:#0f172a,stroke:#3b82f6,color:#dbeafe,stroke-width:2px
    classDef decision fill:#1e1b4b,stroke:#8b5cf6,color:#ede9fe,stroke-width:2px
    classDef critical fill:#450a0a,stroke:#ef4444,color:#fee2e2,stroke-width:2px
    classDef warning fill:#422006,stroke:#f59e0b,color:#fef3c7,stroke-width:2px
    classDef database fill:#052e16,stroke:#22c55e,color:#dcfce7,stroke-width:2px
    classDef realtime fill:#0f172a,stroke:#3b82f6,color:#dbeafe,stroke-width:2px

    class START input
    class CPU,MEMORY,LATENCY,LOSS,CHECK decision
    class CPU_ALERT,MEMORY_ALERT critical
    class LATENCY_ALERT,LOSS_ALERT warning
    class CREATE,DB database
    class SOCKET,UI realtime
```

---

# Real-Time Updates with Socket.IO

The system uses Socket.IO to push events from the backend to connected frontend clients.

Without real-time communication:

```text
Metric
  ↓
Alert
  ↓
Database
  ↓
User refreshes page
  ↓
Alert appears
```

With Socket.IO:

```text
Metric
  ↓
Alert
  ↓
Database
  ↓
Socket.IO
  ↓
React
  ↓
Alert appears immediately
```

This is currently used for real-time alert updates and recent-alert updates on the dashboard.

---

# Incident Management

Alerts and incidents are treated as different concepts.

An **alert** represents a detected abnormal condition.

An **incident** represents an operational issue that requires investigation or action.

The incident system supports:

- Incident search
- Severity filtering
- Status filtering
- Incident details
- Assignment
- Resolution
- Resolution descriptions
- Incident timeline/comments through the backend API

The current incident lifecycle is:

```mermaid
stateDiagram-v2

    [*] --> OPEN

    OPEN --> IN_PROGRESS: Assign / Investigate
    OPEN --> RESOLVED: Resolve

    IN_PROGRESS --> RESOLVED: Add Resolution

    RESOLVED --> [*]
```

This separation makes it possible for multiple alerts to exist without necessarily turning every alert into a separate incident.

---

# Audit Logs

The system also maintains an audit trail for important actions.

An audit record can contain:

- User
- Action
- Resource type
- Resource ID
- Description
- IP address
- Timestamp

The current database contains audit logs for tracking system activity, while the frontend provides an activity history view.

This is particularly useful in an operations environment where it is important to understand not only what happened, but also which user performed an action.

---

# Redis Caching

Redis is currently used to cache the device list.

The implementation uses a cache key:

```text
devices:all
```

with a short TTL.

The read flow is:

```mermaid
flowchart TD

    REQUEST["GET /api/devices"]
    CACHE{"Redis Cache"}

    HIT["Cache Hit"]
    MISS["Cache Miss"]

    DB[("PostgreSQL")]
    SET["Store Result in Redis<br/>TTL: 60 seconds"]
    RESPONSE["Return Devices"]

    WRITE["Device Mutation"]
    INVALIDATE["Delete devices:all"]

    REQUEST --> CACHE

    CACHE -->|Found| HIT
    CACHE -->|Not Found| MISS

    HIT --> RESPONSE

    MISS --> DB
    DB --> SET
    SET --> RESPONSE

    WRITE --> DB
    DB --> INVALIDATE
    INVALIDATE --> CACHE

    classDef request fill:#0f172a,stroke:#3b82f6,color:#dbeafe,stroke-width:2px
    classDef cache fill:#422006,stroke:#f59e0b,color:#fef3c7,stroke-width:2px
    classDef database fill:#052e16,stroke:#22c55e,color:#dcfce7,stroke-width:2px
    classDef mutation fill:#450a0a,stroke:#ef4444,color:#fee2e2,stroke-width:2px

    class REQUEST,RESPONSE request
    class CACHE,HIT,MISS,SET cache
    class DB database
    class WRITE,INVALIDATE mutation
```

The cache is invalidated whenever a device is created, updated or deleted.

This gives the API a simple read-through caching pattern while keeping PostgreSQL as the source of truth.

---

# Database Design

PostgreSQL is the persistent source of truth for the application.

The schema is created and versioned with migrations in `backend/src/db/migrations/`, one file per change. Those files are the authoritative definition of every table, column, constraint and index; the diagram below is a summary.

The current schema contains:

```text
users
refresh_tokens
devices
metrics
alerts
incidents
incident_comments
audit_logs
```

The main relationships can be thought of as:

```mermaid
erDiagram

    USERS ||--o{ REFRESH_TOKENS : holds
    USERS ||--o{ AUDIT_LOGS : creates
    USERS ||--o{ INCIDENTS : assigned_to
    USERS ||--o{ INCIDENT_COMMENTS : writes
    USERS ||--o{ ALERTS : acknowledges

    DEVICES ||--o{ METRICS : produces
    DEVICES ||--o{ ALERTS : generates
    DEVICES ||--o{ INCIDENTS : affects

    INCIDENTS ||--o{ INCIDENT_COMMENTS : contains

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        string role
        timestamptz created_at
    }

    REFRESH_TOKENS {
        bigint id PK
        int user_id FK
        string token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }

    DEVICES {
        int id PK
        string hostname
        inet ip_address
        string status
        timestamptz created_at
    }

    METRICS {
        bigint id PK
        int device_id FK
        decimal cpu_usage
        decimal memory_usage
        decimal disk_usage
        decimal network_throughput
        decimal latency
        decimal packet_loss
        timestamptz timestamp
    }

    ALERTS {
        bigint id PK
        int device_id FK
        string severity
        string message
        string status
        timestamptz created_at
        timestamptz acknowledged_at
        int acknowledged_by FK
    }

    INCIDENTS {
        int id PK
        string title
        string description
        string severity
        string status
        int device_id FK
        int assigned_to FK
        timestamptz created_at
        timestamptz assigned_at
        timestamptz resolved_at
        string resolution
    }

    INCIDENT_COMMENTS {
        bigint id PK
        int incident_id FK
        int user_id FK
        string message
        timestamptz created_at
    }

    AUDIT_LOGS {
        bigint id PK
        int user_id FK
        string action
        string resource_type
        bigint resource_id
        string description
        inet ip_address
        timestamptz created_at
    }
```

Foreign keys and `CHECK` constraints keep the data consistent:

| When this is deleted | What happens |
|---|---|
| A device | Its metrics and alerts are deleted. If it has incidents, the delete is refused, so incident history is never lost. |
| A user | Their refresh tokens are deleted. Their audit log entries, timeline comments, assignments and acknowledgements are kept, with the user set to `NULL`. |
| An incident | Its timeline entries are deleted. |

Allowed values for statuses, severities, roles and audit resource types are enforced by the database as well as by the Zod schemas. Indexes cover the hot queries: metrics by device and time, open alerts by device, and audit logs by time and resource.

---

# API Overview

## Auth

```text
POST /api/auth/register
POST /api/auth/login
POST /api/auth/refresh
POST /api/auth/logout
GET  /api/auth/me
```

## Users

```text
GET    /api/users
GET    /api/users/:id
POST   /api/users
PUT    /api/users/:id
DELETE /api/users/:id
```

## Devices

```text
GET    /api/devices
GET    /api/devices/:id
POST   /api/devices
PUT    /api/devices/:id
DELETE /api/devices/:id
```

## Metrics

```text
GET  /api/metrics
GET  /api/metrics/:id
GET  /api/metrics/device/:device_id
POST /api/metrics
POST /api/metrics/batch     (up to 1000 metrics in one request)
```

## Alerts

```text
GET    /api/alerts
GET    /api/alerts/:id
POST   /api/alerts
PUT    /api/alerts/:id
DELETE /api/alerts/:id

POST /api/alerts/:id/acknowledge
```

## Incidents

```text
GET    /api/incidents
GET    /api/incidents/:id
POST   /api/incidents
PUT    /api/incidents/:id
DELETE /api/incidents/:id

POST /api/incidents/:id/assign
POST /api/incidents/:id/resolve
POST /api/incidents/:id/comments
```

## Audit Logs

```text
GET  /api/audit-logs
GET  /api/audit-logs/:id
POST /api/audit-logs
```

---

# Benchmarks

The ingestion API is load-tested with [autocannon](https://github.com/mcollina/autocannon). The script in `benchmarks/` compares sending one metric per request with sending batches of 100.

```bash
cd benchmarks
npm install
npm run ingest:compare
```

Results, the exact setup and how to reproduce them are in [docs/benchmarks.md](docs/benchmarks.md).

---

# Project Structure

```text
NetworkOperationsCenter/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── db/
│   │   │   ├── migrations/
│   │   │   └── seed.js
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── app.js
│   │   └── server.js
│   │
│   ├── .env
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── types/
│   │   └── ...
│   │
│   └── package.json
│
├── simulator/
│   └── deviceSimulator.js
│
├── docker-compose.yml
│
└── README.md
```

---

# Tech Stack

| Area | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Charts | Recharts |
| Icons | Lucide React |
| Backend | Node.js, Express |
| Database | PostgreSQL |
| Migrations | node-pg-migrate |
| Cache | Redis |
| Real-time | Socket.IO |
| Validation | Zod |
| Authentication | JWT |
| Testing | Jest, Supertest, Postman |
| Containerization | Docker, Docker Compose |
| Version Control | Git, GitHub |

---

# Running Locally

## 1. Start infrastructure

The project uses Docker Compose for PostgreSQL and Redis.

```bash
docker compose up -d
```

Check the running services:

```bash
docker compose ps
```

---

## 2. Create the database tables

```bash
cd backend
npm install
npm run migrate
```

This applies every migration in `backend/src/db/migrations/` that has not run yet. Applied migrations are recorded in the `pgmigrations` table, so running the command again only applies new ones.

| Command | What it does |
|---|---|
| `npm run migrate` | Apply all pending migrations |
| `npm run migrate:down` | Roll back the most recent migration |
| `npm run migrate:create -- <name>` | Create a new, empty migration file |

To change the schema, create a new migration. Never edit a migration that has already been applied.

Then load the starter data:

```bash
npm run seed
```

`backend/src/db/seed.js` creates an admin user and four demo devices. It is safe to run more than once: rows that already exist are left alone. It refuses to run when `NODE_ENV=production`.

Log in with the seeded admin account:

| Email | Password |
|---|---|
| `admin@noc.local` | `ChangeMe123!` |

To use your own credentials, set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `backend/.env` before seeding.

If your local database already has tables created by hand, reset it first:

```bash
docker compose down -v
docker compose up -d
npm run migrate
```

---

## 3. Start the backend

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:3000
```

---

## 4. Start the frontend

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on:

```text
http://localhost:5173
```

---

## 5. Start the simulator

In another terminal:

```bash
cd simulator
node deviceSimulator.js
```

The simulator periodically sends telemetry to the backend.

Once the simulator is running, you can watch the complete pipeline:

```text
Simulator
    ↓
Metrics API
    ↓
PostgreSQL
    ↓
Alert Engine
    ↓
Alert
    ↓
Socket.IO
    ↓
React Dashboard
```

---

# Docker

Docker Compose is currently used to manage the infrastructure dependencies.

```yaml
services:
  redis:
    image: redis:7

  postgres:
    image: postgres:16
```

Persistent volumes are used so that database and Redis data survive container restarts.

The application is being containerized incrementally rather than treating Docker as an afterthought. The current setup focuses on getting the infrastructure services running reliably before moving the application services into containers as well.

---

# What I Learned Building This

This project has been less about making a dashboard look good and more about understanding how the pieces of a real system interact.

Some of the main things I worked through were:

- Designing REST APIs around separate resources
- Separating controllers, services, validation, and database access
- Designing relational schemas with foreign keys
- Versioning schema changes with database migrations
- Handling partial updates safely
- Validating API input with Zod
- Simulating continuous device telemetry
- Building a threshold-based alert engine
- Preventing duplicate active alerts
- Introducing Socket.IO for real-time updates
- Adding Redis caching and cache invalidation
- Maintaining an audit trail
- Managing incident lifecycles
- Moving infrastructure toward Docker Compose

The most important lesson has been that the individual technologies are not particularly interesting by themselves. The interesting part is how they work together.

---

# Current Status

### Completed

- [x] React dashboard
- [x] Device management
- [x] Metrics API
- [x] Metrics dashboard
- [x] Device/metric simulator
- [x] Alert generation engine
- [x] Alert acknowledgement
- [x] Alert resolution
- [x] Real-time alert updates
- [x] Real-time recent-alert updates
- [x] Incident management
- [x] Incident assignment
- [x] Incident resolution
- [x] Audit logs
- [x] Search and filtering
- [x] Redis device caching
- [x] Redis cache invalidation
- [x] PostgreSQL persistence
- [x] Database migrations
- [x] Seed data for local development
- [x] Docker Compose infrastructure

### Planned

- [ ] Automatic alert recovery
- [ ] More advanced alert deduplication
- [ ] Redis-backed distributed alert state
- [ ] More realistic metric simulation
- [ ] Complete application containerization
- [ ] Containerized simulator
- [ ] Improved authentication and authorization
- [ ] More detailed incident timelines
- [ ] Better observability
- [ ] Production deployment

---

# Future System

The longer-term architecture is to have the complete application running as a reproducible containerized system:

```mermaid
flowchart TB

    subgraph USERS["Users"]
        OPERATOR["NOC Operator"]
    end

    subgraph APPLICATION["Application Stack"]
        FRONTEND["React Frontend"]
        BACKEND["Node.js + Express"]
        SOCKET["Socket.IO"]
        SIMULATOR["Metric Simulator"]
        ALERT_ENGINE["Alert Engine"]
    end

    subgraph INFRA["Infrastructure"]
        POSTGRES[("PostgreSQL")]
        REDIS[("Redis")]
    end

    OPERATOR --> FRONTEND

    FRONTEND <-->|"REST"| BACKEND
    SOCKET --> FRONTEND

    SIMULATOR -->|"Telemetry"| BACKEND
    BACKEND --> ALERT_ENGINE

    BACKEND <--> POSTGRES
    BACKEND <--> REDIS

    ALERT_ENGINE --> POSTGRES
    ALERT_ENGINE --> SOCKET

    classDef user fill:#0f172a,stroke:#64748b,color:#f8fafc,stroke-width:2px
    classDef app fill:#1e1b4b,stroke:#8b5cf6,color:#ede9fe,stroke-width:2px
    classDef infra fill:#052e16,stroke:#22c55e,color:#dcfce7,stroke-width:2px

    class OPERATOR user
    class FRONTEND,BACKEND,SOCKET,SIMULATOR,ALERT_ENGINE app
    class POSTGRES,REDIS infra
```


---

## Built by

<p align="left">
  <strong>Tamanna Rath</strong>
</p>