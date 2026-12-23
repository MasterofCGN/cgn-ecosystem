# CGN Ecosystem

Monorepo starter for CGN automation, asynchronous AI media jobs, affiliate
publishing, and versioned asset management.

## Requirements

- Node.js 20+
- npm 10+
- A Supabase project for database-backed API operation

## Local setup

1. Copy `.env.example` to `.env` and set server-side secrets. Never put the
   Supabase service role key or provider credentials in Base44/client code.
2. Install and validate: `npm ci`, `npm run build`, `npm run typecheck`, `npm test`.
3. Apply `db/supabase/migrations/0001_init_cgn_core.sql`, then
   `db/supabase/seed.sql` using the Supabase SQL editor or CLI.
4. Start the API: `npm run dev:api`.
5. Start the optional local n8n stack: `docker compose up --build`.
6. Open `http://localhost:3000` for the CGN Command Deck. Add a Supabase user
   access token from the connection control; the browser keeps it only in
   session storage.

The API uses Supabase JWT verification on Base44 routes. Set
`CGN_API_BEARER_TOKEN` only for controlled local development or trusted
service-to-service usage. All inbound worker callbacks must carry an
`X-CGN-Signature` HMAC-SHA256 signature of the exact raw JSON body.

## Async job flow

Submit `POST /api/v1/jobs` with a stable idempotency key in the form
`project_slug:entity_id:platform:slot`. The API returns HTTP 202, persists the
job, and dispatches it to n8n. Workers should report success or failure to
`POST /api/v1/webhooks/job-callback`; `GET /api/v1/jobs/{id}` provides polling.

## Status

The API gateway, CGN Command Deck, shared validation schemas, Supabase
schema/seed, worker callback runtime/templates, artifact registry, OpenAPI
contract, and n8n starter are scaffolds intended for extension. Configure real
integrations and deploy secrets through a secret manager before production
use. The web command deck includes the workflow/skill-tree architecture map,
project and job monitoring, artifact search/registration, and job inspection.
Modules without code in this repository are shown as planned; a repository
entry does not imply a deployed or provider-connected service. Desktop/mobile
packaging scripts intentionally fail until their respective apps are added.

## CGN Neon dashboard

The control panel uses the CGN Creative Group Nexus visual identity with a
black neon-hologram theme and the supplied CGN logo. The overview combines
system telemetry, the six AI pipeline stations (Input, AI, Cron, Sheets, LINE,
Vault), structured live-log filters, and existing project/job/artifact data.

## Upload and connect each service

Follow [the Thai deployment and upload guide](docs/UPLOAD_GUIDE_TH.md) for
GitHub, Supabase, n8n, Base44, Google Drive/Sheets, and worker deployment.
