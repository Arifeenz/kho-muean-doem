# Security: ก่อนต่อ blockchain ต้องทำตามนี้

POC ตอนนี้**โกงได้** เพราะคำตอบของทุกออเดอร์ (`usual` และ `twist` ใน `src/game/customers.ts`) ถูกส่งไปที่เบราว์เซอร์ และความสนิทเก็บใน localStorage ที่แก้ได้เอง เปิด DevTools ก็เห็นหมด
ใช้ทดสอบความสนุกได้ แต่**ห้ามต่อกับการ mint จนกว่าจะทำครบทุกข้อด้านล่าง**

## 1. Server เป็นคนตัดสินผลทั้งหมด

- `GET /api/customer` คืนแค่ `{ customerId, audioUrl, look, name, region }` ไม่มีคำตอบ
- `POST /api/serve` รับ `{ customerId, type, chili, peanut }` แล้ว server เรียก `grade()` จาก `rules.ts` และบันทึกผลลง DB
- ข้อความบทพูดส่งให้เฉพาะตอนกด "ดูข้อความ" (`POST /api/reveal`) และ server บันทึกไว้ว่าเปิดแล้ว
- ไฟล์เสียงตั้งชื่อแบบสุ่ม ไม่บอกคำตอบในชื่อไฟล์

## 2. Server เป็นคนจับเวลา

- บันทึกเวลาที่ส่งลูกค้าออกไป และเวลาที่เสิร์ฟ คำนวณความอดทนจากเวลาของ server เท่านั้น
- เสิร์ฟเร็วผิดปกติ (เช่น ไม่ถึง 1 วินาทีหลังเริ่มเสียง) ให้ถือว่าเป็นบอท
- ลูกค้า 1 คนเสิร์ฟได้ครั้งเดียว, มี rate limit ต่อ session

## 3. ความสนิทและสิทธิ์ลูกค้ารู้ใจคำนวณจาก DB เท่านั้น

`bondDelta()` / `applyBond()` / `levelOf()` เรียกที่ server จากผลที่บันทึกไว้ ห้ามเชื่อค่าที่ client ส่งมา และห้ามใช้ localStorage เป็นหลักฐานในการ claim

## 4. Mint

- ERC-1155 จาก OpenZeppelin (AccessControl + Pausable + Supply) ไม่เขียน logic สิทธิ์เอง
- `MINTER_ROLE` ให้ wallet ของ server เพียงตัวเดียว ผู้เล่นเรียก mint เองไม่ได้
- ผู้เล่นเซ็นข้อความพิสูจน์ว่าเป็นเจ้าของ wallet (ไม่เสีย gas) แล้ว server ตรวจสิทธิ์และ mint ให้
- จำกัดจำนวนสูงสุดต่อการ์ด, 1 wallet claim ลูกค้าคนเดิมได้ครั้งเดียว
- เทส Foundry อย่างน้อย: คนอื่น mint ไม่ได้, claim ซ้ำไม่ได้, เกินจำนวนสูงสุดไม่ได้, pause แล้ว mint ไม่ได้
- ใช้ KUB **testnet** ก่อนเสมอ

## 5. Secrets

- private key ของ wallet ที่ mint, API key ของ LLM และ ElevenLabs อยู่ใน env ฝั่ง server เท่านั้น
- ห้ามใส่ความลับในตัวแปรที่ขึ้นต้นด้วย `NEXT_PUBLIC_`
- ห้าม commit `.env*` (อยู่ใน `.gitignore` แล้ว) ถ้าเผลอ commit key ให้ถือว่ารั่วแล้ว เปลี่ยน key ใหม่ทันที
- wallet owner ของ contract กับ wallet ที่ mint ต้องเป็นคนละอัน wallet ที่ mint ใส่ KUB แค่พอจ่าย gas
