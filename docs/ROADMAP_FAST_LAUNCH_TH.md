# CGNForce AI FinallyCore — Roadmap เร่งเปิดตัว

อัปเดต: 26 ธันวาคม 2026  
เป้าหมาย: เปิด Artifact Hub MVP ให้เร็ว โดยใช้ UI และโครงสร้างที่มีอยู่ในรีโปก่อน

## สถานะตอนนี้

- หน้า `localhost:3001` ส่งต่อไปยัง Command Deck เดิมใน GitHub ที่ `localhost:3002`; ไม่ใช้หน้า Artifact Hub โทนม่วงที่เขียนแยก
- Artifact Hub และ PostgreSQL ใน Docker ตอบ health ปกติ
- n8n ตอบ health ปกติ; workflow starter ยังไม่ active และยังต้องกำหนด worker URL/signature
- AI Center UI เปิดได้ แต่ `/health` รายงาน Supabase/database unavailable
- มอนิเตอร์ Dashboard ซิงก์ API และ job ทุก 5 วินาที เป็น near-real-time; ยังไม่มี event stream แบบ push
- โค้ดล่าสุดอยู่ใน `cgn/fullsystem-hardening` และ remote ใช้ชื่อ repo ใหม่ `MasterofCGN/CGNForce-AI-FinallyCore`

## แผนเปิดตัวที่เร็วที่สุด

| ช่วง | เป้าหมาย | งานหลัก | เกณฑ์ผ่าน |
|---|---|---|---|
| 0 · เสร็จแล้ว | ใช้ UI หลักจาก GitHub | route หน้า Artifact Hub ไป Command Deck, ล็อกชื่อระบบ, ใส่ Putty launcher | เปิด 3001 แล้วเห็น Command Deck |
| 1 · 1–2 วัน | ทำฐานข้อมูลกลางให้พร้อม | ตรวจ Supabase URL/สิทธิ์, ใช้ migration และ seed ที่มี, ทำ `/health` และ sign-in ให้ผ่าน | API health เป็น `ok`, อ่าน project/job ได้ |
| 2 · 2–4 วัน | ปิด Artifact MVP | ผูก search, version, upload metadata, roles และ activity เข้ากับแหล่งข้อมูลเดียว | สร้าง/ค้น/ดู version ได้จาก UI |
| 3 · 2–3 วัน | เปิด automation runtime | import n8n starter, กำหนด worker URL และ signature, เพิ่ม retries และ callback, ทดสอบ workflow ก่อน activate | job ผ่าน queued → worker → callback |
| 4 · 2–4 วัน | ต่อบริการภายนอก | ทำ Google Drive OAuth ใน n8n, ทดลองเก็บไฟล์, ต่อ Base44 ผ่าน OpenAPI | ทดลองอ่าน/เขียนไฟล์และเรียก API ได้ |
| 5 · 1–2 วัน | เตรียมเปิดใช้ | เปลี่ยน polling เป็น event push เมื่อฐานข้อมูลพร้อม, ตรวจ backup/logs, ทดสอบเส้นทางหลักและเปิด MVP | dashboard และงาน async ตรวจสอบย้อนหลังได้ |

**เป้าหมายเชิงรุก:** 10–15 วันทำงานหลังสิทธิ์ Supabase, Google OAuth และ Base44 พร้อม ตัวเลขนี้เป็นเป้าหมายจากโค้ดที่มีอยู่ ไม่ใช่การประเมินจากเริ่มศูนย์; การอนุมัติบัญชีภายนอกและปัญหา database อาจเพิ่มเวลา

## AI, automation และ realtime

- ใช้ n8n ที่มีอยู่เป็น orchestration/runtime; ยังไม่ activate workflow จน worker URL, signature และ callback ทดสอบผ่าน
- ทำ AI worker ผ่าน provider credential ใน n8n; เก็บ key ใน credential vault เท่านั้น และบันทึก input/output/status ใน job log
- ช่วงแรกใช้ 5-second polling เพื่อลดความเสี่ยง; หลัง Supabase พร้อมให้เปลี่ยนเป็น Supabase Realtime หรือ SSE/WebSocket ตาม event source ที่เลือก
- ใช้ human approval สำหรับการเขียน/เผยแพร่ไฟล์หรือเปลี่ยนข้อมูลที่มีผลต่อผู้ใช้

## สิ่งที่ต้องทำฝั่งบัญชี

1. กดติดตั้ง/เชื่อม Supabase, Base44 และ Gmail จากการ์ดที่แสดงในแชต
2. ส่ง URL ของ Base44 workspace/project ที่จะใช้เป็น operator UI
3. เพิ่ม Google OAuth client และ AI provider credential ใน n8n Credential UI; ไม่ต้องส่ง secret ในแชต

Google Drive plugin ในไดเรกทอรีถูกปิดโดย admin; ใช้ Google Drive node ใน n8n หลัง OAuth แทน

## Trade-offs

- เลือก Supabase เป็นข้อมูลกลางจะลดงานทำ auth/API ซ้ำ แต่ต้องแก้ health/database blocker ก่อน
- ใช้ 5-second polling เปิด demo ได้เร็ว; event push ลด latency และคำขอซ้ำ แต่ต้องเพิ่ม subscription/server stream และทดสอบ reconnect
- Base44 เป็น operator UI แยกได้ แต่การทำสำเนาฟีเจอร์จาก Command Deck จะเพิ่ม maintenance; ช่วง MVP ควรให้เรียก API contract เดียวกัน
