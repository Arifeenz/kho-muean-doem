/**
 * Generates docs/VOICE_SCRIPT.md from the game data, so the recording script always
 * matches what customers actually say. Run after changing any line or adding a customer:
 *
 *   npm run voice-script
 */
import { writeFileSync } from "node:fs";
import { CUSTOMERS, REGIONS } from "../src/game/customers";
import type { Customer } from "../src/game/types";

/** Voice direction per customer. Voice Design prompts are in English (ElevenLabs works best that way). */
const VOICES: Record<string, { who: string; tone: string; design: string }> = {
  "isan-somboon": {
    who: "ชาย ~60 ปี ชาวนาอีสาน",
    tone: "อบอุ่น เสียงแหบนิดๆ พูดช้า สบายๆ ชอบกินเผ็ดเป็นชีวิตจิตใจ",
    design: "A Thai man in his 60s, a rice farmer from rural northeast Thailand. Warm, slightly raspy, low voice. Speaks slowly and relaxed, friendly and easygoing.",
  },
  "south-man": {
    who: "ชาย ~35 ปี คนใต้ ยะลา/ปัตตานี",
    tone: "พูดเร็ว เสียงดัง ร่าเริง เป็นกันเอง",
    design: "A Thai man in his mid 30s from southern Thailand. Energetic, cheerful, loud and fast-talking, friendly street-market regular.",
  },
  "cen-nid": {
    who: "หญิง ~30 ปี พนักงานออฟฟิศกรุงเทพ",
    tone: "สดใส สุภาพ ชัดเจน รีบนิดๆ ช่วงพักเที่ยง",
    design: "A Thai woman around 30, Bangkok office worker on her lunch break. Bright, polite and clear, speaks at a brisk pace.",
  },
  "en-emma": {
    who: "หญิง ~25 ปี นักท่องเที่ยว",
    tone: "ร่าเริง ตื่นเต้นกับอาหารไทย พูดช้าและชัดเพราะกลัวแม่ค้าไม่เข้าใจ",
    design: "A cheerful young British woman in her mid 20s, a tourist excited about Thai food. Speaks slowly and clearly, warm and friendly.",
  },
  "north-kamkaew": {
    who: "หญิง ~55 ปี คนเหนือ",
    tone: "นุ่มนวล อ่อนหวาน พูดช้า ลากเสียงแบบคนเหนือ",
    design: "A Thai woman in her mid 50s from northern Thailand. Very soft, gentle and sweet voice, speaks slowly with a melodic, drawn-out rhythm.",
  },
  "mix-mind": {
    who: "หญิง ~20 ปี นักศึกษา",
    tone: "พูดเร็ว สดใส วัยรุ่น ติดคำอังกฤษ",
    design: "A trendy Thai university student around 20. Upbeat, fast-talking, playful, mixes English words into Thai sentences naturally.",
  },
  "isan-boonma": {
    who: "หญิง ~70 ปี ยายอีสาน",
    tone: "ใจดี พูดช้ามาก เสียงสั่นนิดๆ เรียกแม่ค้าว่าลูก",
    design: "A kind Thai grandmother in her 70s from rural northeast Thailand. Very slow, gentle, slightly shaky elderly voice, caring and motherly.",
  },
  "south-yoh": {
    who: "หญิง ~40 ปี แม่ค้าตลาดภาคใต้",
    tone: "กระฉับกระเฉง มั่นใจ พูดห้วนสั้นแบบคนใต้",
    design: "A confident Thai woman in her 40s, a market vendor from southern Thailand. Brisk, direct, short sentences, lively.",
  },
  "en-mike": {
    who: "ชาย ~30 ปี แบ็กแพ็กเกอร์",
    tone: "สบายๆ ชิลๆ เป็นกันเอง",
    design: "A relaxed American backpacker around 30. Laid-back, casual and friendly, medium pace.",
  },
  "north-jom": {
    who: "ชาย ~30 ปี คนเหนือ",
    tone: "สุภาพ เรียบๆ ใจเย็น พูดเบา",
    design: "A polite, calm Thai man around 30 from northern Thailand. Soft-spoken, gentle, unhurried.",
  },
  "isan-ton": {
    who: "ชาย ~17 ปี วัยรุ่นอีสาน",
    tone: "ซน พลังเยอะ พูดเร็ว หิว",
    design: "An energetic Thai teenage boy around 17 from northeast Thailand. Playful, fast, hungry and excited.",
  },
  "cen-tong": {
    who: "ชาย ~35 ปี คนกรุงเทพ",
    tone: "ลังเล เปลี่ยนใจกลางประโยค ตลกนิดๆ",
    design: "A Thai man in his mid 30s from Bangkok. Indecisive and a little comedic, changes his mind mid-sentence, medium-fast pace.",
  },
};

const LINES: { key: string; label: string; get: (c: Customer) => string }[] = [
  { key: "say", label: "ลูกค้าใหม่ สั่งเต็ม", get: (c) => c.say },
  { key: "regular", label: "ขาประจำ", get: (c) => c.regularLine },
  { key: "twist", label: "เหมือนเดิม แต่...", get: (c) => c.twist.text },
  { key: "usual", label: "รู้ใจ: ขอเหมือนเดิม", get: (c) => REGIONS[c.region].usual },
  { key: "ok", label: "ชม (เสิร์ฟถูก)", get: (c) => REGIONS[c.region].ok },
  { key: "known", label: "ชม + กลายเป็นลูกค้ารู้ใจ", get: (c) => REGIONS[c.region].known },
  { key: "bad", label: "บ่น (เสิร์ฟผิด)", get: (c) => REGIONS[c.region].bad },
  { key: "annoy", label: "หัวร้อน (ขอฟังซ้ำบ่อย)", get: (c) => REGIONS[c.region].annoy },
];

const PRIORITY = new Set(["say", "regular", "twist", "usual"]);

let chars = 0;
const sections = CUSTOMERS.map((c, i) => {
  const v = VOICES[c.id] ?? { who: "-", tone: "-", design: "-" };
  const rows = LINES.map((l) => {
    const text = l.get(c);
    chars += text.length;
    return `| ${PRIORITY.has(l.key) ? "1" : "2"} | \`${c.id}-${l.key}.mp3\` | ${l.label} | ${text} |`;
  }).join("\n");
  return `### ${i + 1}. ${c.name} · ${REGIONS[c.region].tag}

- **คือใคร:** ${v.who}
- **โทนเสียง:** ${v.tone}
- **Voice Design prompt:** ${v.design}

| ลำดับ | ไฟล์ | ใช้ตอน | บท |
|---|---|---|---|
${rows}`;
}).join("\n\n");

const doc = `# Voice Script: เสียงลูกค้าทั้งหมด

> ไฟล์นี้สร้างอัตโนมัติจาก \`src/game/customers.ts\` ด้วย \`npm run voice-script\` อย่าแก้ไฟล์นี้ตรงๆ ให้แก้บทในโค้ดแล้วรันคำสั่งใหม่

ลูกค้า ${CUSTOMERS.length} คน × ${LINES.length} ประโยค = ${CUSTOMERS.length * LINES.length} ไฟล์ · ข้อความรวมราว ${chars.toLocaleString("en-US")} ตัวอักษร

## วิธีใช้

1. สร้างเสียงของลูกค้า 1 คนบน ElevenLabs (ดูขั้นตอนด้านล่าง) ใช้เสียงเดียวกันทุกประโยคของคนนั้น
2. ดาวน์โหลดเป็น **MP3** แล้วตั้งชื่อไฟล์ตามคอลัมน์ "ไฟล์" ทุกตัวอักษร
3. วางไฟล์ใน \`public/audio/\`
4. ใน \`src/game/customers.ts\` ใส่ \`voiced: true\` ให้ลูกค้าคนนั้น
5. ประโยคไหนยังไม่มีไฟล์ เกมจะใช้เสียงเบราว์เซอร์แทนเฉพาะประโยคนั้น ไม่พัง

**ลำดับ 1** คือประโยคที่ได้ยินบ่อยและสำคัญกับการเล่น ทำก่อน · **ลำดับ 2** ทำทีหลังได้

**เริ่มจาก 4 คนแรก** (ลุงสมบัติ, บังหมาน, พี่นิด, Emma) เพราะเป็นลูกค้าวันแรก เพื่อนที่มาเทสจะเจอคนกลุ่มนี้ก่อน

## ขั้นตอนบน ElevenLabs

**สร้างเสียงตัวละคร (ทำครั้งเดียวต่อคน)**
- Voices → **Voice Design** → วาง Voice Design prompt ของลูกค้าคนนั้น → ฟังตัวอย่าง เลือกอันที่ใช่ → Save ตั้งชื่อตาม id เช่น \`isan-somboon\`
- ถ้ามีเสียงจริงของคนในภาคนั้น (อัดได้รับอนุญาตแล้ว) ใช้ **Instant Voice Clone** จะได้สำเนียงใกล้ของจริงกว่ามาก

**สร้างประโยค**
- Text to Speech → เลือกเสียงของลูกค้า → model **Eleven v3** (ใส่อารมณ์ได้ดีที่สุด)
- ใส่ป้ายอารมณ์ภาษาอังกฤษในวงเล็บเหลี่ยมนำหน้าประโยคได้ เช่น \`[cheerful]\`, \`[annoyed]\`, \`[sighs]\`, \`[laughs]\` แนะนำ:
  - say / regular / usual / twist → \`[friendly]\` หรือตามนิสัยลูกค้า
  - ok / known → \`[happy]\` · bad → \`[disappointed]\` · annoy → \`[annoyed]\`
- ตั้ง Stability ต่ำหน่อย (ราว 40–50%) เสียงจะมีอารมณ์มากขึ้น
- ถ้าความเร็วไม่ได้ ปรับ Speed แทนการแก้บท
- **กด Generate 2–3 รอบแล้วเลือกอันที่ดีที่สุด** โดยเฉพาะคำภาษาถิ่น บางครั้งออกเสียงเพี้ยน

**เช็กก่อนใช้**
- เสียง AI ส่วนใหญ่จะออกมาเป็นสำเนียงกลางที่พูดคำถิ่น ให้คนในภาคนั้นฟังก่อนใส่เกม
- คำถิ่นที่ AI อ่านผิดบ่อย ลองเขียนตามเสียงที่ได้ยินจริงแทน แล้วแก้ใน \`customers.ts\` ให้ตรงกัน
- ตัดเสียงเงียบหัวท้ายให้สั้น ไม่เกินครึ่งวินาที

## บทของลูกค้าแต่ละคน

${sections}
`;

writeFileSync("docs/VOICE_SCRIPT.md", doc);
console.log(`docs/VOICE_SCRIPT.md: ${CUSTOMERS.length * LINES.length} lines, ~${chars} characters`);
