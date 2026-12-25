import {Pool} from "pg";
import bcrypt from "bcryptjs";
export const pool = new Pool({connectionString:process.env.DATABASE_URL});
export async function initDb(){
 await pool.query(`
 CREATE TABLE IF NOT EXISTS users(id UUID PRIMARY KEY DEFAULT gen_random_uuid(),email TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'viewer',created_at TIMESTAMPTZ DEFAULT now());
 CREATE TABLE IF NOT EXISTS artifacts(id UUID PRIMARY KEY DEFAULT gen_random_uuid(),name TEXT NOT NULL,slug TEXT NOT NULL,type TEXT NOT NULL,description TEXT DEFAULT '',content JSONB DEFAULT '{}'::jsonb,tags TEXT[] DEFAULT '{}',status TEXT NOT NULL DEFAULT 'draft',version INTEGER NOT NULL DEFAULT 1,owner_id UUID REFERENCES users(id),created_at TIMESTAMPTZ DEFAULT now(),updated_at TIMESTAMPTZ DEFAULT now());
 CREATE INDEX IF NOT EXISTS artifacts_type_idx ON artifacts(type);
 CREATE INDEX IF NOT EXISTS artifacts_search_idx ON artifacts USING GIN(to_tsvector('simple',name || ' ' || coalesce(description,'')));
 CREATE TABLE IF NOT EXISTS artifact_versions(id BIGSERIAL PRIMARY KEY,artifact_id UUID REFERENCES artifacts(id) ON DELETE CASCADE,version INTEGER NOT NULL,snapshot JSONB NOT NULL,created_by UUID REFERENCES users(id),created_at TIMESTAMPTZ DEFAULT now());
 CREATE TABLE IF NOT EXISTS activity_logs(id BIGSERIAL PRIMARY KEY,user_id UUID REFERENCES users(id),action TEXT NOT NULL,entity_type TEXT,entity_id TEXT,details JSONB DEFAULT '{}'::jsonb,created_at TIMESTAMPTZ DEFAULT now());
 `);
 const email=process.env.ADMIN_EMAIL, password=process.env.ADMIN_PASSWORD;
 if(email&&password){
  const exists=await pool.query("SELECT id FROM users WHERE email=$1",[email]);
  if(!exists.rowCount){const hash=await bcrypt.hash(password,12);await pool.query("INSERT INTO users(email,password_hash,role) VALUES($1,$2,'owner')",[email,hash]);}
 }
}
