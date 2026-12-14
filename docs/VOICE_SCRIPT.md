# Voice Script: เสียงลูกค้าทั้งหมด

> ไฟล์นี้สร้างอัตโนมัติจาก `src/game/customers.ts` ด้วย `npm run voice-script` อย่าแก้ไฟล์นี้ตรงๆ ให้แก้บทในโค้ดแล้วรันคำสั่งใหม่

ลูกค้า 12 คน × 8 ประโยค = 96 ไฟล์ · ข้อความรวมราว 2,741 ตัวอักษร

## วิธีใช้

1. สร้างเสียงของลูกค้า 1 คนบน ElevenLabs (ดูขั้นตอนด้านล่าง) ใช้เสียงเดียวกันทุกประโยคของคนนั้น
2. ดาวน์โหลดเป็น **MP3** แล้วตั้งชื่อไฟล์ตามคอลัมน์ "ไฟล์" ทุกตัวอักษร
3. วางไฟล์ใน `public/audio/`
4. ใน `src/game/customers.ts` ใส่ `voiced: true` ให้ลูกค้าคนนั้น
5. ประโยคไหนยังไม่มีไฟล์ เกมจะใช้เสียงเบราว์เซอร์แทนเฉพาะประโยคนั้น ไม่พัง

**ลำดับ 1** คือประโยคที่ได้ยินบ่อยและสำคัญกับการเล่น ทำก่อน · **ลำดับ 2** ทำทีหลังได้

**เริ่มจาก 4 คนแรก** (ลุงสมบัติ, บังหมาน, พี่นิด, Emma) เพราะเป็นลูกค้าวันแรก เพื่อนที่มาเทสจะเจอคนกลุ่มนี้ก่อน

## ขั้นตอนบน ElevenLabs

**สร้างเสียงตัวละคร (ทำครั้งเดียวต่อคน)**
- Voices → **Voice Design** → วาง Voice Design prompt ของลูกค้าคนนั้น → ฟังตัวอย่าง เลือกอันที่ใช่ → Save ตั้งชื่อตาม id เช่น `isan-somboon`
- ถ้ามีเสียงจริงของคนในภาคนั้น (อัดได้รับอนุญาตแล้ว) ใช้ **Instant Voice Clone** จะได้สำเนียงใกล้ของจริงกว่ามาก

**สร้างประโยค**
- Text to Speech → เลือกเสียงของลูกค้า → model **Eleven v3** (ใส่อารมณ์ได้ดีที่สุด)
- ใส่ป้ายอารมณ์ภาษาอังกฤษในวงเล็บเหลี่ยมนำหน้าประโยคได้ เช่น `[cheerful]`, `[annoyed]`, `[sighs]`, `[laughs]` แนะนำ:
  - say / regular / usual / twist → `[friendly]` หรือตามนิสัยลูกค้า
  - ok / known → `[happy]` · bad → `[disappointed]` · annoy → `[annoyed]`
- ตั้ง Stability ต่ำหน่อย (ราว 40–50%) เสียงจะมีอารมณ์มากขึ้น
- ถ้าความเร็วไม่ได้ ปรับ Speed แทนการแก้บท
- **กด Generate 2–3 รอบแล้วเลือกอันที่ดีที่สุด** โดยเฉพาะคำภาษาถิ่น บางครั้งออกเสียงเพี้ยน

**เช็กก่อนใช้**
- เสียง AI ส่วนใหญ่จะออกมาเป็นสำเนียงกลางที่พูดคำถิ่น ให้คนในภาคนั้นฟังก่อนใส่เกม
- คำถิ่นที่ AI อ่านผิดบ่อย ลองเขียนตามเสียงที่ได้ยินจริงแทน แล้วแก้ใน `customers.ts` ให้ตรงกัน
- ตัดเสียงเงียบหัวท้ายให้สั้น ไม่เกินครึ่งวินาที

## บทของลูกค้าแต่ละคน

### 1. ลุงสมบัติ · อีสาน

- **คือใคร:** ชาย ~60 ปี ชาวนาอีสาน
- **โทนเสียง:** อบอุ่น เสียงแหบนิดๆ พูดช้า สบายๆ ชอบกินเผ็ดเป็นชีวิตจิตใจ
- **Voice Design prompt:** A Thai man in his 60s, a rice farmer from rural northeast Thailand. Warm, slightly raspy, low voice. Speaks slowly and relaxed, friendly and easygoing.

| ลำดับ | ไฟล์ | ใช้ตอน | บท |
|---|---|---|---|
| 1 | `isan-somboon-say.mp3` | ลูกค้าใหม่ สั่งเต็ม | เอาตำปูปลาแดกจานหนึ่งเด้อ เผ็ดห้าเม็ดเลย ใส่ถั่วนำเด้อ |
| 1 | `isan-somboon-regular.mp3` | ขาประจำ | ตำปูปลาแดกคือเก่าเด้อ |
| 1 | `isan-somboon-twist.mp3` | เหมือนเดิม แต่... | คือเก่าเด้อ แต่มื้อนี้บ่เผ็ดเลย ท้องบ่ดี |
| 1 | `isan-somboon-usual.mp3` | รู้ใจ: ขอเหมือนเดิม | เอาคือเก่าเด้อ |
| 2 | `isan-somboon-ok.mp3` | ชม (เสิร์ฟถูก) | แซ่บหลาย ขอบใจเด้อ |
| 2 | `isan-somboon-known.mp3` | ชม + กลายเป็นลูกค้ารู้ใจ | แซ่บหลาย มื้อหน้าเอาคือเก่าเลยเด้อ |
| 2 | `isan-somboon-bad.mp3` | บ่น (เสิร์ฟผิด) | บ่แม่นที่สั่งเด้อ |
| 2 | `isan-somboon-annoy.mp3` | หัวร้อน (ขอฟังซ้ำบ่อย) | ฟังบ่ทันบ้อ บอกไปแล้วเด้อ |

### 2. บังหมาน · ใต้

- **คือใคร:** ชาย ~35 ปี คนใต้ ยะลา/ปัตตานี
- **โทนเสียง:** พูดเร็ว เสียงดัง ร่าเริง เป็นกันเอง
- **Voice Design prompt:** A Thai man in his mid 30s from southern Thailand. Energetic, cheerful, loud and fast-talking, friendly street-market regular.

| ลำดับ | ไฟล์ | ใช้ตอน | บท |
|---|---|---|---|
| 1 | `south-man-say.mp3` | ลูกค้าใหม่ สั่งเต็ม | ขอตำไทยหนึ่งจาน เผ็ดสามเม็ด ใส่ถั่วด้วยหนิ ทำให้หรอยๆ นะ |
| 1 | `south-man-regular.mp3` | ขาประจำ | ตำไทยเหมือนเดิมหนิ |
| 1 | `south-man-twist.mp3` | เหมือนเดิม แต่... | เอาเหมือนเดิม แต่วันนี้ไม่ต้องใส่ถั่วนะ |
| 1 | `south-man-usual.mp3` | รู้ใจ: ขอเหมือนเดิม | เอาเหมือนเดิมหนิ |
| 2 | `south-man-ok.mp3` | ชม (เสิร์ฟถูก) | หรอยจังหู |
| 2 | `south-man-known.mp3` | ชม + กลายเป็นลูกค้ารู้ใจ | หรอยจังหู คราวหน้าเอาเหมือนเดิมหนิ |
| 2 | `south-man-bad.mp3` | บ่น (เสิร์ฟผิด) | ไม่ใช่ที่สั่งหนิ |
| 2 | `south-man-annoy.mp3` | หัวร้อน (ขอฟังซ้ำบ่อย) | ฟังไม่ทันพรือ บอกแล้วหนิ |

### 3. พี่นิด · ภาคกลาง

- **คือใคร:** หญิง ~30 ปี พนักงานออฟฟิศกรุงเทพ
- **โทนเสียง:** สดใส สุภาพ ชัดเจน รีบนิดๆ ช่วงพักเที่ยง
- **Voice Design prompt:** A Thai woman around 30, Bangkok office worker on her lunch break. Bright, polite and clear, speaks at a brisk pace.

| ลำดับ | ไฟล์ | ใช้ตอน | บท |
|---|---|---|---|
| 1 | `cen-nid-say.mp3` | ลูกค้าใหม่ สั่งเต็ม | ขอตำไทยจานนึงค่ะ เผ็ดสองเม็ด ไม่ใส่ถั่วนะคะ |
| 1 | `cen-nid-regular.mp3` | ขาประจำ | ตำไทยแบบเดิมนะคะ |
| 1 | `cen-nid-twist.mp3` | เหมือนเดิม แต่... | เหมือนเดิมค่ะ แต่วันนี้ขอเผ็ดสี่เม็ดเลย อยากเผ็ด |
| 1 | `cen-nid-usual.mp3` | รู้ใจ: ขอเหมือนเดิม | ขอเหมือนเดิมนะ |
| 2 | `cen-nid-ok.mp3` | ชม (เสิร์ฟถูก) | อร่อยมาก ขอบคุณนะ |
| 2 | `cen-nid-known.mp3` | ชม + กลายเป็นลูกค้ารู้ใจ | อร่อยมาก ต่อไปขอเหมือนเดิมเลยนะ |
| 2 | `cen-nid-bad.mp3` | บ่น (เสิร์ฟผิด) | ไม่ใช่ที่สั่งนะ |
| 2 | `cen-nid-annoy.mp3` | หัวร้อน (ขอฟังซ้ำบ่อย) | ฟังดีๆ หน่อยสิ |

### 4. Emma · ลูกค้าต่างชาติ

- **คือใคร:** หญิง ~25 ปี นักท่องเที่ยว
- **โทนเสียง:** ร่าเริง ตื่นเต้นกับอาหารไทย พูดช้าและชัดเพราะกลัวแม่ค้าไม่เข้าใจ
- **Voice Design prompt:** A cheerful young British woman in her mid 20s, a tourist excited about Thai food. Speaks slowly and clearly, warm and friendly.

| ลำดับ | ไฟล์ | ใช้ตอน | บท |
|---|---|---|---|
| 1 | `en-emma-say.mp3` | ลูกค้าใหม่ สั่งเต็ม | One Thai papaya salad, not spicy at all please. With peanuts, thanks! |
| 1 | `en-emma-regular.mp3` | ขาประจำ | Thai papaya salad like last time, please. |
| 1 | `en-emma-twist.mp3` | เหมือนเดิม แต่... | The usual, but no peanuts today. |
| 1 | `en-emma-usual.mp3` | รู้ใจ: ขอเหมือนเดิม | The usual, please! |
| 2 | `en-emma-ok.mp3` | ชม (เสิร์ฟถูก) | Wow, delicious! Thank you! |
| 2 | `en-emma-known.mp3` | ชม + กลายเป็นลูกค้ารู้ใจ | Perfect! Next time I will just say the usual. |
| 2 | `en-emma-bad.mp3` | บ่น (เสิร์ฟผิด) | Hmm, that is not what I ordered. |
| 2 | `en-emma-annoy.mp3` | หัวร้อน (ขอฟังซ้ำบ่อย) | Seriously? I already told you. |

### 5. ป้าคำแก้ว · เหนือ

- **คือใคร:** หญิง ~55 ปี คนเหนือ
- **โทนเสียง:** นุ่มนวล อ่อนหวาน พูดช้า ลากเสียงแบบคนเหนือ
- **Voice Design prompt:** A Thai woman in her mid 50s from northern Thailand. Very soft, gentle and sweet voice, speaks slowly with a melodic, drawn-out rhythm.

| ลำดับ | ไฟล์ | ใช้ตอน | บท |
|---|---|---|---|
| 1 | `north-kamkaew-say.mp3` | ลูกค้าใหม่ สั่งเต็ม | เอาตำไทยจานนึงเจ้า บ่เอาเผ็ดเลยเน้อ ใส่ถั่วเน้อเจ้า |
| 1 | `north-kamkaew-regular.mp3` | ขาประจำ | ตำไทยเหมือนเก่าเจ้า |
| 1 | `north-kamkaew-twist.mp3` | เหมือนเดิม แต่... | เหมือนเก่าเจ้า แต่วันนี้บ่เอาถั่วเน้อ |
| 1 | `north-kamkaew-usual.mp3` | รู้ใจ: ขอเหมือนเดิม | เอาเหมือนเก่าเน้อ |
| 2 | `north-kamkaew-ok.mp3` | ชม (เสิร์ฟถูก) | ลำแต้ๆ เจ้า |
| 2 | `north-kamkaew-known.mp3` | ชม + กลายเป็นลูกค้ารู้ใจ | ลำแต้ๆ เตื่อหน้าเอาเหมือนเก่าเน้อ |
| 2 | `north-kamkaew-bad.mp3` | บ่น (เสิร์ฟผิด) | บ่ใช่อันที่สั่งเน้อ |
| 2 | `north-kamkaew-annoy.mp3` | หัวร้อน (ขอฟังซ้ำบ่อย) | บ่ได้ยินกา อู้ไปแล้วเน้อ |

### 6. น้องมายด์ · ไทยคำอังกฤษคำ

- **คือใคร:** หญิง ~20 ปี นักศึกษา
- **โทนเสียง:** พูดเร็ว สดใส วัยรุ่น ติดคำอังกฤษ
- **Voice Design prompt:** A trendy Thai university student around 20. Upbeat, fast-talking, playful, mixes English words into Thai sentences naturally.

| ลำดับ | ไฟล์ | ใช้ตอน | บท |
|---|---|---|---|
| 1 | `mix-mind-say.mp3` | ลูกค้าใหม่ สั่งเต็ม | ขอ Som Tum Thai one plate ค่ะ spicy level two, no peanut นะคะ |
| 1 | `mix-mind-regular.mp3` | ขาประจำ | Som Tum Thai เหมือนเดิมค่ะ |
| 1 | `mix-mind-twist.mp3` | เหมือนเดิม แต่... | same same ค่ะ แต่วันนี้ add peanut ด้วยนะคะ |
| 1 | `mix-mind-usual.mp3` | รู้ใจ: ขอเหมือนเดิม | ขอ the usual เหมือนเดิมนะคะ |
| 2 | `mix-mind-ok.mp3` | ชม (เสิร์ฟถูก) | Perfect เลยค่ะ อร่อยมาก |
| 2 | `mix-mind-known.mp3` | ชม + กลายเป็นลูกค้ารู้ใจ | Perfect เลยค่ะ next time ขอ the usual นะคะ |
| 2 | `mix-mind-bad.mp3` | บ่น (เสิร์ฟผิด) | ไม่ใช่ที่สั่งอะค่ะ |
| 2 | `mix-mind-annoy.mp3` | หัวร้อน (ขอฟังซ้ำบ่อย) | ฟังดีๆ ได้มั้ยคะ seriously |

### 7. แม่ใหญ่บุญมา · อีสาน

- **คือใคร:** หญิง ~70 ปี ยายอีสาน
- **โทนเสียง:** ใจดี พูดช้ามาก เสียงสั่นนิดๆ เรียกแม่ค้าว่าลูก
- **Voice Design prompt:** A kind Thai grandmother in her 70s from rural northeast Thailand. Very slow, gentle, slightly shaky elderly voice, caring and motherly.

| ลำดับ | ไฟล์ | ใช้ตอน | บท |
|---|---|---|---|
| 1 | `isan-boonma-say.mp3` | ลูกค้าใหม่ สั่งเต็ม | ตำปูจานหนึ่ง เผ็ดสามเม็ดพอ บ่ใส่ถั่วเด้อลูก |
| 1 | `isan-boonma-regular.mp3` | ขาประจำ | ตำปูคือเก่าเด้อลูก |
| 1 | `isan-boonma-twist.mp3` | เหมือนเดิม แต่... | คือเก่าเด้อลูก แต่ใส่ถั่วนำแหน่ |
| 1 | `isan-boonma-usual.mp3` | รู้ใจ: ขอเหมือนเดิม | เอาคือเก่าเด้อ |
| 2 | `isan-boonma-ok.mp3` | ชม (เสิร์ฟถูก) | แซ่บหลาย ขอบใจเด้อ |
| 2 | `isan-boonma-known.mp3` | ชม + กลายเป็นลูกค้ารู้ใจ | แซ่บหลาย มื้อหน้าเอาคือเก่าเลยเด้อ |
| 2 | `isan-boonma-bad.mp3` | บ่น (เสิร์ฟผิด) | บ่แม่นที่สั่งเด้อ |
| 2 | `isan-boonma-annoy.mp3` | หัวร้อน (ขอฟังซ้ำบ่อย) | ฟังบ่ทันบ้อ บอกไปแล้วเด้อ |

### 8. ก๊ะเยาะ · ใต้

- **คือใคร:** หญิง ~40 ปี แม่ค้าตลาดภาคใต้
- **โทนเสียง:** กระฉับกระเฉง มั่นใจ พูดห้วนสั้นแบบคนใต้
- **Voice Design prompt:** A confident Thai woman in her 40s, a market vendor from southern Thailand. Brisk, direct, short sentences, lively.

| ลำดับ | ไฟล์ | ใช้ตอน | บท |
|---|---|---|---|
| 1 | `south-yoh-say.mp3` | ลูกค้าใหม่ สั่งเต็ม | ตำปูปลาร้าหนึ่งจานนะ เผ็ดหนึ่งเม็ดพอ ไม่ต้องใส่ถั่วหนิ |
| 1 | `south-yoh-regular.mp3` | ขาประจำ | ตำปูปลาร้าเหมือนเดิมนะ |
| 1 | `south-yoh-twist.mp3` | เหมือนเดิม แต่... | เหมือนเดิมนะ แต่วันนี้เอาตำไทยแทนหนิ |
| 1 | `south-yoh-usual.mp3` | รู้ใจ: ขอเหมือนเดิม | เอาเหมือนเดิมหนิ |
| 2 | `south-yoh-ok.mp3` | ชม (เสิร์ฟถูก) | หรอยจังหู |
| 2 | `south-yoh-known.mp3` | ชม + กลายเป็นลูกค้ารู้ใจ | หรอยจังหู คราวหน้าเอาเหมือนเดิมหนิ |
| 2 | `south-yoh-bad.mp3` | บ่น (เสิร์ฟผิด) | ไม่ใช่ที่สั่งหนิ |
| 2 | `south-yoh-annoy.mp3` | หัวร้อน (ขอฟังซ้ำบ่อย) | ฟังไม่ทันพรือ บอกแล้วหนิ |

### 9. Mike · ลูกค้าต่างชาติ

- **คือใคร:** ชาย ~30 ปี แบ็กแพ็กเกอร์
- **โทนเสียง:** สบายๆ ชิลๆ เป็นกันเอง
- **Voice Design prompt:** A relaxed American backpacker around 30. Laid-back, casual and friendly, medium pace.

| ลำดับ | ไฟล์ | ใช้ตอน | บท |
|---|---|---|---|
| 1 | `en-mike-say.mp3` | ลูกค้าใหม่ สั่งเต็ม | Hi! Can I get papaya salad with crab? Like four chilies. No peanuts please, I am allergic. |
| 1 | `en-mike-regular.mp3` | ขาประจำ | Crab papaya salad, same as before! |
| 1 | `en-mike-twist.mp3` | เหมือนเดิม แต่... | The usual, but go easy today, just one chili. |
| 1 | `en-mike-usual.mp3` | รู้ใจ: ขอเหมือนเดิม | The usual, please! |
| 2 | `en-mike-ok.mp3` | ชม (เสิร์ฟถูก) | Wow, delicious! Thank you! |
| 2 | `en-mike-known.mp3` | ชม + กลายเป็นลูกค้ารู้ใจ | Perfect! Next time I will just say the usual. |
| 2 | `en-mike-bad.mp3` | บ่น (เสิร์ฟผิด) | Hmm, that is not what I ordered. |
| 2 | `en-mike-annoy.mp3` | หัวร้อน (ขอฟังซ้ำบ่อย) | Seriously? I already told you. |

### 10. อ้ายจ๋อม · เหนือ

- **คือใคร:** ชาย ~30 ปี คนเหนือ
- **โทนเสียง:** สุภาพ เรียบๆ ใจเย็น พูดเบา
- **Voice Design prompt:** A polite, calm Thai man around 30 from northern Thailand. Soft-spoken, gentle, unhurried.

| ลำดับ | ไฟล์ | ใช้ตอน | บท |
|---|---|---|---|
| 1 | `north-jom-say.mp3` | ลูกค้าใหม่ สั่งเต็ม | ตำปูจานนึงครับ เผ็ดสี่เม็ดเน้อ บ่ใส่ถั่วครับ |
| 1 | `north-jom-regular.mp3` | ขาประจำ | ตำปูเหมือนเก่าครับ |
| 1 | `north-jom-twist.mp3` | เหมือนเดิม แต่... | เหมือนเก่าครับ แต่เผ็ดสองเม็ดพอเน้อ |
| 1 | `north-jom-usual.mp3` | รู้ใจ: ขอเหมือนเดิม | เอาเหมือนเก่าเน้อ |
| 2 | `north-jom-ok.mp3` | ชม (เสิร์ฟถูก) | ลำแต้ๆ เจ้า |
| 2 | `north-jom-known.mp3` | ชม + กลายเป็นลูกค้ารู้ใจ | ลำแต้ๆ เตื่อหน้าเอาเหมือนเก่าเน้อ |
| 2 | `north-jom-bad.mp3` | บ่น (เสิร์ฟผิด) | บ่ใช่อันที่สั่งเน้อ |
| 2 | `north-jom-annoy.mp3` | หัวร้อน (ขอฟังซ้ำบ่อย) | บ่ได้ยินกา อู้ไปแล้วเน้อ |

### 11. น้องต้น · อีสาน

- **คือใคร:** ชาย ~17 ปี วัยรุ่นอีสาน
- **โทนเสียง:** ซน พลังเยอะ พูดเร็ว หิว
- **Voice Design prompt:** An energetic Thai teenage boy around 17 from northeast Thailand. Playful, fast, hungry and excited.

| ลำดับ | ไฟล์ | ใช้ตอน | บท |
|---|---|---|---|
| 1 | `isan-ton-say.mp3` | ลูกค้าใหม่ สั่งเต็ม | เอาตำไทยเด้อ เผ็ดสองเม็ด ใส่ถั่วหลายๆ เด้อ |
| 1 | `isan-ton-regular.mp3` | ขาประจำ | ตำไทยคือเก่าเด้อ |
| 1 | `isan-ton-twist.mp3` | เหมือนเดิม แต่... | คือเก่าเด้อ แต่เปลี่ยนเป็นตำปูแหน่ |
| 1 | `isan-ton-usual.mp3` | รู้ใจ: ขอเหมือนเดิม | เอาคือเก่าเด้อ |
| 2 | `isan-ton-ok.mp3` | ชม (เสิร์ฟถูก) | แซ่บหลาย ขอบใจเด้อ |
| 2 | `isan-ton-known.mp3` | ชม + กลายเป็นลูกค้ารู้ใจ | แซ่บหลาย มื้อหน้าเอาคือเก่าเลยเด้อ |
| 2 | `isan-ton-bad.mp3` | บ่น (เสิร์ฟผิด) | บ่แม่นที่สั่งเด้อ |
| 2 | `isan-ton-annoy.mp3` | หัวร้อน (ขอฟังซ้ำบ่อย) | ฟังบ่ทันบ้อ บอกไปแล้วเด้อ |

### 12. พี่โต้ง · ภาคกลาง

- **คือใคร:** ชาย ~35 ปี คนกรุงเทพ
- **โทนเสียง:** ลังเล เปลี่ยนใจกลางประโยค ตลกนิดๆ
- **Voice Design prompt:** A Thai man in his mid 30s from Bangkok. Indecisive and a little comedic, changes his mind mid-sentence, medium-fast pace.

| ลำดับ | ไฟล์ | ใช้ตอน | บท |
|---|---|---|---|
| 1 | `cen-tong-say.mp3` | ลูกค้าใหม่ สั่งเต็ม | ตำไทยเผ็ดสามเม็ด เอ้ย ไม่เอาดีกว่า เปลี่ยนเป็นตำปู ใส่ถั่วด้วยนะ |
| 1 | `cen-tong-regular.mp3` | ขาประจำ | ตำปูแบบเดิมครับ |
| 1 | `cen-tong-twist.mp3` | เหมือนเดิม แต่... | เหมือนเดิมครับ แต่ไม่ใส่ถั่วนะวันนี้ |
| 1 | `cen-tong-usual.mp3` | รู้ใจ: ขอเหมือนเดิม | ขอเหมือนเดิมนะ |
| 2 | `cen-tong-ok.mp3` | ชม (เสิร์ฟถูก) | อร่อยมาก ขอบคุณนะ |
| 2 | `cen-tong-known.mp3` | ชม + กลายเป็นลูกค้ารู้ใจ | อร่อยมาก ต่อไปขอเหมือนเดิมเลยนะ |
| 2 | `cen-tong-bad.mp3` | บ่น (เสิร์ฟผิด) | ไม่ใช่ที่สั่งนะ |
| 2 | `cen-tong-annoy.mp3` | หัวร้อน (ขอฟังซ้ำบ่อย) | ฟังดีๆ หน่อยสิ |
