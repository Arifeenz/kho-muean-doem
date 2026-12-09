import type { Customer, RegionInfo, RegionKey } from "./types";

/**
 * Sample dialogue. Every line must be checked by a native speaker of that region
 * before playtesting widely. Add new customers at the end; keep ids unique.
 */
export const REGIONS: Record<RegionKey, RegionInfo> = {
  cen: { tag: "ภาคกลาง", annoy: "ฟังดีๆ หน่อยสิคะ", ok: "อร่อยมาก ขอบคุณค่ะ", bad: "ไม่ใช่ที่สั่งนะ" },
  isan: { tag: "อีสาน", annoy: "ฟังบ่ทันบ้อ บอกไปแล้วเด้อ", ok: "แซ่บหลาย ขอบใจเด้อ", bad: "บ่แม่นที่สั่งเด้อ" },
  north: { tag: "เหนือ", annoy: "บ่ได้ยินกา อู้ไปแล้วเน้อ", ok: "ลำแต้ๆ เจ้า", bad: "บ่ใช่อันที่สั่งเน้อ" },
  south: { tag: "ใต้", annoy: "ฟังไม่ทันพรือ บอกแล้วหนิ", ok: "หรอยจังหู", bad: "ไม่ใช่ที่สั่งหนิ" },
  mix: { tag: "ไทยคำอังกฤษคำ", annoy: "ฟังดีๆ ได้มั้ยคะ seriously", ok: "Perfect เลยค่ะ อร่อยมาก", bad: "ไม่ใช่ที่สั่งอะค่ะ" },
  en: { tag: "ลูกค้าต่างชาติ", annoy: "Seriously? I already told you.", ok: "Wow, delicious! Thank you!", bad: "Hmm, that is not what I ordered." },
};

export const CUSTOMERS: Customer[] = [
  { id: "cen-nid", name: "พี่นิด", region: "cen", lang: "th", text: "ขอตำไทยจานนึงค่ะ เผ็ดสองเม็ด ไม่ใส่ถั่วนะคะ", order: { type: "thai", chili: 2, peanut: false }, rate: 1.05, pitch: 1.25, look: ["#e9b98f", "#2b1d14", "#4fa3d1", 0] },
  { id: "isan-somboon", name: "ลุงสมบัติ", region: "isan", lang: "th", text: "เอาตำปูปลาแดกจานหนึ่งเด้อ เผ็ดห้าเม็ดเลย ใส่ถั่วนำเด้อ", order: { type: "pupla", chili: 5, peanut: true }, rate: 0.95, pitch: 0.75, look: ["#c98a5e", "#cfcfcf", "#3d7d3a", 1] },
  { id: "isan-boonma", name: "แม่ใหญ่บุญมา", region: "isan", lang: "th", text: "ตำปูจานหนึ่ง เผ็ดสามเม็ดพอ บ่ใส่ถั่วเด้อลูก", order: { type: "pu", chili: 3, peanut: false }, rate: 0.9, pitch: 1.1, look: ["#c98a5e", "#e6e6e6", "#b0478f", 0] },
  { id: "isan-ton", name: "น้องต้น", region: "isan", lang: "th", text: "เอาตำไทยเด้อ เผ็ดสองเม็ด ใส่ถั่วหลายๆ เด้อ", order: { type: "thai", chili: 2, peanut: true }, rate: 1.1, pitch: 1, look: ["#d9a072", "#1a120c", "#e08a1e", 2] },
  { id: "north-kamkaew", name: "ป้าคำแก้ว", region: "north", lang: "th", text: "เอาตำไทยจานนึงเจ้า บ่เอาเผ็ดเลยเน้อ ใส่ถั่วเน้อเจ้า", order: { type: "thai", chili: 0, peanut: true }, rate: 0.9, pitch: 1.15, look: ["#f0c9a3", "#3a2a20", "#7b4fb0", 0] },
  { id: "north-jom", name: "อ้ายจ๋อม", region: "north", lang: "th", text: "ตำปูจานนึงครับ เผ็ดสี่เม็ดเน้อ บ่ใส่ถั่วครับ", order: { type: "pu", chili: 4, peanut: false }, rate: 1, pitch: 0.9, look: ["#e6b48a", "#1a120c", "#2f6fb5", 1] },
  { id: "south-man", name: "บังหมาน", region: "south", lang: "th", text: "ขอตำไทยหนึ่งจาน เผ็ดสามเม็ด ใส่ถั่วด้วยหนิ ทำให้หรอยๆ นะ", order: { type: "thai", chili: 3, peanut: true }, rate: 1.15, pitch: 0.85, look: ["#b97a50", "#1a120c", "#ffffff", 3] },
  { id: "south-yoh", name: "ก๊ะเยาะ", region: "south", lang: "th", text: "ตำปูปลาร้าหนึ่งจานนะ เผ็ดหนึ่งเม็ดพอ ไม่ต้องใส่ถั่วหนิ", order: { type: "pupla", chili: 1, peanut: false }, rate: 1.1, pitch: 1.2, look: ["#c48a60", "#2e6b5a", "#2e6b5a", 4] },
  { id: "mix-mind", name: "น้องมายด์", region: "mix", lang: "th", text: "ขอ Som Tum Thai one plate ค่ะ spicy level two, no peanut นะคะ", order: { type: "thai", chili: 2, peanut: false }, rate: 1.1, pitch: 1.3, look: ["#f3cfae", "#6b3b1f", "#f07aa8", 0] },
  { id: "cen-tong", name: "พี่โต้ง", region: "cen", lang: "th", text: "ตำไทยเผ็ดสามเม็ด เอ้ย ไม่เอาดีกว่า เปลี่ยนเป็นตำปู ใส่ถั่วด้วยนะ", order: { type: "pu", chili: 3, peanut: true }, rate: 1.15, pitch: 0.95, look: ["#e2ae84", "#1a120c", "#d4473a", 2] },
  { id: "en-mike", name: "Mike", region: "en", lang: "en", text: "Hi! Can I get papaya salad with crab? Like four chilies. No peanuts please, I am allergic.", order: { type: "pu", chili: 4, peanut: false }, rate: 1.05, pitch: 0.9, look: ["#f6d7c0", "#c99a3e", "#4a8f6a", 2] },
  { id: "en-emma", name: "Emma", region: "en", lang: "en", text: "One Thai papaya salad, not spicy at all please. With peanuts, thanks!", order: { type: "thai", chili: 0, peanut: true }, rate: 1, pitch: 1.2, look: ["#f8dcc8", "#8a4b22", "#e8b23a", 0] },
];
