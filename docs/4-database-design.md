# Database Design

## Overview

The application stores its data in PostgreSQL 16. The schema supports:

* Authentication and authorization (users, roles, refresh tokens)
* Device inventory
* Metrics collection
* Alert management
* Incident management, with comments
* Audit logging

**Source of truth:** the schema is created by the SQL migrations in [`backend/src/db/migrations/`](../backend/src/db/migrations/), applied in filename order by `npm run migrate`. If this document and a migration ever disagree, the migration is correct.

---

# Entity Relationship Diagram

```mermaid
erDiagram

    USERS ||--o{ REFRESH_TOKENS : holds
    USERS |o--o{ DEVICES : created_by
    USERS |o--o{ ALERTS : acknowledged_by
    USERS |o--o{ INCIDENTS : assigned_to
    USERS |o--o{ INCIDENT_COMMENTS : writes
    USERS |o--o{ AUDIT_LOGS : performs

    DEVICES ||--o{ METRICS : produces
    DEVICES ||--o{ ALERTS : raises
    DEVICES ||--o{ INCIDENTS : affects

    INCIDENTS ||--o{ INCIDENT_COMMENTS : contains
```

`||` means exactly one, `|o` means zero or one (the column can be `NULL`), and `o{` means zero or more.

---

# Relationships and Delete Behaviour

| Relationship | Foreign key | When the parent row is deleted |
| --- | --- | --- |
| User → Refresh tokens | `refresh_tokens.user_id` | Tokens are deleted (`CASCADE`) |
| User → Devices created | `devices.created_by` | Device kept, `created_by` set to `NULL` |
| User → Alerts acknowledged | `alerts.acknowledged_by` | Alert kept, `acknowledged_by` set to `NULL` |
| User → Incidents assigned | `incidents.assigned_to` | Incident kept, `assigned_to` set to `NULL` |
| User → Incident comments | `incident_comments.user_id` | Comment kept, `user_id` set to `NULL` |
| User → Audit logs | `audit_logs.user_id` | Log entry kept, `user_id` set to `NULL` |
| Device → Metrics | `metrics.device_id` | Metrics are deleted (`CASCADE`) |
| Device → Alerts | `alerts.device_id` | Alerts are deleted (`CASCADE`) |
| Device → Incidents | `incidents.device_id` | Incidents are deleted (`CASCADE`) |
| Incident → Comments | `incident_comments.incident_id` | Comments are deleted (`CASCADE`) |

Deleting a user never deletes the history they created. Deleting a device removes everything recorded about it.

---

# Tables

All timestamps are `TIMESTAMPTZ` (stored in UTC) and default to `NOW()`.

## users

People who sign in to the dashboard, plus service accounts such as the metrics simulator.

| Column | Type | Rules |
| --- | --- | --- |
| id | SERIAL | Primary key |
| name | VARCHAR(100) | Required |
| email | VARCHAR(255) | Required, unique |
| password_hash | TEXT | Required; bcrypt hash, never returned by the API |
| role | VARCHAR(20) | `admin`, `operator` or `viewer`; default `viewer` |
| is_service_account | BOOLEAN | Default `false`; service accounts cannot be assigned incidents |
| created_at | TIMESTAMPTZ | |
| updated_at | TIMESTAMPTZ | |

Indexes: `role`.

## refresh_tokens

Long-lived sign-in sessions. Only a SHA-256 hash of each token is stored.

| Column | Type | Rules |
| --- | --- | --- |
| id | SERIAL | Primary key |
| user_id | INTEGER | Required, references `users` |
| token_hash | TEXT | Required, unique |
| expires_at | TIMESTAMPTZ | Required |
| revoked_at | TIMESTAMPTZ | Set when the token is used or the user logs out |
| created_at | TIMESTAMPTZ | |

Indexes: `user_id`.

## devices

The monitored network inventory.

| Column | Type | Rules |
| --- | --- | --- |
| id | SERIAL | Primary key |
| hostname | VARCHAR(255) | Required |
| ip_address | VARCHAR(45) | Required, unique; long enough for IPv6 |
| status | VARCHAR(20) | `active`, `inactive` or `maintenance`; default `active` |
| created_by | INTEGER | References `users` |
| created_at | TIMESTAMPTZ | |
| updated_at | TIMESTAMPTZ | |

Indexes: `status`, `created_by`.

## metrics

Telemetry samples, one row per device per reading. This is the fastest-growing table.

| Column | Type | Rules |
| --- | --- | --- |
| id | SERIAL | Primary key |
| device_id | INTEGER | Required, references `devices` |
| cpu_usage | NUMERIC(5,2) | Required, 0–100 (%) |
| memory_usage | NUMERIC(5,2) | Required, 0–100 (%) |
| disk_usage | NUMERIC(5,2) | Required, 0–100 (%) |
| network_throughput | NUMERIC(12,2) | Required, ≥ 0 (Mbps) |
| latency | NUMERIC(10,2) | Required, ≥ 0 (ms) |
| packet_loss | NUMERIC(5,2) | Required, 0–100 (%) |
| recorded_at | TIMESTAMPTZ | |

Indexes: `(device_id, recorded_at DESC)`, which serves "latest metrics for a device".

## alerts

Abnormal conditions detected by the alert engine.

| Column | Type | Rules |
| --- | --- | --- |
| id | SERIAL | Primary key |
| device_id | INTEGER | Required, references `devices` |
| severity | VARCHAR(20) | `WARNING` or `CRITICAL` |
| message | TEXT | Required |
| status | VARCHAR(20) | `ACTIVE`, `ACKNOWLEDGED` or `RESOLVED`; default `ACTIVE` |
| acknowledged_by | INTEGER | References `users` |
| acknowledged_at | TIMESTAMPTZ | |
| created_at | TIMESTAMPTZ | |
| updated_at | TIMESTAMPTZ | |

Indexes: `device_id`, `status`, `severity`, `acknowledged_by`.

## incidents

Operational problems that need investigation. One incident can cover several alerts.

| Column | Type | Rules |
| --- | --- | --- |
| id | SERIAL | Primary key |
| title | VARCHAR(200) | Required |
| description | TEXT | Required |
| severity | VARCHAR(20) | `WARNING` or `CRITICAL` |
| status | VARCHAR(20) | `OPEN`, `IN_PROGRESS` or `RESOLVED`; default `OPEN` |
| device_id | INTEGER | Required, references `devices` |
| assigned_to | INTEGER | References `users` |
| assigned_at | TIMESTAMPTZ | Set when the incident is assigned |
| resolution | TEXT | What fixed it; set when resolved |
| resolved_at | TIMESTAMPTZ | |
| created_at | TIMESTAMPTZ | |
| updated_at | TIMESTAMPTZ | |

Indexes: `device_id`, `status`, `assigned_to`.

## incident_comments

The discussion timeline of an incident.

| Column | Type | Rules |
| --- | --- | --- |
| id | SERIAL | Primary key |
| incident_id | INTEGER | Required, references `incidents` |
| user_id | INTEGER | References `users` |
| message | TEXT | Required |
| created_at | TIMESTAMPTZ | |

Indexes: `(incident_id, created_at)` for reading a timeline in order, `user_id`.

## audit_logs

A record of every change made through the API, written by the backend itself.

| Column | Type | Rules |
| --- | --- | --- |
| id | SERIAL | Primary key |
| user_id | INTEGER | References `users`; `NULL` for system actions |
| action | VARCHAR(100) | Required, for example `DEVICE_CREATED` |
| resource_type | VARCHAR(20) | `USER`, `DEVICE`, `ALERT`, `INCIDENT` or `METRIC` |
| resource_id | INTEGER | Required |
| description | TEXT | Required |
| ip_address | VARCHAR(45) | Address the request came from |
| created_at | TIMESTAMPTZ | |

Indexes: `user_id`, `(resource_type, resource_id)`, `created_at DESC`.

---

# Migration History

| File | Change |
| --- | --- |
| `001_create_users.sql` | `users` table |
| `002_create_devices.sql` | `devices` table |
| `003_create_metrics.sql` | `metrics` table |
| `004_create_alerts.sql` | `alerts` table |
| `005_create_incidents.sql` | `incidents` and `incident_comments` tables |
| `006_create_audit_logs.sql` | `audit_logs` table |
| `007_create_refresh_tokens.sql` | `refresh_tokens` table |
| `008_add_service_account_flag_to_users.sql` | `users.is_service_account` |
| `009_add_assigned_at_to_incidents.sql` | `incidents.assigned_at` |

Applied migrations are recorded in the `schema_migrations` table. To change the schema, add a new numbered file; never edit one that has already been applied.

---

# Future Schema Evolution

Entities that later versions may add:

* Alert rules (thresholds stored in the database instead of code)
* Device groups and sites
* Notification channels
* Maintenance windows
* Teams
* Tenants
* SLA policies