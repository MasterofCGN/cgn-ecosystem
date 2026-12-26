# CGNForce AI FinallyCore

Modular monorepo for the CGN AI Center, Artifact Hub, job orchestration, workflow automation and worker adapters.

## Quick start (Docker)

1. Install Git and Docker Desktop with WSL2 on Windows, or Docker Engine + Compose on Linux.
2. Clone the repository and switch to the development branch:

   ```bash
   git clone https://github.com/MasterofCGN/cgn-ecosystem.git "CGNForce AI FinallyCore"
   cd "CGNForce AI FinallyCore"
   git checkout cgn/fullsystem-hardening
   ```

3. On Windows, run `powershell -ExecutionPolicy Bypass -File .\\scripts\\install-windows.ps1` to create local secrets and start the stack. On Linux/macOS, copy `.env.example` to `.env`, replace every `CHANGE_ME` value, then run the commands below.
4. Start the services (Linux/macOS):

   ```bash
   docker compose up -d --build
   docker compose ps
   ```

5. Open:
   - Artifact Hub: http://localhost:3001
   - CGN AI Center: http://localhost:3000
   - n8n: http://localhost:5678

Read [คู่มือติดตั้งภาษาไทย](docs/LOCAL_RUN_TH.md) for the exact environment variables, health checks, backup and security notes.

## Developer setup

Requires Node.js 20+ and npm 10+.

```bash
cp .env.example .env
npm install
npm run build
npm run typecheck
npm test
npm run dev:api
```

Run Artifact Hub separately with `npm run dev:artifact`. Apply `db/supabase/migrations/0001_init_cgn_core.sql` to your Supabase project before using database-backed AI Center endpoints.

## Architecture

- `apps/cgn-ai-center`: Fastify API gateway, authentication boundary, job dispatch and artifact registry routes.
- `apps/artifact-hub`: Express API/UI, PostgreSQL-backed artifact catalog, version history and role-gated operations.
- `packages/shared-types`: shared Zod contracts.
- `packages/worker-runtime`: signed worker callback helper.
- `workers/*`: worker adapters for CGNFlow, CGNMeta, CGNReel and Feline Universe.
- `workflows/n8n`: starter workflow definitions.

## Current implementation boundary

This branch hardens the workspace build order, dependency declarations, Docker deployment, Artifact Hub startup and secret handling. It does **not** claim that every product feature is complete. Worker packages are adapters, not bundled AI inference engines. Real LLM/video providers, Shopee Affiliate API, social publishing, Drive and mobile/desktop integrations require provider credentials, approved account permissions and additional implementation. The Supabase schema and n8n workflows must be applied/imported and configured before end-to-end jobs can run.

Do not expose service-role keys, JWT secrets or provider credentials in browser code or commit them to Git. Local Docker deployment does not provide free 24/7 cloud hosting.
