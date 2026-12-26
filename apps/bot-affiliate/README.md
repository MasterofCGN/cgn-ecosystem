# CGN Bot Affiliate

Standalone Windows desktop + cloud worker module for the CGN Ecosystem.

- Module ID: `cgn.bot-affiliate`
- Package version: `1.0.1`
- Runtime target: Tauri 2 + React, FastAPI, PostgreSQL, Redis/RQ, APScheduler, Docker Compose

## Integration status

This branch currently contains the Artifact Hub module manifest and integration handoff. The complete source package is being prepared for repository upload; **this directory is not yet an installable source checkout**.

## Planned runtime scope

- Account registration/login with JWT
- Product and campaign catalog
- Content draft generation and approval gate
- Scheduled queue, worker and scheduler processes
- Docker Compose with automatic database migrations
- Windows PowerShell setup script
- GitHub Actions backend checks and Windows installer build

## Activation boundary

Live Shopee/affiliate discovery, deeplink generation, social publishing, AI-provider generation and real sales reporting require approved provider access, official API/OAuth credentials, and provider-specific adapters. The publisher must remain fail-closed until those adapters are configured. A source-code push does not deploy a cloud server or guarantee 24/7 uptime.

## Secrets

Never commit `.env`, API keys, OAuth secrets, database passwords, or JWT secrets. Use server-side environment variables or a secret manager.
