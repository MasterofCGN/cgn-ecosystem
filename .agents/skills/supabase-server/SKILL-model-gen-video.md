---
name: model-gen-video
description: "Model Gen Video: ติดตั้งโมเดล AI เจนวิดีโอ (Seedance 2.5, Kling 4.0, Veo 3.1, MiniMax H3, Wan 3.0, Runway, Luma, Vidu, PixVerse, Grok Imagine ฯลฯ) พร้อมความสามารถครบ เพื่อเลือกใช้จากเมนูตอนเจนคลิป ใช้ทุกครั้งที่ผู้ใช้พูดถึง ติดตั้ง/เพิ่มโมเดลเจนวิดีโอ, อัปเดตเป็นเวอร์ชันล่าสุด, 'ใช้โมเดลไหนดี', เลือกโมเดลก่อนเจน, สร้าง preset การเจน หรือเมื่อสกิลทำหนังอื่น (cat-film-studio, prompt-to-film-workflow, cgn-team) ถึงขั้นเขียนพรอมต์ช็อตวิดีโอ แม้ไม่ได้เอ่ยชื่อสกิลนี้"
---

# Model Gen Video

สกิลนี้คือ "ตัวติดตั้งโมเดล" สำหรับงานเจนคลิป: แต่ละโมเดลที่ติดตั้งมีไฟล์โปรไฟล์บอกความสามารถของมันครบ (ความละเอียด ความยาว เสียง ภาพอ้างอิง คีย์เฟรม การแก้คลิป ฟีเจอร์พิเศษ ข้อควรระวัง และ id สำหรับเครื่องมือเจน) เพื่อให้ตอนเจนเลือกโมเดลแล้วใช้ความสามารถของมันได้เต็มที่ ไม่เขียนพรอมต์แบบเดียวใช้ทุกตัว

- **โมเดลที่ติดตั้ง** อยู่ใน `references/models/*.md` — ตระกูลละ 1 ไฟล์ = **เวอร์ชันสูงสุดล่าสุด** ของตระกูลนั้น รุ่นย่อย (Flash, Fast, Lite) เขียนไว้ในช่อง `variants` ของไฟล์เดียวกัน
- **Preset** อยู่ใน `references/presets/*.md` — โมเดลที่ติดตั้ง + ค่าที่ผู้ใช้ชอบ ตั้งชื่อไว้เลือกซ้ำ
- `references/not-installed.md` — โมเดลที่ไม่ติดตั้งและเหตุผล (เช่น ปิดบริการแล้ว)

ตอบผู้ใช้เป็นภาษาไทย ส่วนพรอมต์สำหรับโมเดลเขียนเป็นภาษาอังกฤษ

## เลือกโหมดจากคำขอ

| ผู้ใช้พูดว่า | โหมด |
|---|---|
| "เจนคลิป…", "ใช้โมเดลไหน", สกิลอื่นถึงขั้นเขียนพรอมต์ช็อต | **ใช้งาน** |
| "ติดตั้ง X", "เพิ่มโมเดล X" | **ติดตั้ง** |
| "อัปเดตโมเดล", "มีเวอร์ชันใหม่ไหม", "X ออกรุ่นใหม่แล้ว" | **อัปเดต** |
| "สร้าง preset", "บันทึกค่านี้ไว้" | **สร้าง Preset** |
| "มีโมเดลอะไรบ้าง", "ดูที่ติดตั้ง" | `python scripts/library.py list` แล้วสรุปเป็นตาราง |

## โหมดใช้งาน

1. รัน `python scripts/library.py list` ดูโมเดลและ preset ที่ติดตั้ง
2. ถามด้วย AskUserQuestion (ถ้ามี) — ตัวเลือกได้สูงสุด 4 ข้อ:
   - คัด 3-4 ตัวที่ตรงงานที่สุดจากช่อง `best_for` ความยาวที่ต้องการ และว่าต้องมีเสียงไหม ใส่ "(แนะนำ)" กับตัวที่ตรงที่สุด
   - คำอธิบายตัวเลือกบอกเหตุผลสั้นๆ เช่น "ยาว 30 วิ มีเสียง lip-sync"
   - ถ้าผู้ใช้อยากดูทั้งหมด ถามแบบ 2 ชั้น: เลือกตระกูลก่อน แล้วเลือกตัว/รุ่นย่อย
   - ไม่มีเครื่องมือถาม → แสดงรายการมีหมายเลขแล้วรอคำตอบ
3. **อ่านไฟล์โปรไฟล์ของโมเดลที่เลือกทั้งไฟล์** แล้วใช้ความสามารถเฉพาะตัวของมัน เช่น Kling 4.0 ใช้คีย์เฟรมและ multi-shot, Veo 3.1 ใช้ first/last frame และ scene extension, Wan 3.0 รับเอกสาร/เว็บเป็นอินพุต, PixVerse C1 ใช้ storyboard grid — ทำตาม "ข้อควรระวัง" ในไฟล์ด้วย
4. ตรวจความเข้ากันได้: `python scripts/library.py check <model-id> <ความยาว> <อัตราส่วน> <ความละเอียด>` ถ้าไม่ผ่าน บอกผู้ใช้ทันทีพร้อมทางเลือก (แบ่งช็อต / เปลี่ยนรุ่นย่อย / เปลี่ยนโมเดล) ก่อนเสียเครดิต ค่าที่โปรไฟล์บอกว่า `unknown` ให้แจ้งผู้ใช้ว่ายังไม่ยืนยัน
5. ส่งออก **Gen Spec** ให้สกิลที่เรียกใช้ หรือให้ผู้ใช้ก๊อปไปวาง

### Gen Spec (รูปแบบส่งต่อ)

```
🎬 GEN SPEC — <ชื่อ preset หรือโมเดล + รุ่นย่อย>
Model: <ชื่อ + tool id> | Resolution: <…> | Aspect: <…> | Duration: <…>s | Audio: <on/off>
Features used: <เช่น keyframes 3 จุด / first+last frame / omni reference 4 ภาพ>
References: <start frame / end frame / ภาพอ้างอิง / none>
PROMPT (EN):
<พรอมต์ตามวิธีเขียนของโมเดลนั้น>
NEGATIVE: <ถ้าโมเดลรองรับและ preset มี>
⚠️ Notes: <ข้อจำกัด เช่น Veo ยาวได้ 8 วิ → ช็อต 16 วิ ใช้ scene extension 1 ครั้ง>
```

หลายช็อต: ใส่ Model/Resolution/Aspect ครั้งเดียวด้านบน แล้วทำ PROMPT/Duration ต่อช็อต

### ทำงานร่วมกับสกิลอื่น

- **cat-film-studio / prompt-to-film-workflow**: ถึงขั้นแตกช็อตและเขียน generation prompt ให้เลือกโมเดลด้วยสกิลนี้ ปรับความยาวช็อตให้อยู่ในขอบเขตโมเดล และใส่ identity anchors ตาม character bible — สกิลนี้คุมแค่ "การใช้โมเดล" ไม่แก้ canon ของเรื่อง
- **cgn-team**: ใช้ Gen Spec เป็นใบสั่งงานขั้นสร้างคลิป
- **มีเครื่องมือเจนวิดีโอเชื่อมอยู่** (เช่น vidIQ `vidiq_generate_video`): ใช้ `tool_ids` ในโปรไฟล์แมปชื่อโมเดล ขอราคาก่อน (quoteOnly) และรอผู้ใช้อนุมัติก่อนเจนทุกครั้ง เพราะเสียเครดิตจริง ถ้าโมเดลไม่มีในเครื่องมือที่เชื่อมอยู่ ให้ส่ง Gen Spec ให้ผู้ใช้ไปเจนบนแพลตฟอร์มของโมเดลเอง

## โหมดติดตั้ง

1. ค้นเว็บหา **เวอร์ชันสูงสุดล่าสุด** ของโมเดลนั้น: หน้าทางการของผู้ผลิตก่อน (ประกาศ บล็อก เอกสาร API) แล้วค่อยแพลตฟอร์มที่ให้บริการ ส่งหลายคำค้นในรอบเดียว เช่น `"<model> latest version 2026"`, `"<model> specs duration resolution API"`
2. ระวังชื่อรุ่นที่ "ลือ" แต่ยังไม่ออก (เช่น Veo 4) — ติดตั้งเฉพาะรุ่นที่เปิดใช้งานจริงแล้ว ถ้าเจอว่าโมเดลปิดบริการ ให้บันทึกลง `references/not-installed.md` แทน
3. สร้างไฟล์: `python scripts/library.py new <id> "<ชื่อ>"` แล้วเติมตาม `references/model-template.md` ใส่เฉพาะค่าที่มีแหล่งยืนยัน ค่าที่ไม่เจอใส่ `unknown` — อย่าเดา เพราะสเปกผิดทำให้เจนพังและเสียเครดิต
4. `verified`: `true` เมื่อทุกค่าหลักมาจากผู้ผลิต, `partial` เมื่อบางค่ามาจากบุคคลที่สาม, `false` เมื่อมาจากแพลตฟอร์มอย่างเดียว ใส่ URL ทุกแหล่งในช่อง `sources`
5. ถ้าตระกูลนั้นติดตั้งอยู่แล้ว ให้แทนที่ไฟล์เดิมด้วยรุ่นใหม่ (ตระกูลละไฟล์เดียว) และย้ายรุ่นเก่าที่ยังใช้ได้ไปไว้ใน `variants` ถ้าจำเป็น
6. สรุปให้ผู้ใช้ดู (ตารางความสามารถ + ลิงก์แหล่ง) แล้วบันทึก (ดู "การบันทึกถาวร")

## โหมดอัปเดต

ใช้เมื่อผู้ใช้ขอ หรือเมื่อ `last_checked` ของโมเดลที่จะใช้เก่ากว่า ~2 เดือน (โมเดลวิดีโอออกรุ่นใหม่เร็ว): ค้นเว็บแบบโหมดติดตั้งทีละตระกูล ส่งการค้นทุกตระกูลในรอบเดียว แล้วแสดงตาราง "รุ่นที่ติดตั้ง → รุ่นล่าสุดที่เจอ" ให้ผู้ใช้ยืนยันก่อนแทนที่

## โหมดสร้าง Preset

1. เลือกโมเดลฐาน (โหมดใช้งาน ขั้น 1-2)
2. เก็บค่าที่ผู้ใช้ให้: ชื่อ preset, ประเภทงาน, รุ่นย่อย, อัตราส่วน, ความยาว, ความละเอียด, กล้อง, แสง, style suffix, negative, เสียงเปิด/ปิด — ค่าที่ไม่ได้บอกใช้ค่าเริ่มต้นของโมเดลแล้วเขียน `# ค่าเริ่มต้น` ท้ายบรรทัด
3. เขียนตาม `references/preset-template.md` แล้วรัน `python scripts/library.py validate`

## การบันทึกถาวร

ไฟล์สกิลที่ติดตั้งแล้วเป็นแบบอ่านอย่างเดียว โมเดล/preset ใหม่จึงยังไม่อยู่ถาวรจนกว่าจะอัปเดตสกิล:

1. ก๊อปโฟลเดอร์สกิลไปที่ที่เขียนได้ (ครั้งแรกในเซสชัน) แล้วเขียนไฟล์ใหม่ลงในสำเนา
2. รัน `python scripts/library.py validate` ให้ผ่าน
3. แพ็กทั้งโฟลเดอร์เป็น `model-gen-video.skill` แล้วส่งไฟล์ให้ผู้ใช้ บอกว่าดาวน์โหลดหรือบันทึกเป็นสกิลจากการ์ดไฟล์ได้ (ถ้าองค์กรอนุญาต) — ห้ามบอกว่า "บันทึกแล้ว" เพราะมองไม่เห็นว่าผู้ใช้กดบันทึกหรือไม่
4. ถ้าใช้แค่ในเซสชันนี้ ใช้จากสำเนาได้เลยไม่ต้องแพ็ก

## หลักสำคัญ

- **ไม่แต่งสเปก** ค่าที่ไม่รู้ = `unknown` แล้วบอกผู้ใช้
- **ไม่เจนเองโดยไม่ถาม** สกิลนี้เตรียม spec; การเจนจริงที่เสียเครดิตต้องได้คำยืนยันจากผู้ใช้
- ห้ามใส่ตัวละคร/แบรนด์ที่มีลิขสิทธิ์ใน preset หรือ style suffix

---

# ภาคผนวก: ไฟล์ทั้งหมดในสกิล (ฉบับ .md ไฟล์เดียว)

> ถ้าใช้ไฟล์นี้ไฟล์เดียว (ไม่มีโฟลเดอร์ scripts/ และ references/) ให้อ่านข้อมูลโมเดลจากภาคผนวกนี้แทนการรัน `scripts/library.py` และตรวจความยาว/อัตราส่วน/ความละเอียดเทียบกับโปรไฟล์ด้วยตนเอง

## โมเดล: flux-3-1-video

```markdown
---
id: flux-3-1-video
name: FLUX 3.1 Video
family: FLUX
maker: Black Forest Labs
version: 3.1
released: unknown
resolutions: 720p
aspect_ratios: 16:9, 9:16
duration_s: 5-20
audio: unknown
start_frame: yes
end_frame: yes
ref_images_max: 0
video_input: no
variants: 
tool_ids: vidiq=flux-3.1-video
best_for: เจนเร็ว (ราคาสูงกว่า)
installed: 2026-12-11
verified: false
last_checked: 2026-12-11
sources: สเปกจากเครื่องมือ vidIQ (ธ.ค. 2026)
---

## ความสามารถ
- Text/Image-to-video

## วิธีเขียนพรอมต์
- โครงสร้าง: subject → action (1 แอ็กชันต่อช็อต) → setting → camera → lighting → style
- เรียกตัวละคร/สินค้าที่ซ้ำด้วยคำบรรยายเดิมทุกช็อต และแนบภาพอ้างอิงถ้าโมเดลรองรับ
- บทพูดไม่ใส่ในพรอมต์ภาพ ให้ใช้ช่อง dialogue/voiceover ของเครื่องมือ

## ข้อควรระวัง
- ยังไม่ได้ยืนยันจากผู้ผลิต
```

## โมเดล: gemini-omni-flash

```markdown
---
id: gemini-omni-flash
name: Gemini Omni Flash
family: Gemini
maker: Google
version: Omni Flash
released: 2026-05 (Google I/O)
resolutions: 720p
aspect_ratios: 16:9, 9:16
duration_s: 3-10
audio: yes
start_frame: yes
end_frame: yes
ref_images_max: 3
video_input: yes (แก้คลิป 1 คลิป)
variants: 
tool_ids: vidiq=gemini-omni-flash
best_for: คลิปสั้นมาก, แก้คลิปเดิมด้วยคำสั่ง
installed: 2026-12-11
verified: partial
last_checked: 2026-12-11
sources: https://pixverse.ai/en/blog/veo-4-release ; สเปกจากเครื่องมือ vidIQ (ธ.ค. 2026)
---

## ความสามารถ
- Text/Image-to-video
- แก้วิดีโอที่มีอยู่

## วิธีเขียนพรอมต์
- โครงสร้าง: subject → action (1 แอ็กชันต่อช็อต) → setting → camera → lighting → style
- เรียกตัวละคร/สินค้าที่ซ้ำด้วยคำบรรยายเดิมทุกช็อต และแนบภาพอ้างอิงถ้าโมเดลรองรับ
- บทพูดไม่ใส่ในพรอมต์ภาพ ให้ใช้ช่อง dialogue/voiceover ของเครื่องมือ

## ข้อควรระวัง
- สเปกมาจาก vidIQ เป็นหลัก ยังไม่ได้ยืนยันจาก Google
```

## โมเดล: grok-imagine-video-1-5

```markdown
---
id: grok-imagine-video-1-5
name: Grok Imagine Video 1.5
family: Grok Imagine
maker: xAI
version: 1.5
released: 2026-06 (references 2026-07-31)
resolutions: 720p, 1080p
aspect_ratios: 16:9 (อื่นๆ ไม่ระบุ)
duration_s: unknown (ตัวอย่าง API 6 วิ)
audio: yes
start_frame: yes
end_frame: unknown
ref_images_max: 7 (+ voice reference)
video_input: unknown
variants: 
tool_ids: API id grok-imagine-video-1.5
best_for: ล็อกหน้า/สินค้า/สถานที่ด้วยภาพอ้างอิง 7 ภาพ
installed: 2026-12-11
verified: partial
last_checked: 2026-12-11
sources: https://grok.com/news/grok-imagine-video-1-5-references
---

## ความสามารถ
- Text/Image-to-video 1080p
- ภาพอ้างอิงล็อกได้ทีละองค์ประกอบ
- Voice reference (ใน API ต้องขอ)

## วิธีเขียนพรอมต์
- โครงสร้าง: subject → action (1 แอ็กชันต่อช็อต) → setting → camera → lighting → style
- เรียกตัวละคร/สินค้าที่ซ้ำด้วยคำบรรยายเดิมทุกช็อต และแนบภาพอ้างอิงถ้าโมเดลรองรับ
- บทพูดไม่ใส่ในพรอมต์ภาพ ให้ใช้ช่อง dialogue/voiceover ของเครื่องมือ

## ข้อควรระวัง
- ความยาวสูงสุดยังไม่ระบุในหน้าทางการ
```

## โมเดล: happywan

```markdown
---
id: happywan
name: HappyWan
family: Wan
maker: unknown
version: unknown
released: unknown
resolutions: 480p, 720p, 1080p
aspect_ratios: 16:9, 9:16
duration_s: 2-30
audio: yes
start_frame: yes
end_frame: yes
ref_images_max: 9
video_input: no
variants: 
tool_ids: vidiq=happywan
best_for: เทคเดียวยาวต่อเนื่องไม่มีคัท 16-30 วิ
installed: 2026-12-11
verified: false
last_checked: 2026-12-11
sources: สเปกจากเครื่องมือ vidIQ (ธ.ค. 2026)
---

## ความสามารถ
- One continuous take

## วิธีเขียนพรอมต์
- โครงสร้าง: subject → action (1 แอ็กชันต่อช็อต) → setting → camera → lighting → style
- เรียกตัวละคร/สินค้าที่ซ้ำด้วยคำบรรยายเดิมทุกช็อต และแนบภาพอ้างอิงถ้าโมเดลรองรับ
- บทพูดไม่ใส่ในพรอมต์ภาพ ให้ใช้ช่อง dialogue/voiceover ของเครื่องมือ

## ข้อควรระวัง
- ยังไม่ได้ยืนยันจากผู้ผลิต
```

## โมเดล: kling-4-0

```markdown
---
id: kling-4-0
name: Kling 4.0
family: Kling
maker: Kuaishou
version: 4.0
released: 2026-10-15 (เปิดทุกคน)
resolutions: 720p, 1080p, สูงสุด 4K ในแอป Kling (10-bit HDR 'เร็วๆ นี้')
aspect_ratios: 21:9, 16:9, 1:1, 9:16, Auto
duration_s: 3-30
audio: yes (สเตอริโอ, lip-sync หลายภาษา)
start_frame: yes
end_frame: yes
ref_images_max: Omni Reference 15 ชิ้น (ภาพ10/วิดีโอ5/เสียงพูด3)
video_input: yes (แก้คลิปได้สูงสุด 5 คลิป)
variants: Kling 4.0 Flash: สูงสุด 20s, 720p, เร็วกว่า
tool_ids: 
best_for: ช็อตยาว 30 วิ, คีย์เฟรมหลายจุด, หลายช็อตในคลิปเดียว, บทพูด lip-sync
installed: 2026-12-11
verified: partial
last_checked: 2026-12-11
sources: https://aivideos.eu/blog/kling-4-2026 ; https://en.wikipedia.org/wiki/Kling_AI
---

## ความสามารถ
- Keyframes สูงสุด 10 จุดวางได้ทุกตำแหน่งบนไทม์ไลน์
- Multi-shot เปิดเป็นค่าเริ่มต้น
- พรอมต์ยาวได้ถึง ~8,000 tokens
- แก้วิดีโอ: พรอมต์ต้องขึ้นด้วย "Edit @Video1"

## วิธีเขียนพรอมต์
- โครงสร้าง: subject → action (1 แอ็กชันต่อช็อต) → setting → camera → lighting → style
- เรียกตัวละคร/สินค้าที่ซ้ำด้วยคำบรรยายเดิมทุกช็อต และแนบภาพอ้างอิงถ้าโมเดลรองรับ
- บทพูดไม่ใส่ในพรอมต์ภาพ ให้ใช้ช่อง dialogue/voiceover ของเครื่องมือ

## ข้อควรระวัง
- ใช้ Keyframes กับ Omni Reference พร้อมกันในงานเดียวไม่ได้
- การต่อคลิปถึง 2 นาที ประกาศแล้วแต่ยังไม่เปิด
- แพลตฟอร์มภายนอกอาจรองรับแค่ start/end frame และไม่มีเสียง
```

## โมเดล: luma-ray-3-2

```markdown
---
id: luma-ray-3-2
name: Luma Ray3.2
family: Luma Ray
maker: Luma AI
version: 3.2
released: 2026-06-09
resolutions: 1080p, HDR + export EXR 16-bit
aspect_ratios: หลายแบบ (มี Reframe ปรับภายหลัง)
duration_s: สูงสุด 20
audio: unknown
start_frame: yes
end_frame: yes
ref_images_max: unknown
video_input: yes (Reframe: เปลี่ยนอัตราส่วน ขยายเฟรม เปลี่ยนฉากหลัง)
variants: 
tool_ids: Luma API (lumalabs.ai/api)
best_for: งานโพสต์โปรดักชัน HDR, คุมคีย์เฟรมละเอียด, ปรับเฟรมหลังถ่าย
installed: 2026-12-11
verified: partial
last_checked: 2026-12-11
sources: https://lumalabs.ai/news/introducing-ray-3-2
---

## ความสามารถ
- Keyframes สูงสุด 16 จุดต่อคลิป
- Performance tracking ตามใบหน้าได้ 8 คน
- Native HDR

## วิธีเขียนพรอมต์
- โครงสร้าง: subject → action (1 แอ็กชันต่อช็อต) → setting → camera → lighting → style
- เรียกตัวละคร/สินค้าที่ซ้ำด้วยคำบรรยายเดิมทุกช็อต และแนบภาพอ้างอิงถ้าโมเดลรองรับ
- บทพูดไม่ใส่ในพรอมต์ภาพ ให้ใช้ช่อง dialogue/voiceover ของเครื่องมือ

## ข้อควรระวัง
- ไม่มีข้อมูลเรื่องเสียง
```

## โมเดล: minimax-h3

```markdown
---
id: minimax-h3
name: MiniMax H3 (Hailuo 3.0)
family: MiniMax/Hailuo
maker: MiniMax
version: H3
released: 2026-07-31
resolutions: 768p (อัปสเกลถึง 1440p), 1440p '2K' (แนะนำ)
aspect_ratios: 21:9, 16:9, 4:3, 1:1, 3:4, 9:16
duration_s: 4-15
audio: yes (สเตอริโอ ในรอบเดียวกับภาพ)
start_frame: yes
end_frame: yes
ref_images_max: 12 ไฟล์ (ภาพ9/วิดีโอ3 รวม≤15s/เสียง3)
video_input: yes (แก้ตัวละคร ฉาก บทพูด เสียง ด้วยคำสั่งภาษาคน)
variants: 
tool_ids: vidiq=minimax-h3 (768p/2k) ; API id MiniMax-H3
best_for: ความละเอียด 2K, แก้คลิปเดิม, เสียงพูดหลายภาษา/โคลนโทนเสียง
installed: 2026-12-11
verified: partial
last_checked: 2026-12-11
sources: https://pixo.video/blog/what-is-minimax-h3 ; https://huggingface.co/blog/ResterChed/minimax-h3-hailuo-3-0
---

## ความสามารถ
- 3 โหมด: Omni-reference / First-last frame / Text-to-video (พรอมต์ ≤7,000 ตัวอักษร)
- TTS 11 ภาษาแม่นยำ (+~40 ภาษา), โคลนโทนเสียงจากไฟล์อ้างอิง
- 24 fps

## วิธีเขียนพรอมต์
- โครงสร้าง: subject → action (1 แอ็กชันต่อช็อต) → setting → camera → lighting → style
- เรียกตัวละคร/สินค้าที่ซ้ำด้วยคำบรรยายเดิมทุกช็อต และแนบภาพอ้างอิงถ้าโมเดลรองรับ
- บทพูดไม่ใส่ในพรอมต์ภาพ ให้ใช้ช่อง dialogue/voiceover ของเครื่องมือ

## ข้อควรระวัง
- โหมด first/last frame จะไม่ตัดกล้อง และอัตราส่วนตามภาพที่ใส่
- ยังไม่เปิด open weights
```

## โมเดล: pixverse-c1

```markdown
---
id: pixverse-c1
name: PixVerse C1
family: PixVerse
maker: PixVerse
version: C1
released: 2026-04-07
resolutions: 360p, 540p, 720p, 1080p
aspect_ratios: 8 แบบ รวม 21:9
duration_s: 1-15
audio: yes (เลือกเปิดได้)
start_frame: yes
end_frame: unknown
ref_images_max: หลายภาพ (Fusion mode)
video_input: unknown
variants: PixVerse V6 (2026-03-30) = รุ่นหลักสำหรับคลิปโซเชียล
tool_ids: 
best_for: หนังสั้นหลายช็อตจาก storyboard, แอ็กชัน VFX
installed: 2026-12-11
verified: partial
last_checked: 2026-12-11
sources: https://invideo.io/blog/pixverse-ai-video-generator/ ; https://pixverse.ai/en/blog/pixverse-launches-v6-advancing-ai-video-generation
---

## ความสามารถ
- ใส่ storyboard grid 3-9 ช่อง แล้วแบ่งช็อตให้อัตโนมัติ
- Action engine + VFX (อนุภาค ของไหล แสง)

## วิธีเขียนพรอมต์
- โครงสร้าง: subject → action (1 แอ็กชันต่อช็อต) → setting → camera → lighting → style
- เรียกตัวละคร/สินค้าที่ซ้ำด้วยคำบรรยายเดิมทุกช็อต และแนบภาพอ้างอิงถ้าโมเดลรองรับ
- บทพูดไม่ใส่ในพรอมต์ภาพ ให้ใช้ช่อง dialogue/voiceover ของเครื่องมือ

## ข้อควรระวัง
- เท้าลื่นเมื่อเคลื่อนที่เร็ว
- ท่าทางซับซ้อนควรเขียนให้ง่ายลง
- ช่อง storyboard ที่คล้ายกันอาจแบ่งช็อตผิด
```

## โมเดล: runway-gen-4-5

```markdown
---
id: runway-gen-4-5
name: Runway Gen-4.5
family: Runway
maker: Runway
version: Gen-4.5
released: 2025-12 (API รุ่น 2026-07-29)
resolutions: 720p (API); บางแหล่งอ้างถึง 4K
aspect_ratios: 16:9, 9:16, 4:3, 3:4, 1:1, 21:9
duration_s: 2-10
audio: unknown
start_frame: yes
end_frame: unknown
ref_images_max: 0 (ใช้ภาพเปิดช็อตได้ 1 ภาพ)
video_input: no (งานแก้วิดีโอใช้ Runway Aleph 2.0)
variants: Runway Aleph 2.0 = โมเดลแก้วิดีโอ (ยังไม่มีสเปกยืนยัน)
tool_ids: API id runwayml/gen-4.5
best_for: ภาพซีเนมาติก การเคลื่อนไหวสมจริง งานโฆษณา
installed: 2026-12-11
verified: partial
last_checked: 2026-12-11
sources: https://developers.cloudflare.com/ai/models/runwayml/gen-4.5/ ; https://en.wikipedia.org/wiki/Runway_(company)
---

## ความสามารถ
- Text/Image-to-video
- seed กำหนดผลซ้ำได้
- พรอมต์ 1-1000 ตัวอักษร

## วิธีเขียนพรอมต์
- โครงสร้าง: subject → action (1 แอ็กชันต่อช็อต) → setting → camera → lighting → style
- เรียกตัวละคร/สินค้าที่ซ้ำด้วยคำบรรยายเดิมทุกช็อต และแนบภาพอ้างอิงถ้าโมเดลรองรับ
- บทพูดไม่ใส่ในพรอมต์ภาพ ให้ใช้ช่อง dialogue/voiceover ของเครื่องมือ

## ข้อควรระวัง
- ไม่มีพารามิเตอร์เสียงใน API — ถือว่าไม่มีเสียงจนกว่ายืนยัน
```

## โมเดล: seedance-2-5

```markdown
---
id: seedance-2-5
name: Seedance 2.5
family: Seedance
maker: ByteDance (BytePlus/Dreamina)
version: 2.5
released: 2026-07-31
resolutions: 480p, 720p, 1080p (API ทางการ); 4K บางแพลตฟอร์ม
aspect_ratios: 16:9, 9:16, 1:1
duration_s: 4-30
audio: yes
start_frame: yes
end_frame: unknown
ref_images_max: สูงสุด ~50 ไฟล์ (บางแพลตฟอร์ม)
video_input: yes (แก้ไข + ต่อความยาวหน้า/หลัง)
variants: Seedance 2.5 Flash (2026-11-12): 720p, 4-30s, อ้างอิง 20 ไฟล์ (ภาพ10/วิดีโอ5/เสียง5), เร็ว ~2 เท่า, API id dreamina-seedance-2-5-flash-261115
tool_ids: vidiq=seedance-2.5 (720p, 4-30s, ภาพอ้างอิง 9)
best_for: เล่าเรื่องยาว 30 วิในเทคเดียว, ตัวละครคงที่ด้วยภาพอ้างอิงจำนวนมาก, แก้/ต่อคลิป
installed: 2026-12-11
verified: partial
last_checked: 2026-12-11
sources: https://maverickframe.com/blog/seedance-latest-version/ ; https://en.wikipedia.org/wiki/Seedance_2.0
---

## ความสามารถ
- Text/Image-to-video, multi-reference (ภาพ วิดีโอ เสียง)
- แก้ไขวิดีโอ และต่อความยาวไปข้างหน้าหรือย้อนหลัง
- เสียงในตัว (บทพูด เอฟเฟกต์ บรรยากาศ)

## วิธีเขียนพรอมต์
- โครงสร้าง: subject → action (1 แอ็กชันต่อช็อต) → setting → camera → lighting → style
- เรียกตัวละคร/สินค้าที่ซ้ำด้วยคำบรรยายเดิมทุกช็อต และแนบภาพอ้างอิงถ้าโมเดลรองรับ
- บทพูดไม่ใส่ในพรอมต์ภาพ ให้ใช้ช่อง dialogue/voiceover ของเครื่องมือ

## ข้อควรระวัง
- สเปกจำนวนอ้างอิง/4K ต่างกันตามแพลตฟอร์ม — เช็คหน้าแพลตฟอร์มที่ใช้จริงก่อนเจน
```

## โมเดล: veo-3-1

```markdown
---
id: veo-3-1
name: Veo 3.1
family: Veo
maker: Google DeepMind
version: 3.1
released: 2025-10 (ยังเป็นรุ่นล่าสุด ธ.ค. 2026; Veo 4 ยังไม่เปิดตัวทางการ)
resolutions: 720p, 1080p, 4K
aspect_ratios: 16:9, 9:16
duration_s: 4, 6, 8 (ต่อด้วย scene extension ได้)
audio: yes (บทพูด เอฟเฟกต์ บรรยากาศ)
start_frame: yes
end_frame: yes
ref_images_max: 3 (Ingredients to video)
video_input: extension จากวินาทีสุดท้ายของช็อต
variants: Veo 3.1 Fast (เร็ว/ถูกกว่า), Veo 3.1 Lite (ประหยัด ไม่มีภาพอ้างอิง)
tool_ids: vidiq=veo-3.1 / veo-3.1-fast / veo-3.1-lite
best_for: ภาพสมจริงสูง ช็อตสั้น 8 วิ, ควบคุมกล้อง, เปลี่ยนผ่าน first→last frame
installed: 2026-12-11
verified: partial
last_checked: 2026-12-11
sources: https://deepmind.google/models/veo/ ; https://pixverse.ai/en/blog/veo-4-release
---

## ความสามารถ
- First & last frame transitions
- Scene extension ต่อเรื่องโดยคงภาพและเสียง
- Outpainting, ใส่/ลบวัตถุ
- Camera controls, motion paths, character controls
- ลายน้ำ SynthID

## วิธีเขียนพรอมต์
- โครงสร้าง: subject → action (1 แอ็กชันต่อช็อต) → setting → camera → lighting → style
- เรียกตัวละคร/สินค้าที่ซ้ำด้วยคำบรรยายเดิมทุกช็อต และแนบภาพอ้างอิงถ้าโมเดลรองรับ
- บทพูดไม่ใส่ในพรอมต์ภาพ ให้ใช้ช่อง dialogue/voiceover ของเครื่องมือ

## ข้อควรระวัง
- บทพูดสั้นๆ ยังไม่คงที่เสมอ (Google ระบุเอง)
- บน vidIQ: ภาพอ้างอิงต้อง JPEG/PNG และความยาวต้อง 8 วิ
```

## โมเดล: vidu-q4

```markdown
---
id: vidu-q4
name: Vidu Q4 (Preview)
family: Vidu
maker: ShengShu Technology
version: Q4 Preview
released: 2026-10-07
resolutions: 540p ถึง 4K (10-bit)
aspect_ratios: unknown
duration_s: unknown
audio: unknown (มี reference voice คงเสียงตัวละคร)
start_frame: yes
end_frame: unknown
ref_images_max: 15
video_input: unknown
variants: 
tool_ids: 
best_for: ตัวละครสมจริง, 4K, ภาพอ้างอิงจำนวนมาก, ข้อความภาษาจีนในภาพ
installed: 2026-12-11
verified: partial
last_checked: 2026-12-11
sources: https://technologymagazine.com/globenewswire/3376813
---

## ความสามารถ
- Image-to-video, Reference-to-video
- ราคา $0.045/วิ (540p) ถึง $0.39/วิ (4K)

## วิธีเขียนพรอมต์
- โครงสร้าง: subject → action (1 แอ็กชันต่อช็อต) → setting → camera → lighting → style
- เรียกตัวละคร/สินค้าที่ซ้ำด้วยคำบรรยายเดิมทุกช็อต และแนบภาพอ้างอิงถ้าโมเดลรองรับ
- บทพูดไม่ใส่ในพรอมต์ภาพ ให้ใช้ช่อง dialogue/voiceover ของเครื่องมือ

## ข้อควรระวัง
- ยังเป็น Preview — ความยาวสูงสุดยังไม่ประกาศ
```

## โมเดล: wan-3-0

```markdown
---
id: wan-3-0
name: Wan 3.0
family: Wan
maker: Alibaba (Tongyi)
version: 3.0
released: 2026-08 (public beta)
resolutions: 480p, 720p, 1080p
aspect_ratios: unknown
duration_s: สูงสุด 30 (มี intelligent duration แนะนำความยาวเอง)
audio: yes (หลายภาษา)
start_frame: yes
end_frame: yes
ref_images_max: Omni-Reference 20 ชิ้น (ภาพ วิดีโอ เสียง เอกสาร เว็บ)
video_input: yes (ต่อความยาว)
variants: รุ่นก่อน Wan 2.7 (สูงสุด 15s)
tool_ids: API id wan3.0-video (Alibaba Cloud Model Studio / Qwen Cloud)
best_for: เปลี่ยนเอกสาร/สไลด์/เว็บเป็นคลิป 30 วิ, คงตัวละคร-สินค้า-เสียง
installed: 2026-12-11
verified: partial
last_checked: 2026-12-11
sources: https://alibabacloud.com/blog/alibaba-unveils-wan3-0-with-twice-as-long-video-outputs-from-a-richer-variety-of-inputs_603439 ; https://morphic.com/resources/models/wan-3-0
---

## ความสามารถ
- รับ text, image, video, audio พร้อมกัน + PDF/PPT/DOC/เว็บเพจ
- Video extension

## วิธีเขียนพรอมต์
- โครงสร้าง: subject → action (1 แอ็กชันต่อช็อต) → setting → camera → lighting → style
- เรียกตัวละคร/สินค้าที่ซ้ำด้วยคำบรรยายเดิมทุกช็อต และแนบภาพอ้างอิงถ้าโมเดลรองรับ
- บทพูดไม่ใส่ในพรอมต์ภาพ ให้ใช้ช่อง dialogue/voiceover ของเครื่องมือ

## ข้อควรระวัง
- ยัง beta: ต้องสมัครทดสอบ, ไม่ใช่ open weights
- อัตราส่วนยังไม่มีข้อมูลทางการ
```

## Preset: seedance25-cat-cinematic-vertical

```markdown
---
id: seedance25-cat-cinematic-vertical
name: Seedance 2.5 – แมวซีเนมาติก แนวตั้ง
model: seedance-2-5
use_for: หนังสั้นแมว TikTok/Reels (ตัวอย่าง แก้ได้)
aspect: 9:16
duration_s: 10
resolution: 720p
audio: on
camera: slow dolly-in, eye-level with the cat
lighting: warm golden hour, soft rim light
style_suffix: cinematic, shallow depth of field, subtle film grain, photoreal fur detail
negative: blurry, extra limbs, distorted face, on-screen text, watermark
---

Preset ตัวอย่างสำหรับใช้คู่ cat-film-studio — แก้ค่าได้ตามชอบ
```

## ไฟล์: references/not-installed.md

# โมเดลที่ไม่ติดตั้ง

| โมเดล | เหตุผล | ตรวจเมื่อ | แหล่ง |
|---|---|---|---|
| OpenAI Sora 2 / Sora 2 Pro | OpenAI ประกาศยุติ Sora (24 มี.ค. 2026): ปิดแอป 26 เม.ย. 2026 และปิด API ราว 24-25 ก.ย. 2026 | 2026-12-11 | https://en.wikipedia.org/wiki/Sora_(text-to-video_model) |
| Google Veo 4 | ยังไม่มีการเปิดตัวทางการ (ชื่อที่ชุมชนเรียกกัน) — DeepMind ยังระบุ Veo 3.1 เป็นรุ่นหลัก | 2026-12-11 | https://deepmind.google/models/veo/ ; https://pixverse.ai/en/blog/veo-4-release |

เมื่อโมเดลในตารางนี้เปิดตัวหรือกลับมาให้บริการ ให้ติดตั้งด้วยโหมดติดตั้งแล้วลบแถวนั้นออก


## ไฟล์: references/model-template.md

# เทมเพลตโปรไฟล์โมเดล (ติดตั้ง)

บันทึกเป็น `references/models/<id>.md` — ตระกูลละ 1 ไฟล์ เป็นรุ่นสูงสุดล่าสุด
ส่วนหัว (ระหว่าง `---`) เป็น `key: value` บรรทัดละค่า เพื่อให้ `scripts/library.py` อ่านได้ ค่าที่ไม่รู้ใส่ `unknown`

```markdown
---
id: kling-4-0
name: Kling 4.0
family: Kling
maker: Kuaishou
version: 4.0
released: 2026-10-15
resolutions: 720p, 1080p, 4K
aspect_ratios: 21:9, 16:9, 1:1, 9:16
duration_s: 3-30            # ช่วง "a-b" หรือรายการ "4, 6, 8"
audio: yes                  # yes / no / unknown
start_frame: yes
end_frame: yes
ref_images_max: 15
video_input: yes (แก้คลิปได้ 5 คลิป)
variants: Kling 4.0 Flash: 20s, 720p
tool_ids: vidiq=<id> ; API id <id>
best_for: ช็อตยาว 30 วิ, คีย์เฟรมหลายจุด
installed: 2026-12-11
verified: partial           # true / partial / false
last_checked: 2026-12-11
sources: <URL1> ; <URL2>
---

## ความสามารถ
- ฟีเจอร์เด่นที่ควรใช้ตอนเจน (คีย์เฟรม, multi-shot, extension, แก้คลิป, TTS ฯลฯ)

## วิธีเขียนพรอมต์
- โครงสร้างและเคล็ดลับเฉพาะโมเดล (เช่น ไวยากรณ์อ้างอิง @Video1)

## ข้อควรระวัง
- จุดอ่อน ข้อจำกัด ฟีเจอร์ที่ใช้ร่วมกันไม่ได้
```


## ไฟล์: references/preset-template.md

# เทมเพลต Preset

บันทึกเป็น `references/presets/<id>.md` ส่วนหัวเป็น `key: value` บรรทัดละค่า

```markdown
---
id: seedance25-cat-cinematic-vertical
name: Seedance 2.5 – แมวซีเนมาติก แนวตั้ง
model: seedance-2-5          # ต้องตรงกับ id ของโปรไฟล์ใน references/models
use_for: หนังสั้นแมว TikTok/Reels
aspect: 9:16
duration_s: 10
resolution: 720p
audio: on
camera: slow dolly-in, eye-level with the cat
lighting: warm golden hour, soft rim light
style_suffix: cinematic, shallow depth of field, film grain, photoreal fur detail
negative: blurry, extra limbs, distorted face, text, watermark
---

หมายเหตุเพิ่มเติม (ถ้ามี)
```

ค่าที่ผู้ใช้ไม่ได้ระบุ ให้ใส่ค่าเริ่มต้นของโมเดลและเติม `# ค่าเริ่มต้น` ท้ายบรรทัด


## ไฟล์: scripts/library.py

```python
#!/usr/bin/env python3
"""Model Gen Video library helper.

Usage (run from the skill folder):
  python scripts/library.py list                     # installed models + presets
  python scripts/library.py show <id>                # print one model/preset file
  python scripts/library.py new <id> "Name"          # create an empty model profile from the template
  python scripts/library.py validate                 # check fields + preset->model links
  python scripts/library.py check <model-id> [duration] [aspect] [resolution]
"""
import sys, re, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "references" / "models"
PRESETS = ROOT / "references" / "presets"
REQUIRED_MODEL = ["id", "name", "family", "version", "resolutions", "aspect_ratios",
                  "duration_s", "audio", "verified", "last_checked", "sources"]
REQUIRED_PRESET = ["id", "name", "model"]
FIELDS = ["id", "name", "family", "maker", "version", "released", "resolutions", "aspect_ratios",
          "duration_s", "audio", "start_frame", "end_frame", "ref_images_max", "video_input",
          "variants", "tool_ids", "best_for", "installed", "verified", "last_checked", "sources"]


def parse(path):
    text = path.read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---\n?(.*)", text, re.S)
    if not m:
        return {}, text
    meta = {}
    for line in m.group(1).splitlines():
        if ":" in line and not line.strip().startswith("#"):
            k, v = line.split(":", 1)
            meta[k.strip()] = v.split("  #")[0].strip().strip('"')
    return meta, m.group(2)


def load(folder):
    return {p.stem: parse(p) for p in sorted(folder.glob("*.md"))} if folder.exists() else {}


def cmd_list():
    models, presets = load(MODELS), load(PRESETS)
    print("== โมเดลที่ติดตั้ง ==")
    for k, (m, _) in models.items():
        flag = {"true": "", "partial": " (ยืนยันบางส่วน)"}.get(m.get("verified"), " (ยังไม่ยืนยัน)")
        print(f"- {k}: {m.get('name')} [{m.get('released')}] | {m.get('resolutions')} | "
              f"{m.get('duration_s')}s | เสียง:{m.get('audio')} | อ้างอิง:{m.get('ref_images_max')} | "
              f"{m.get('best_for','')}{flag}")
        if m.get("variants"):
            print(f"    รุ่นย่อย: {m['variants']}")
    print("\n== Preset ==")
    if not presets:
        print("- (ยังไม่มี)")
    for k, (p, _) in presets.items():
        print(f"- {k}: {p.get('name')} → {p.get('model')} | {p.get('aspect')} | "
              f"{p.get('duration_s')}s | {p.get('use_for','')}")


def cmd_show(i):
    for folder in (MODELS, PRESETS):
        p = folder / f"{i}.md"
        if p.exists():
            print(p.read_text(encoding="utf-8"))
            return
    sys.exit(f"ไม่พบ {i}")


def cmd_new(new, name):
    d = MODELS / f"{new}.md"
    if d.exists():
        sys.exit(f"{new} ติดตั้งอยู่แล้ว — แก้ไฟล์เดิมแทน (ตระกูลละไฟล์เดียว)")
    today = datetime.date.today().isoformat()
    vals = {f: "unknown" for f in FIELDS}
    vals.update(id=new, name=name, installed=today, last_checked=today, verified="false",
                variants="", tool_ids="", sources="")
    head = "\n".join(f"{f}: {vals[f]}" for f in FIELDS)
    d.write_text(f"---\n{head}\n---\n\n## ความสามารถ\n- \n\n## วิธีเขียนพรอมต์\n- \n\n## ข้อควรระวัง\n- \n",
                 encoding="utf-8")
    print(f"สร้าง {d.relative_to(ROOT)} แล้ว — เติมค่าจากการค้นเว็บ (ไม่รู้ใส่ unknown)")


def check(model, duration=None, aspect=None, res=None):
    problems = []
    if duration:
        spec = model.get("duration_s", "")
        nums = [int(x) for x in re.findall(r"\d+", spec.split("(")[0])]
        d = int(float(duration))
        if not nums:
            problems.append(f"ความยาวสูงสุดของโมเดลยังไม่ยืนยัน ({spec})")
        elif "สูงสุด" in spec and d > nums[0]:
            problems.append(f"ความยาว {d}s เกินสูงสุด {nums[0]}s")
        elif "-" in spec.split("(")[0] and len(nums) >= 2 and not (nums[0] <= d <= nums[1]):
            problems.append(f"ความยาว {d}s อยู่นอกช่วง {nums[0]}-{nums[1]}s")
        elif "," in spec.split("(")[0] and d not in nums:
            problems.append(f"ความยาว {d}s ไม่รองรับ (ได้เฉพาะ {nums})")
    ar = model.get("aspect_ratios", "")
    if aspect and ":" in ar and aspect not in ar:
        problems.append(f"อัตราส่วน {aspect} ไม่อยู่ใน {ar}")
    rs = model.get("resolutions", "")
    if res and rs != "unknown" and res.lower() not in rs.lower():
        problems.append(f"ความละเอียด {res} ไม่อยู่ใน {rs}")
    return problems


def cmd_check(mid, *args):
    models = load(MODELS)
    if mid not in models:
        sys.exit(f"ไม่พบ {mid}")
    probs = check(models[mid][0], *args)
    print("ผ่าน" if not probs else "\n".join("⚠️ " + p for p in probs))


def cmd_validate():
    models, presets = load(MODELS), load(PRESETS)
    errs, fams = [], {}
    for k, (m, _) in models.items():
        errs += [f"{k}: ขาด {f}" for f in REQUIRED_MODEL if not m.get(f)]
        if m.get("id") != k:
            errs.append(f"{k}: id ไม่ตรงชื่อไฟล์")
        fams.setdefault(m.get("family"), []).append(k)
    for fam, ks in fams.items():
        if len(ks) > 1 and fam != "Wan":  # HappyWan is a platform-specific Wan variant
            errs.append(f"ตระกูล {fam} มีหลายไฟล์ {ks} — ควรเหลือรุ่นล่าสุดไฟล์เดียว")
    for k, (p, _) in presets.items():
        errs += [f"preset {k}: ขาด {f}" for f in REQUIRED_PRESET if not p.get(f)]
        if p.get("model") not in models:
            errs.append(f"preset {k}: อ้างโมเดล {p.get('model')} ที่ไม่ได้ติดตั้ง")
        else:
            errs += [f"preset {k}: {e}" for e in
                     check(models[p["model"]][0], p.get("duration_s"), p.get("aspect"), p.get("resolution"))]
    print("ผ่านทั้งหมด" if not errs else "\n".join(errs))
    sys.exit(1 if errs else 0)


if __name__ == "__main__":
    a = sys.argv[1:]
    cmds = {"list": cmd_list, "show": cmd_show, "new": cmd_new,
            "validate": cmd_validate, "check": cmd_check}
    if not a or a[0] not in cmds:
        print(__doc__)
        sys.exit(1)
    cmds[a[0]](*a[1:])
```
