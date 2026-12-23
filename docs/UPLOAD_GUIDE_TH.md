# คู่มืออัปโหลดไฟล์และเชื่อมแต่ละระบบ CGN Ecosystem

## ภาพรวม: ไฟล์ชนิดใดอยู่ที่ไหน

| ระบบ | สิ่งที่เก็บ/อัปโหลด | วิธีนำเข้า |
|---|---|---|
| GitHub | source code, SQL migrations, OpenAPI, n8n JSON, docs | `git push` หรือ GitHub web |
| Supabase Database | schema, seed และข้อมูล registry | SQL Editor หรือ Supabase CLI |
| Supabase Storage | ภาพ, เสียง, วิดีโอ, character sheets และไฟล์ผลลัพธ์ | Storage bucket / API; บันทึก URL และ SHA-256 ใน Artifact Hub |
| n8n | workflow JSON และ credentials ของ node | Import from File แล้วตั้งค่า credentials |
| Base44 | UI และ API contract | สร้าง app แล้ว import OpenAPI; ใช้ JWT เรียก API |
| Google Drive / Sheets | เอกสาร, ไฟล์งาน และ spreadsheet ปฏิบัติการ | Drive web; เชื่อม OAuth ผ่าน n8n |
| Workers | โค้ดประมวลผล asynchronous | เก็บโค้ดใน GitHub แล้ว deploy ไปยัง worker host |

ไฟล์จาก repository นี้ไม่ได้อัปโหลดอัตโนมัติไปยัง Supabase, n8n, Base44 หรือ
Drive การเชื่อมบัญชีและ deployment ต้องทำในบัญชีบริการนั้น ๆ โดยเจ้าของบัญชี

## 1. GitHub — อัปโหลดโค้ดและตั้งค่า CI

### ส่งไฟล์จากเครื่องขึ้น repository

```bash
git clone https://github.com/MasterofCGN/cgn-ecosystem.git
cd cgn-ecosystem
# คัดลอก/แก้ไฟล์ให้อยู่ในโฟลเดอร์ที่ตรงกับโครงสร้าง repo
git add .
git commit -m "Describe the change"
git push origin main
```

ใช้ branch แยกและ Pull Request เมื่อแก้ไขงานที่ต้อง review แทนการ push เข้า
`main` โดยตรง

### อัปโหลดผ่าน GitHub.com

เปิด repository → **Add file → Upload files** → ลากไฟล์เข้า → กำหนด
commit message → เลือก branch/สร้าง branch → **Commit changes**. GitHub web
รองรับการอัปโหลดไฟล์; หากเป็นโฟลเดอร์ซ้อนหลายชั้น แนะนำ Git CLI หรือ GitHub
Desktop เพื่อรักษาโครงสร้างให้ถูกต้อง

### ตั้งค่า secrets สำหรับ CI หรือ deployment

เปิด repository → **Settings → Secrets and variables → Actions → New
repository secret**. เพิ่มเฉพาะ secret ที่ workflow ใช้จริง เช่น credentials
สำหรับ deploy; ห้าม commit `.env` หรือใส่ secret ใน `apps/control-panel`.
`.env.example` เป็น template สำหรับชื่อตัวแปรเท่านั้น

## 2. Supabase — รัน migration และ seed

1. สร้าง/เลือก Supabase project แล้วเปิด **SQL Editor → New query**.
2. เปิดไฟล์ `db/supabase/migrations/0001_init_cgn_core.sql` ใน GitHub
   repository, คัดลอกเนื้อหาทั้งไฟล์ แล้ว Run ใน SQL Editor เพียงครั้งเดียว
   (ถ้ามี migration runner ให้ใช้ runner แทนการรันซ้ำเอง).
3. เปิด query ใหม่ คัดลอก `db/supabase/seed.sql` แล้ว Run เพื่อเพิ่ม project
   registry.
4. เปิด **Table Editor** ตรวจสอบตาราง `projects`, `artifacts`, `jobs`,
   `schedules` และ `audit_logs`; ตรวจสอบ `projects` มี 9 รายการ.
5. เปิด **Authentication → Users** แล้วสร้าง/เชิญ user สำหรับ operator.
   Dashboard ใช้ user access token; อย่าใช้ `service_role` key เป็น token
   ใน browser.
6. เปิด **Storage → New bucket** และสร้าง bucket สำหรับ asset เช่น
   `cgn-artifacts`. เลือก public/private ให้เหมาะกับข้อมูล; ค่าเริ่มต้นที่
   ปลอดภัยคือ private และใช้ signed URL หรือ service ที่มี authorization.
7. เปิด bucket → **Upload files** เพื่ออัปโหลดไฟล์สื่อ. ใช้ path ที่มี
   project/asset key เช่น `feline/baemoo/sheet-v1.png`.
8. คำนวณ SHA-256 ของไฟล์ แล้วส่ง metadata, storage URL, artifact type และ
   project ID ไปลงทะเบียนผ่าน `POST /api/v1/artifacts`. Dashboard ตอนนี้ค้นหา
   artifacts และแสดง URL; การ upload binary ผ่านหน้าเว็บยังไม่เปิดไว้.

ตัวอย่าง hash:

```bash
sha256sum character-sheet.png
```

เก็บ `SUPABASE_URL` และ `SUPABASE_SERVICE_ROLE_KEY` เฉพาะ secret manager/
backend `.env`; key ดังกล่าวไม่ใช่ user access token.

## 3. n8n — import workflow

1. เข้า n8n → **Overview → Add workflow → ⋯ → Import from File** (หรือ
   **Import from URL**) แล้วเลือก
   `workflows/n8n/cgn-job-loop.json` ที่ดาวน์โหลดจาก GitHub.
2. ตรวจสอบ Webhook node `Receive queued job`; path คือ `cgn-job`. ตั้ง
   `N8N_WEBHOOK_URL` ของ API ให้ชี้ webhook production URL ที่ใช้งานจริง.
3. ตั้งค่า worker URL เป็น n8n credential หรือ environment variable ฝั่ง
   server เช่น `CGN_WORKER_WEBHOOK_URL`; ห้ามใส่ token จริงใน workflow export.
4. เพิ่มการคำนวณ HMAC-SHA256 สำหรับ body ที่จะส่งไป worker โดยใช้ secret
   จาก credentials/secret store. ลายเซ็นต้องคำนวณใหม่จาก **body เดียวกัน
   ทุก byte**; อย่าใช้ signature คงที่หรือ commit secret ใน JSON.
5. Worker ต้องส่ง `POST /api/v1/webhooks/job-callback` พร้อม header
   `X-CGN-Signature` ที่คำนวณจาก callback JSON body ด้วย `CGN_WEBHOOK_SECRET`.
6. กด **Test workflow** ด้วย payload ทดสอบก่อน จากนั้นตั้งค่า error handling,
   retries และ notification node (เช่น LINE) ด้วย credential ของ n8n.
   ตรวจสอบปลายทาง/สิทธิ์ก่อนเปิด workflow เป็น Active.

JSON นี้เป็น starter flow สำหรับ dispatch เท่านั้น; endpoint worker จริง,
signature node และ LINE node ต้องตั้งตาม worker/บัญชีที่นำไปใช้.

## 4. Base44 — ผูก control UI กับ API

1. สร้าง app ใน Base44 แล้วตั้งชื่อ เช่น `CGN Command Deck`.
2. ดาวน์โหลด `apps/base44-specs/openapi.yaml` จาก GitHub; ใน Base44 เปิด
   API/Integrations และ import OpenAPI 3.1 file (ถ้า workspace ไม่มี
   OpenAPI import ให้เพิ่ม endpoint ตามไฟล์ contract ด้วยตนเอง).
3. ตั้ง server URL เป็น URL HTTPS ของ CGN AI Center ที่ deploy แล้ว
   (local dev ใช้ `http://localhost:3000` เฉพาะเครื่องเดียวกัน).
4. สร้าง user ใน Supabase Auth. ให้ operator sign in แล้วส่ง Supabase
   access token เป็น `Authorization: Bearer <user_access_token>`.
5. เก็บ token ผ่าน Base44 auth/session secret mechanism; ห้ามใช้
   `SUPABASE_SERVICE_ROLE_KEY` ใน client. Configure API URL และ auth flow
   ใน preview ก่อน publish.
6. ใช endpoints `GET /health`, `GET /api/v1/projects`,
   `GET/POST /api/v1/jobs`, `GET/POST /api/v1/artifacts`. `POST /jobs`
   ต้องรับ HTTP 202 และ job ID, UI ควร poll `GET /jobs/{id}`.

OpenAPI file เป็น contract; Base44 UI app, hosting และ login flow ยังต้อง
publish/configure แยก.

## 5. Google Drive และ Google Sheets

1. สร้างโฟลเดอร์ Drive สำหรับ CGN โดยแบ่งโฟลเดอร์ เช่น `input`,
   `approved`, `rendered`, `archive`; หลีกเลี่ยงการแชร์ไฟล์สาธารณะถ้าไม่จำเป็น.
2. เข้า Drive → **New → File upload / Folder upload** แล้วเลือกไฟล์. สำหรับ
   Sheets สร้าง spreadsheet หรืออัปโหลด `.xlsx` แล้วเปิดด้วย Google Sheets.
3. หากต้องการ sync ผ่าน n8n ให้เพิ่ม Google Drive/Google Sheets node แล้วกด
   **Create new credential / Sign in with Google**. เลือกบัญชี/สิทธิ์ที่
   เหมาะสม, ทดสอบ read/write ด้วยโฟลเดอร์หรือ sheet ทดสอบก่อน.
4. ใส่ file ID, spreadsheet ID, sheet/tab name และช่วงข้อมูลใน node; ใช้
   environment variables/credentials สำหรับ IDs/config ที่เปลี่ยนตาม
   deployment. อย่าใส่ OAuth refresh token ใน workflow JSON.
5. ใน Sheet ใช้ column headers คงที่และระบุ timezone/format ให้ชัดเจน.
   ป้องกันการ sync ซ้ำด้วย record ID หรือ idempotency key.

Google Drive/Sheets เป็น operational bridge ตามสเปก แต่ยังไม่มี Google OAuth
connector หรือ Drive upload endpoint ใน repository นี้; ต้องกำหนด n8n workflow
และ Google credentials ก่อน.

## 6. Worker templates และการ deploy

โค้ดตั้งต้นอยู่ใน `workers/cgnflow-auto-gen`,
`workers/cgnmeta-auto-bot`, `workers/cgnreel-auto-bot` และ
`workers/feline-universe`; callback helper อยู่ใน
`packages/worker-runtime`.

1. push source ไป GitHub ตามขั้นตอนแรก.
2. เลือก worker host/runtime ที่องค์กรอนุมัติ แล้วสร้าง service จาก folder
   หรือ Dockerfile ของ worker. ตั้ง Node.js 20+ และติดตั้ง workspace ด้วย
   `npm ci`; build ด้วย `npm run build`.
3. ตั้ง `CGN_WEBHOOK_SECRET` และ provider keys ใน secret manager ของ worker
   เท่านั้น พร้อม callback URL ของ AI Center.
4. เติม implementation จริงใน processor ของแต่ละ worker (render,
   publish, image generation ฯลฯ); template ปัจจุบันเป็น callback scaffold
   ไม่ได้เชื่อม provider หรือรับงานจาก queue เอง.
5. ทดสอบ job ด้วย project ทดสอบและ idempotency key ใหม่ ตรวจ callback,
   audit log และ output artifact ก่อนเปิดใช้งาน schedule.

ยังไม่มี worker host, queue consumer, provider keys หรือ production
deployment ถูกสร้าง/เชื่อมให้อัตโนมัติ.

## 7. เปิด Command Deck

- Local: `npm ci` → `npm run build` → ตั้ง `.env` จาก `.env.example` →
  `npm run dev:api` → เปิด `http://localhost:3000`.
- Docker: สร้าง `.env` ที่มี secrets จริง → `docker compose up --build` →
  เปิด port 3000.
- ใส่ Supabase user access token ผ่าน **ตั้งค่า Access Token**; token ถูกเก็บ
  ใน `sessionStorage` ของ tab ปัจจุบันและลบได้จากปุ่ม **ล้าง Token**.
- ก่อนให้ผู้ใช้ภายนอกเข้าถึง ให้ deploy ผ่าน HTTPS, ตั้ง auth/RLS, ตรวจสอบ
  policies, ใช้ secret manager และทดสอบ CORS/network boundary. ห้ามเปิด
  database service-role key ให้ browser.
