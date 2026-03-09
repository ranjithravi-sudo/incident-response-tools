# Incident Response Management Tool

Full-stack application for managing incidents with severity levels (P0–P4), lifecycle tracking, Slack war room creation for P0/P1, timeline, SLA timers, escalation engine, Root Cause Analysis, and real-time updates.

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Socket.io client
- **Backend:** Node.js, Express
- **Database:** Supabase (PostgreSQL)

## Features

- **Incident creation** – Severity levels P0–P4, optional team assignment
- **Incident lifecycle** – Open → Investigating → Mitigating → Resolved → Closed
- **Slack war room** – Auto-create Slack channel for P0/P1 incidents
- **Incident timeline** – Log events and notes with real-time updates
- **SLA timers** – Per-severity SLA (minutes), countdown/breach display
- **Escalation engine** – Cron runs every 2 min; auto-escalate to team on SLA breach
- **Incident dashboard** – Active incidents, status counts, MTTR/MTTA metrics
- **Root Cause Analysis** – Summary, cause category, factors, resolution steps, prevention
- **Real-time updates** – Socket.io for incident and timeline updates

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run the contents of `supabase/migrations/001_initial_schema.sql`.
3. In **Project Settings → Database**, copy the **Connection string** (URI, “Transaction” mode for the server).

### 2. Backend

```bash
cd backend
cp .env.example .env
# Set DATABASE_URL to your Supabase connection string
# Optionally set SLACK_BOT_TOKEN and SLACK_CHANNEL_ID for Slack
npm install
npm run db:seed
npm run dev
```

API runs at **http://localhost:4000**.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at **http://localhost:3000** and proxies `/api` to the backend. Real-time updates use the same origin via the proxy.

### 4. Slack (optional)

- **War room (P0/P1):** Create a Slack app with `chat:write` and `channels:manage` (or `groups:write` for private). Install and set `SLACK_BOT_TOKEN`.
- **Notifications:** Set `SLACK_CHANNEL_ID` to the channel for new-incident and status notifications.
- If either is missing, the app runs without Slack; war room creation and notifications are skipped.

## API Overview

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/config` | Socket URL and feature flags |
| GET | `/api/incidents` | List incidents (query: status, severity, teamId) |
| GET | `/api/incidents/dashboard` | Active incidents + counts by status + SLA |
| GET | `/api/incidents/metrics` | MTTA (min), MTTR (min) |
| GET | `/api/incidents/:id` | Get one incident (with SLA) |
| POST | `/api/incidents` | Create incident |
| PATCH | `/api/incidents/:id` | Update status, team, title, description |
| GET | `/api/teams` | List teams |
| GET | `/api/escalation-rules` | List escalation rules |
| PUT | `/api/escalation-rules/:severity` | Update rule (P0–P4) |
| GET | `/api/timeline/incident/:id` | Timeline for incident |
| POST | `/api/timeline/incident/:id` | Add timeline event |
| GET | `/api/rca/incident/:id` | Get RCA for incident |
| PUT | `/api/rca/incident/:id` | Create/update RCA |

## Real-time (Socket.io)

- **Events:** `incident_created`, `incident_updated`, `timeline_updated`
- **Subscribe:** `subscribe_incident` / `unsubscribe_incident` with incident `id` for per-incident updates.

## Metrics

- **MTTA** – Mean Time To Acknowledge (reported → first Investigating).
- **MTTR** – Mean Time To Resolve (reported → resolved).
