create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  status text not null default 'active'
    check (status in ('active', 'paused', 'archived')),
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.artifacts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  artifact_type text not null
    check (artifact_type in ('character_sheet', 'prompt', 'palette', 'script', 'audio', 'video', 'image', 'manifest')),
  key text not null,
  version integer not null default 1 check (version > 0),
  sha256 text not null check (sha256 ~ '^[A-Fa-f0-9]{64}$'),
  storage_url text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, key, version)
);

create index if not exists artifacts_project_key_idx
  on public.artifacts (project_id, key, version desc);
create index if not exists artifacts_metadata_idx
  on public.artifacts using gin (metadata);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  job_type text not null,
  idempotency_key text not null unique,
  status text not null default 'queued'
    check (status in ('queued', 'running', 'succeeded', 'failed', 'dead_letter')),
  payload jsonb not null default '{}'::jsonb,
  result jsonb,
  error_message text,
  retry_count integer not null default 0 check (retry_count >= 0),
  callback_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists jobs_project_status_created_idx
  on public.jobs (project_id, status, created_at desc);

create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  platform text not null check (platform in ('tiktok', 'reels', 'shorts', 'facebook', 'line')),
  cron_expr text not null,
  next_run_at timestamptz,
  is_enabled boolean not null default true,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists schedules_enabled_run_idx
  on public.schedules (next_run_at) where is_enabled;

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  actor text not null check (actor in ('base44', 'n8n', 'worker', 'system')),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_project_created_idx
  on public.audit_logs (project_id, created_at desc);

do $$
declare
  table_name text;
begin
  foreach table_name in array array['projects', 'artifacts', 'jobs', 'schedules', 'audit_logs']
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    if table_name <> 'audit_logs' then
      execute format(
        'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
        table_name
      );
    end if;
  end loop;
end $$;

-- No client-facing policies are granted by default. Server-side access uses the
-- Supabase service role after validating the caller's JWT at the API boundary.
