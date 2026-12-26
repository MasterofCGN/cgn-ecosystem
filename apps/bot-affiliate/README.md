# CGN Bot Affiliate

Standalone Windows desktop + cloud worker module for the CGN Ecosystem.

- Module ID: `cgn.bot-affiliate`
- Package version: `1.0.1`
- Source archive: `source-package.tar.gz` (complete source package)
- Runtime: Tauri 2 + React, FastAPI, PostgreSQL, Redis/RQ, APScheduler, Docker Compose

## Scope in this source release

- Account registration/login with JWT
- Product and campaign catalog
- Content draft generation and approval gate
- Scheduled queue, worker and scheduler processes
- Docker Compose with automatic database migrations
- Windows PowerShell setup script
- CI workflow for backend tests and Windows installer build

## Local setup

Extract the source archive, open PowerShell in its root, then run:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\setup-windows.ps1
```

To also build the Windows MSI/NSIS installer:

```powershell
.\scripts\setup-windows.ps1 -BuildDesktop
```

## Activation boundary

The package intentionally does not claim live Shopee/social publishing or real sales reporting. Those require approved provider access, official API/OAuth credentials, and provider-specific adapters. The publisher remains fail-closed until such an adapter is configured. Cloud deployment and 24/7 uptime are not included by a source push; Always Free compute has no uptime SLA.

## Secrets

Never commit `.env`, API keys, OAuth secrets, database passwords, or JWT secrets. Use server-side environment variables or a secret manager.
