import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { pool, initDb } from "./db.js";

const required = ["DATABASE_URL", "JWT_SECRET", "ADMIN_EMAIL", "ADMIN_PASSWORD"] as const;
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}
if ((process.env.JWT_SECRET ?? "").length < 32) {
  throw new Error("JWT_SECRET must contain at least 32 characters");
}
if ((process.env.ADMIN_PASSWORD ?? "").length < 12) {
  throw new Error("ADMIN_PASSWORD must contain at least 12 characters");
}
if (!process.env.N8N_WEBHOOK_SECRET || process.env.N8N_WEBHOOK_SECRET.length < 32) {
  throw new Error("N8N_WEBHOOK_SECRET must contain at least 32 characters");
}

const app = express();
const allowedOrigins = (process.env.CORS_ORIGIN ?? "").split(",").map((value) => value.trim()).filter(Boolean);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : false }));
app.use(express.json({ limit: "2mb" }));

type AuthReq = Request & { user?: { id: string; role: string; email: string } };
const secret = process.env.JWT_SECRET!;

function auth(req: AuthReq, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  try {
    req.user = jwt.verify(header.slice(7), secret) as AuthReq["user"];
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

function roles(...allowed: string[]) {
  return (req: AuthReq, res: Response, next: NextFunction): void => {
    if (!req.user || !allowed.includes(req.user.role)) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }
    next();
  };
}

async function log(user: string | undefined, action: string, type?: string, id?: string, details: Record<string, unknown> = {}) {
  await pool.query(
    "INSERT INTO activity_logs(user_id,action,entity_type,entity_id,details) VALUES($1,$2,$3,$4,$5)",
    [user ?? null, action, type ?? null, id ?? null, details]
  );
}

const schema = z.object({
  name: z.string().min(1).max(160),
  slug: z.string().min(1).max(180).regex(/^[a-z0-9-]+$/),
  type: z.enum(["agent", "skill", "prompt", "workflow", "model", "tool", "knowledge", "template", "output", "shared"]),
  description: z.string().max(5000).optional(),
  content: z.record(z.string(), z.unknown()).optional(),
  tags: z.array(z.string().max(80)).max(50).optional(),
  status: z.enum(["draft", "ready", "active", "archived"]).optional()
});

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, service: "CGNForce AI FinallyCore", database: "ok", version: "0.2.0" });
  } catch {
    res.status(503).json({ ok: false, service: "CGNForce AI FinallyCore", database: "unavailable" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const parsed = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid login data" });
  const result = await pool.query("SELECT * FROM users WHERE email=$1", [parsed.data.email]);
  if (!result.rowCount || !(await bcrypt.compare(parsed.data.password, result.rows[0].password_hash))) {
    return res.status(401).json({ error: "Email or password incorrect" });
  }
  const user = result.rows[0];
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, secret, { expiresIn: "12h" });
  return res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
});

app.get("/api/me", auth, (req: AuthReq, res) => res.json({ user: req.user }));

app.get("/api/artifacts", auth, async (req: AuthReq, res) => {
  const parsed = z.object({
    type: z.string().optional(),
    q: z.string().max(200).optional(),
    status: z.enum(["draft", "ready", "active", "archived"]).optional(),
    limit: z.coerce.number().int().min(1).max(250).default(100),
    offset: z.coerce.number().int().min(0).max(100000).default(0)
  }).safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { type, q, status, limit, offset } = parsed.data;
  const values: unknown[] = [];
  let where = " WHERE 1=1";
  if (type) { values.push(type); where += ` AND type=$${values.length}`; }
  if (status) { values.push(status); where += ` AND status=$${values.length}`; }
  if (q) { values.push(`%${q}%`); where += ` AND (name ILIKE $${values.length} OR description ILIKE $${values.length} OR slug ILIKE $${values.length})`; }
  values.push(limit, offset);
  const result = await pool.query(`SELECT * FROM artifacts ${where} ORDER BY updated_at DESC LIMIT $${values.length - 1} OFFSET $${values.length}`, values);
  return res.json({ items: result.rows });
});

app.post("/api/artifacts", auth, roles("owner", "admin", "editor"), async (req: AuthReq, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const artifact = parsed.data;
    const result = await pool.query(
      "INSERT INTO artifacts(name,slug,type,description,content,tags,status,owner_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",
      [artifact.name, artifact.slug, artifact.type, artifact.description ?? "", artifact.content ?? {}, artifact.tags ?? [], artifact.status ?? "draft", req.user!.id]
    );
    await pool.query("INSERT INTO artifact_versions(artifact_id,version,snapshot,created_by) VALUES($1,1,$2,$3)", [result.rows[0].id, result.rows[0], req.user!.id]);
    await log(req.user!.id, "artifact.created", "artifact", result.rows[0].id);
    return res.status(201).json(result.rows[0]);
  } catch (error) {
    const code = (error as { code?: string }).code;
    return res.status(code === "23505" ? 409 : 500).json({ error: code === "23505" ? "Slug already exists" : "Could not create artifact" });
  }
});

app.get("/api/artifacts/:id", auth, async (req, res) => {
  const result = await pool.query("SELECT * FROM artifacts WHERE id=$1", [String(req.params.id)]);
  if (!result.rowCount) return res.status(404).json({ error: "Not found" });
  return res.json(result.rows[0]);
});

app.put("/api/artifacts/:id", auth, roles("owner", "admin", "editor"), async (req: AuthReq, res) => {
  const parsed = schema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const old = await pool.query("SELECT * FROM artifacts WHERE id=$1", [String(req.params.id)]);
  if (!old.rowCount) return res.status(404).json({ error: "Not found" });
  const artifact = { ...old.rows[0], ...parsed.data };
  const version = old.rows[0].version + 1;
  const result = await pool.query(
    "UPDATE artifacts SET name=$1,slug=$2,type=$3,description=$4,content=$5,tags=$6,status=$7,version=$8,updated_at=now() WHERE id=$9 RETURNING *",
    [artifact.name, artifact.slug, artifact.type, artifact.description, artifact.content, artifact.tags, artifact.status, version, String(req.params.id)]
  );
  await pool.query("INSERT INTO artifact_versions(artifact_id,version,snapshot,created_by) VALUES($1,$2,$3,$4)", [String(req.params.id), version, result.rows[0], req.user!.id]);
  await log(req.user!.id, "artifact.updated", "artifact", String(req.params.id), { version });
  return res.json(result.rows[0]);
});

app.delete("/api/artifacts/:id", auth, roles("owner", "admin"), async (req: AuthReq, res) => {
  const result = await pool.query("DELETE FROM artifacts WHERE id=$1", [String(req.params.id)]);
  if (!result.rowCount) return res.status(404).json({ error: "Not found" });
  await log(req.user!.id, "artifact.deleted", "artifact", String(req.params.id));
  return res.status(204).end();
});

app.get("/api/artifacts/:id/versions", auth, async (req, res) => {
  const result = await pool.query("SELECT id,version,created_by,created_at,snapshot FROM artifact_versions WHERE artifact_id=$1 ORDER BY version DESC", [String(req.params.id)]);
  return res.json({ items: result.rows });
});

app.get("/api/activity", auth, roles("owner", "admin"), async (_req, res) => {
  const result = await pool.query("SELECT l.*,u.email FROM activity_logs l LEFT JOIN users u ON u.id=l.user_id ORDER BY l.created_at DESC LIMIT 200");
  return res.json({ items: result.rows });
});

app.get("/api/n8n/catalog", auth, async (_req, res) => {
  const result = await pool.query("SELECT id,name,slug,type,description,content,version,status,updated_at FROM artifacts WHERE status IN ('ready','active') ORDER BY type,name");
  return res.json({ items: result.rows });
});

app.post("/api/n8n/events", async (req, res) => {
  if (req.header("x-cgn-webhook-secret") !== process.env.N8N_WEBHOOK_SECRET) {
    return res.status(401).json({ error: "Invalid webhook secret" });
  }
  const body = z.object({ event: z.string().min(1).max(100), payload: z.record(z.string(), z.unknown()).optional() }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: body.error.flatten() });
  await pool.query("INSERT INTO activity_logs(action,entity_type,details) VALUES($1,'n8n',$2)", [`n8n.${body.data.event}`, body.data.payload ?? {}]);
  return res.status(202).json({ accepted: true, event: body.data.event });
});

app.post("/api/n8n/dispatch", auth, roles("owner", "admin", "editor"), async (req: AuthReq, res) => {
  const url = process.env.N8N_WEBHOOK_URL;
  if (!url) return res.status(503).json({ error: "N8N_WEBHOOK_URL is not configured" });
  const body = { source: "cgn-artifact-hub", event: "artifact.dispatch", requestedBy: req.user, payload: req.body };
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-cgn-webhook-secret": process.env.N8N_WEBHOOK_SECRET! },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000)
    });
    const responseText = await response.text();
    await log(req.user!.id, "n8n.dispatched", "workflow", undefined, { status: response.status });
    return res.status(response.ok ? 202 : 502).json({ accepted: response.ok, status: response.status, response: responseText.slice(0, 2000) });
  } catch {
    return res.status(502).json({ error: "Could not reach n8n webhook" });
  }
});

app.get("/", (_req, res) => res.type("html").send(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>CGNForce AI FinallyCore — Artifact Hub</title><style>*{box-sizing:border-box}body{margin:0;background:#090611;color:#f8eaff;font:14px Arial}header{padding:22px 28px;background:#160d21;border-bottom:1px solid #71367c;display:flex;justify-content:space-between;align-items:center}h1{margin:0;color:#f4a5f4;letter-spacing:2px}small{color:#c58bce}.layout{display:grid;grid-template-columns:230px 1fr 230px;min-height:calc(100vh - 75px)}aside,main{padding:22px}aside{background:#100b19;border-right:1px solid #45234d}aside.right{border:0;border-left:1px solid #45234d}.nav{display:block;padding:12px;color:#d9b9df;text-decoration:none;border-radius:8px;margin:4px 0}.nav:hover,.tile:hover{background:#32163d}.hero{padding:24px;border:1px solid #783b84;background:linear-gradient(120deg,#25102f,#100a19);border-radius:14px;margin-bottom:20px}.stats,.tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.stat,.tile{background:#170e23;border:1px solid #55305f;border-radius:12px;padding:16px}.stat b{font-size:28px;color:#f39af0}.tile h3{margin:8px 0;color:#f2c8f5}.tile p{color:#b99cbe}.pill{color:#81e3bd;font-size:11px}.muted{color:#a987af;font-size:12px}input{width:100%;padding:12px;background:#100b19;color:white;border:1px solid #684071;border-radius:8px;margin:14px 0}button{background:#8c3c98;color:white;border:0;border-radius:8px;padding:10px 14px;cursor:pointer}@media(max-width:850px){.layout{grid-template-columns:1fr}.layout aside{display:none}.stats,.tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}</style></head><body><header><div><h1>CGNForce AI FinallyCore</h1><small>CGNTeam · Artifact Hub v0.2.0</small></div><span class="pill">● SYSTEM READY</span></header><div class="layout"><aside><b>REPOSITORY</b><a class="nav">▣ Overview</a><a class="nav">◈ AI Agent Library</a><a class="nav">✧ Skills Library</a><a class="nav">▤ Prompt Library</a><a class="nav">⌘ Workflow Library</a><a class="nav">◉ Model Presets</a><a class="nav">⚙ Tool Library</a><a class="nav">▦ Knowledge Assets</a><a class="nav">▧ Templates</a><a class="nav">◫ Output Library</a><a class="nav">♧ Shared Artifacts</a></aside><main><div class="hero"><small>INDEPENDENT AI ASSET PLATFORM</small><h2>Artifact Hub</h2><p class="muted">One central repository for reusable AI capabilities, knowledge and workflows.</p><button onclick="document.getElementById('api').scrollIntoView()">API & n8n integration</button></div><div class="stats"><div class="stat"><small>ARTIFACT ROOMS</small><br><b>10</b></div><div class="stat"><small>API STATUS</small><br><b>CONNECTED WHEN CONFIGURED</b></div><div class="stat"><small>VERSION CONTROL</small><br><b>ON</b></div><div class="stat"><small>DATABASE</small><br><b>POSTGRES</b></div></div><h2>Artifact Rooms</h2><input id="search" placeholder="Search artifact rooms..." oninput="filterTiles()"><div class="tiles" id="tiles">${["AI Agent Library","Skills Library","Prompt Library","Workflow Library","Model Presets","Plugin & Tool Library","Knowledge Assets","Template Library","Output Library","Shared Artifacts"].map((x,i)=>`<div class="tile"><small>ROOM ${String(i+1).padStart(2,"0")}</small><h3>${x}</h3><p>Manage, version and share ${x.toLowerCase()}.</p><span class="pill">● MODULE READY</span></div>`).join("")}</div><h2 id="api">n8n Integration</h2><p class="muted">Authenticated REST API · webhook dispatch · event callback · catalog endpoint.</p><section class="tile" style="margin-top:18px"><small>GOOGLE LABS · CREATIVE WORKSPACE</small><h3>Play with Putty</h3><p>เปิดพื้นที่ทดลองสร้างและทำงานร่วมกันจาก Google Labs</p><a href="https://labs.google/playwithputty" target="_blank" rel="noopener noreferrer" style="color:#f2c8f5">เปิด Play with Putty ↗</a></section></main><aside class="right"><b>SYSTEM PANEL</b><p class="pill">● DATABASE SERVICE</p><p class="muted">PostgreSQL persistent storage</p><p class="pill">● VERSION CONTROL</p><p class="muted">Snapshot per artifact update</p><p class="pill">● N8N BRIDGE</p><p class="muted">Configure webhook URL and secret in .env</p><hr style="border-color:#45234d"><small>API ENDPOINTS</small><p class="muted">/api/auth/login<br>/api/artifacts<br>/api/n8n/catalog<br>/api/n8n/dispatch<br>/api/n8n/events</p></aside></div><script>function filterTiles(){let q=document.getElementById("search").value.toLowerCase();document.querySelectorAll(".tile").forEach(x=>x.style.display=x.innerText.toLowerCase().includes(q)?"block":"none")}</script></body></html>`));

const port = Number(process.env.ARTIFACT_PORT ?? 3001);
initDb().then(() => app.listen(port, "0.0.0.0", () => console.log(`CGN Artifact Hub listening on ${port}`))).catch((error: unknown) => {
  console.error("CGN Artifact Hub startup failed", error);
  process.exit(1);
});
