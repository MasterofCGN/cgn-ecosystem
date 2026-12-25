# CGNTeam Artifact Hub — Fullsystem Starter

แพลตฟอร์มคลัง Artifact แบบอิสระ ไม่รวม CGNMeta Auto Bot

## สิ่งที่มีในแพ็กเกจ
- CGNTeam UI ธีมดำ/ม่วง/ชมพู รองรับมือถือ
- ห้อง Artifact 10 ประเภท
- REST API สำหรับสร้าง อ่าน แก้ไข ลบ Artifact
- PostgreSQL, Version snapshots และ Activity logs
- JWT login และบทบาท owner/admin/editor/viewer
- n8n catalog, dispatch webhook และ event callback
- Docker Compose

## ติดตั้งบนเครื่องที่มี Docker
1. แตก ZIP
2. คัดลอก `.env.example` เป็น `.env`
3. แก้ `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` และ `DB_PASSWORD` ให้เป็นค่าของคุณ
4. ถ้าจะเชื่อม n8n ให้กำหนด `N8N_WEBHOOK_URL` และ `N8N_WEBHOOK_SECRET`
5. เปิด Terminal ในโฟลเดอร์โปรเจกต์ แล้วรัน `docker compose up -d --build`
6. เปิด `http://localhost:3000`

ตรวจสอบระบบ: `http://localhost:3000/api/health`

## API หลัก
- `POST /api/auth/login` — รับ JWT
- `GET /api/me` — ตรวจบัญชีผู้ใช้
- `GET /api/artifacts` — ค้นรายการ (`type`, `q`, `status`, `limit`, `offset`)
- `POST /api/artifacts` — สร้าง Artifact
- `GET /api/artifacts/:id` — ดู Artifact
- `PUT /api/artifacts/:id` — แก้ไขและสร้าง version ใหม่
- `DELETE /api/artifacts/:id` — ลบ (owner/admin)
- `GET /api/artifacts/:id/versions` — ประวัติเวอร์ชัน
- `GET /api/n8n/catalog` — รายการ Artifact ที่พร้อมใช้
- `POST /api/n8n/dispatch` — ส่ง payload ไปยัง n8n
- `POST /api/n8n/events` — รับ event จาก n8n
- `GET /api/activity` — Activity log (owner/admin)

ใส่ `Authorization: Bearer <token>` ใน API ที่ต้องล็อกอิน

## ตัวอย่างสร้าง Artifact
```json
{
  "name":"Research Skill",
  "slug":"research-skill",
  "type":"skill",
  "description":"Research and summarize trusted sources",
  "content":{"instructions":"...","inputs":["topic"],"outputs":["brief"]},
  "tags":["research","core"],
  "status":"ready"
}
```

## n8n workflow แบบพื้นฐาน
1. สร้าง Webhook node ใน n8n แล้วตั้ง method POST
2. นำ Production URL ไปใส่ `N8N_WEBHOOK_URL`
3. ตั้ง secret เดียวกันใน `.env` และตรวจ header `x-cgn-webhook-secret` ใน workflow
4. ใช้ HTTP Request node เรียก `GET /api/n8n/catalog` พร้อม Bearer token เพื่อดึง Artifact
5. ส่งผลกลับด้วย `POST /api/n8n/events` และ header `x-cgn-webhook-secret`

## ความปลอดภัยก่อนเปิดสู่สาธารณะ
- เปลี่ยน secret และรหัสผ่านตัวอย่างทั้งหมด
- ใช้ HTTPS ผ่าน reverse proxy (เช่น Caddy/Nginx)
- จำกัด CORS เป็นโดเมนจริง
- ตั้งค่า backup ของ PostgreSQL และทดสอบกู้คืน
- เพิ่มระบบเชิญผู้ใช้/จัดการบัญชีในงาน production ตามนโยบายองค์กร

## ขอบเขตและสถานะ
นี่คือ source package ที่สร้างให้พร้อมโครง backend และ API แต่ยังไม่ผ่านการรัน integration test ในสภาพแวดล้อมของผู้ใช้ และยังไม่มี OAuth Google Drive, file upload UI, invitation flow หรือการตั้งค่า n8n จริง ต้องใส่ credentials และทดสอบกับเซิร์ฟเวอร์ปลายทางก่อนใช้งานจริง
