# คู่มือติดตั้ง CGN Ecosystem (Local / Docker)

> สถานะ: deployment foundation บน branch `cgn/fullsystem-hardening`. ต้องตั้งค่า Supabase และ secrets ก่อนใช้งาน API จริง ส่วน AI providers, Shopee Affiliate และ social publishing ต้องใส่ credentials/สิทธิ์จากเจ้าของบัญชีเอง

## 1. สิ่งที่ต้องมี

- Windows 10/11 64-bit พร้อม Docker Desktop + WSL2 (หรือ Linux/macOS)
- Git
- Docker Compose v2
- อินเทอร์เน็ตสำหรับดาวน์โหลด images และ npm packages

เครื่อง RAM 8 GB ควรเริ่มจาก API + Artifact Hub + PostgreSQL + n8n เท่านั้น ไม่เปิด Android emulator หรือ video rendering workers พร้อมกันหลายตัว

## 2. ดาวน์โหลดและตั้งค่า

```bash
git clone https://github.com/MasterofCGN/cgn-ecosystem.git
cd cgn-ecosystem
git checkout cgn/fullsystem-hardening
cp .env.example .env
```

บน PowerShell ใช้ `Copy-Item .env.example .env` แทน `cp` ได้

แก้ค่าใน `.env` ทุกช่อง `CHANGE_ME` ให้เป็นค่าจริง:
- `ARTIFACT_DB_PASSWORD`: รหัส PostgreSQL สำหรับ Artifact Hub
- `ARTIFACT_JWT_SECRET`: secret สุ่มยาวอย่างน้อย 32 ตัวอักษร
- `ARTIFACT_ADMIN_EMAIL` และ `ARTIFACT_ADMIN_PASSWORD`: บัญชี Owner เริ่มต้น (รหัสผ่านอย่างน้อย 12 ตัวอักษร)
- `N8N_WEBHOOK_SECRET` และ `N8N_ENCRYPTION_KEY`: สุ่มแยกกัน ยาวอย่างน้อย 32 ตัวอักษร
- `N8N_BASIC_AUTH_USER/PASSWORD`: บัญชี n8n
- `SUPABASE_URL` และ `SUPABASE_SERVICE_ROLE_KEY`: Supabase project ของคุณ; ห้ามนำ service-role key ไปไว้ใน frontend

อย่าใช้ secrets ตัวอย่างใน production และอย่า commit ไฟล์ `.env`

## 3. เริ่มระบบ

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f artifact-hub cgn-ai-center
```

Endpoints:
- Artifact Hub UI: http://localhost:3001
- Artifact Hub health: http://localhost:3001/api/health
- CGN AI Center: http://localhost:3000
- CGN AI Center health: http://localhost:3000/health
- n8n: http://localhost:5678

Artifact Hub Owner ใช้อีเมล/รหัสผ่านจาก `.env` เข้าระบบผ่าน `POST /api/auth/login`. บัญชี Owner จะถูกสร้างตอนเริ่มระบบครั้งแรกเมื่อฐานข้อมูลยังไม่มีอีเมลนั้น

## 4. ตรวจสอบและหยุดระบบ

```bash
docker compose ps
docker compose logs --tail=200
docker compose down
```

ข้อมูล PostgreSQL และ n8n เก็บใน Docker volumes; `docker compose down -v` จะลบข้อมูลถาวร ห้ามใช้หากยังไม่ได้ backup

## 5. ข้อจำกัดที่ต้องทราบ

- CGN AI Center ต้องใช้ Supabase URL และ service-role key ที่ถูกต้อง รวมถึง migration `db/supabase/migrations/0001_init_cgn_core.sql` และ seed ตามต้องการ
- n8n workflow ต้อง import/activate และกำหนด webhook credentials ก่อนรับงานจริง
- Worker packages ใน repository ยังเป็น execution adapters; ไม่ได้รวม model inference, video generation, affiliate API approval หรือการ publish จริง
- Shopee Affiliate API, TikTok/Meta/YouTube publishing และ LLM providers ต้องมีบัญชี, API keys และ permissions ของผู้ใช้เอง
- GitHub Actions CI เป็นตัวตรวจ build/typecheck/test; ต้องดูผล run ล่าสุดก่อนถือว่า release ผ่าน
- Docker Compose นี้เป็น local/self-host deployment; ไม่ได้ให้บริการ cloud 24/7 ฟรีโดยอัตโนมัติ

## 6. ความปลอดภัย

- เก็บ secrets ใน `.env` หรือ secret manager เท่านั้น
- เปลี่ยนรหัส Owner หลัง login ครั้งแรก และจำกัดการเข้าถึงพอร์ตฐานข้อมูล
- ใช้ HTTPS/reverse proxy และจำกัด CORS origins ก่อนเปิดให้เข้าจากอินเทอร์เน็ต
- สำรอง Docker volumes และ Supabase ก่อน migration/upgrade
