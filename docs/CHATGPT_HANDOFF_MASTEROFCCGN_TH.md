# CGN Ecosystem — ChatGPT Handoff Brief (MasterofCGN)

Updated: 2026-12-26 (Asia/Bangkok)

## Purpose

This document transfers the project context and current engineering state from the development conversation into the MasterofCGN ChatGPT workspace. Continue development from the GitHub repository; do not treat this document as proof that every feature is complete.

## Repository and branches

- Repository: https://github.com/MasterofCGN/cgn-ecosystem
- Development branch: `cgn/fullsystem-hardening`
- Protected baseline / original branch: `main`
- Backup branch: `backup/main-before-fullsystem-20261226`
- Work so far was committed to the development branch. The main branch was not overwritten.
- Latest known development branch commit at handoff: `db1a19d90c7efbdf0ada86958913008b6ba90d29`
- Verify the current branch head and GitHub Actions status before making further changes.

## User's overall goal

Build CGN Ecosystem as a modular, installable, usable AI automation platform. The user prefers free/open-source components and wants API/account secrets to remain as user-entered setup steps. Do not claim production readiness without running the actual integration and end-to-end tests.

## Current product scope

1. **CGN AI Center / Core**
   - Multi-provider gateway (OpenAI, Google Gemini, Anthropic, DeepSeek and compatible providers).
   - Task orchestration, model/provider routing, authentication, roles, queues, usage/quota controls and shared data contracts.
2. **CGN Artifact Hub**
   - Catalog and management of apps, agents, skills, plugins, workflows and knowledge.
   - Install/enable/disable/update/uninstall only where a real runtime and compatibility checks exist.
3. **CGNMeta / Affiliate Bot**
   - Shopee affiliate workflow: product discovery, product ranking, previews, link management, scheduling, analytics and publishing adapters.
   - Respect official API permissions, platform terms and account approval. Never bypass access controls or scrape restricted endpoints.
4. **CGNReel / CGNFlow / Vertical Film**
   - Script/scene/shot pipeline, character/series continuity records, generation adapters, voice/audio, FFmpeg assembly, queue/worker execution and recovery.
   - Do not imply video generation is implemented merely because worker package templates exist.
5. **Feline Universe Studio**
   - Shot-based cat-film production, audio and automatic assembly using real configured providers.
6. **MultiPhone Manager**
   - Resource-aware Android instance management and independent app/account profiles. Do not bypass Google login, 2FA or platform protections.
7. **System Monitor / Agent Manager**
   - Job/worker/agent telemetry, queue state, retries, quota, logs, permissions, provider selection and runtime settings.
8. **Deployment**
   - Windows local Docker setup first; cloud deployment is a separate task. Do not promise free 24/7 hosting.

## Changes already made on development branch

- Added/updated Artifact Hub workspace package dependency declarations and scripts.
- Updated AI Center Dockerfile to build from the monorepo workspace.
- Added Thai local deployment guide: `docs/LOCAL_RUN_TH.md`.
- Updated root README with setup instructions and explicit implementation boundaries.
- Added a local n8n webhook URL to the environment template.
- Removed an empty/invalid GitHub Actions workflow file (`.github/workflows/main.yml`); CI is defined in `.github/workflows/ci.yml`.
- Extended CI to run install, build, typecheck, tests, Docker Compose config validation and Docker image build.
- Added Windows PowerShell installer: `scripts/install-windows.ps1`.
- Installer creates local secrets when unset and starts Docker Compose; user must keep `.env` private and supply real Supabase credentials.

## Current Windows installation issue

The user successfully:
- Cloned the repository.
- Changed directory into `cgn-ecosystem`.
- Checked out `cgn/fullsystem-hardening`.
- Executed `powershell -ExecutionPolicy Bypass -File .\\scripts\\install-windows.ps1`.

The installer stopped because Docker CLI could not connect to the Docker Desktop engine. The visible error referenced the Docker Desktop Windows named pipe:
`//./pipe/dockerDesktopLinuxEngine` and `The system cannot find the file specified`.

Next troubleshooting:
1. Confirm Docker Desktop is installed and launched.
2. Wait for Docker Engine to report running.
3. In PowerShell run `docker version`; both Client and Server sections should appear.
4. If Server is missing, inspect Docker Desktop startup, WSL2 integration and Linux container engine status. Do not rerun the installer until `docker version` shows the Server section.
5. Then run:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\\scripts\\install-windows.ps1
   ```
6. If it still fails, capture `docker version`, `docker info` and Docker Desktop status.

The user’s known machine may be constrained: Windows 10 64-bit, Intel Core i7-3537U, 8 GB RAM, GeForce GT 730M 2 GB. Start with a minimal service set; do not run Android emulators or video-render workers concurrently on this machine.

## Validation status — be precise

- GitHub Actions was triggered for changes on `cgn/fullsystem-hardening`.
- Some earlier runs were still in progress when the conversation handed off. Do not report the latest commit as fully green without checking the run for the latest branch SHA.
- No local Windows Docker installation has yet completed successfully.
- Do not claim that the complete app ecosystem, provider integrations, Shopee API, video generation, Android multi-instance or cloud deployment are production-ready.

## Immediate engineering priorities

1. Check the latest GitHub Actions run for the current branch SHA and fix all build/typecheck/test/Docker failures.
2. Review Docker Compose service definitions and verify every container health check and dependency.
3. Verify Artifact Hub authentication, owner bootstrap, PostgreSQL migrations, RBAC and API routes end-to-end.
4. Verify AI Center Supabase connectivity and provider adapter contracts using mocked tests first; never commit real credentials.
5. Implement actual worker execution and bounded retries/quotas; clearly distinguish adapters from real inference/generation.
6. Add integration tests and a documented backup/restore path.
7. Only then prepare a tagged release and merge to `main` after review.

## Operating rules

- Work on `cgn/fullsystem-hardening`; preserve `main` as the stable baseline.
- Make incremental commits with clear messages.
- Read the current file and SHA before updating it.
- Run CI after each meaningful change and inspect logs for failures.
- Never store API keys, passwords, OAuth tokens or service-role keys in Git.
- Ask the user only for external credentials, account approvals or actions that only the account owner can perform.
- Be transparent about incomplete features, costs, free-tier limitations and test coverage.

## Prompt to continue in MasterofCGN ChatGPT

You are continuing development of CGN Ecosystem. Read this handoff file and inspect the current GitHub repository state before changing anything. Continue on branch `cgn/fullsystem-hardening`, preserve `main`, verify the latest GitHub Actions run, fix real build/runtime issues first, and then implement the remaining modules incrementally with tests. Do not claim features are complete unless implemented and validated. The immediate user-side blocker is Docker Desktop engine startup on Windows; the user already cloned the repo and checked out the development branch.
