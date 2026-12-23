insert into public.projects (slug, name, status)
values
  ('cgn-ai-center', 'CGN AI Center', 'active'),
  ('artifact-hub', 'Artifact Hub', 'active'),
  ('cgnflow-auto-gen', 'CGN Flow Auto Gen', 'active'),
  ('cgnmeta-auto-bot', 'CGN Meta Auto Bot', 'active'),
  ('cgnreel-auto-bot', 'CGN Reel Auto Bot', 'active'),
  ('feline-universe', 'Feline Universe', 'active'),
  ('media-qc-checker', 'Media QC Checker', 'active'),
  ('publish-telemetry', 'Publish Telemetry', 'active'),
  ('grooming-bridge', 'Grooming Bridge', 'active')
on conflict (slug) do update
set name = excluded.name,
    updated_at = now();
