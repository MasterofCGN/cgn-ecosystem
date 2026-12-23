import type { SupabaseClient } from "@supabase/supabase-js";
import type { Artifact } from "@cgn/shared-types";

export interface ArtifactFilters {
  projectId?: string;
  key?: string;
  metadata?: Record<string, unknown>;
  limit: number;
}

export async function searchArtifacts(
  supabase: SupabaseClient,
  filters: ArtifactFilters
) {
  let query = supabase
    .from("artifacts")
    .select("id,project_id,artifact_type,key,version,sha256,storage_url,metadata,created_at,updated_at")
    .order("version", { ascending: false })
    .limit(filters.limit);
  if (filters.projectId) query = query.eq("project_id", filters.projectId);
  if (filters.key) query = query.eq("key", filters.key);
  if (filters.metadata) query = query.contains("metadata", filters.metadata);
  return query;
}

export async function registerArtifact(
  supabase: SupabaseClient,
  artifact: Artifact
) {
  const { data: latest, error: versionError } = await supabase
    .from("artifacts")
    .select("version")
    .eq("project_id", artifact.project_id)
    .eq("key", artifact.key)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (versionError) return { data: null, error: versionError };

  return supabase
    .from("artifacts")
    .insert({
      project_id: artifact.project_id,
      artifact_type: artifact.artifact_type,
      key: artifact.key,
      version: (latest?.version ?? 0) + 1,
      sha256: artifact.sha256,
      storage_url: artifact.storage_url,
      metadata: artifact.metadata
    })
    .select("id,project_id,artifact_type,key,version,sha256,storage_url,metadata,created_at")
    .single();
}
