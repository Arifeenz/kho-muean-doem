import { CUSTOMER_BY_ID, REGIONS } from "./customers";
import { EMPTY_BOND, resolveVisit, visitOrder, type Visit } from "./rules";
import { newSave, type Save } from "./save";
import type { Bond, Customer, ServeResult } from "./types";

/**
 * Story mode: 7 scripted days at Mom's stall. Reuses the normal serve flow and rules;
 * only the queue order, a few forced lines and the hints are scripted here.
 * Dialect lines are drafts and must be checked by native speakers.
 */

export const STORY_CAST = ["isan-somboon", "south-man", "north-kamkaew"];
export const STORY_DAYS_TOTAL = 7;

/** Mom: Isan-born, 30 years in the south. Her order is assembled from three hints. */
export const MOM: Customer = {
  id: "mom", name: "แม่น้อย", region: "isan", menu: "somtum", lang: "th", voiced: false,
  usual: { type: "pu", chili: 2, peanut: false },
  say: "ขอเหมือนเดิม", regularLine: "ขอเหมือนเดิม",
  twist: { text: "ขอเหมือนเดิม", change: {} },
  rate: 0.9, pitch: 1.1, look: ["#ffc090", "#3a2a20", "#d9822b", 0],
};

export const customerOf = (id: string): Customer | undefined => (id === MOM.id ? MOM : CUSTOMER_BY_ID[id]);

export interface Hint { by: string; line: string; note: string }
export const HINTS: Hint[] = [
  { by: "isan-somboon", line: "แม่เจ้าบ่กินปลาแดกเด้อ ว่าเหม็น ฮ่า ๆ มักแต่ปู", note: "แม่กินตำปู ไม่ใส่ปลาร้า" },
  { by: "south-man", line: "แม่เธอบอกว่าคนตำกินสองเม็ดพอ ลิ้นพังแล้วชิมให้ลูกค้าไม่ได้หนิ", note: "แม่กินเผ็ด 2 เม็ด" },
  { by: "north-kamkaew", line: "แม่เพิ่นบ่ใส่ถั่วเจ้า ว่าถั่วติดฟัน ยิ้มกับลูกค้าบ่งาม", note: "แม่ไม่ใส่ถั่ว" },
];

type Script = "usual" | "twist";
export interface StoryDay {
  open: string;
  plan: string[];
  script?: Record<number, Script>;
  hint?: { at: number; id: number };
  /** Mom's phone call after closing. */
  close: string;
}

const S = "isan-somboon", M = "south-man", K = "north-kamkaew";
export const STORY_DAYS: StoryDay[] = [
  { open: "วันที่ 1 · แม่เข้าโรงพยาบาล เราเปิดร้านแทน", plan: [S, M, S], script: { 0: "usual" },
    close: "แม่โทรมาจากโรงพยาบาล: “ลุงสมบัติมาไหมลูก… จำไม่ได้เหรอ ไม่เป็นไร แม่เองวันแรกก็จำใครไม่ได้หรอก”" },
  { open: "วันที่ 2 · ฝนเพิ่งหยุด ตลาดเงียบ", plan: [K, S, M],
    close: "แม่: “ป้าคำแก้วมาแล้วเหรอ ป้าเขาเป็นคนแรกที่อุ้มลูกตอนเกิดเลยนะ”" },
  { open: "วันที่ 3 · เรือนักท่องเที่ยวเข้าท่า", plan: [M, K, S],
    close: "แม่: “ลุงพูดคือเก่ากับลูกแล้วเหรอ เก่งกว่าแม่ตอนแรกอีกนะ”" },
  { open: "วันที่ 4 · ฟ้าสวย ลมเย็น", plan: [K, S, M], hint: { at: 1, id: 0 },
    close: "แม่หัวเราะ: “ลุงไปเล่าเรื่องแม่ไม่กินปลาร้าอีกแล้วใช่ไหม”" },
  { open: "วันที่ 5 · ลุงเดินช้ากว่าทุกวัน", plan: [S, K, M], script: { 0: "twist" }, hint: { at: 2, id: 1 },
    close: "แม่: “หมอบอกว่าข้อมือดีขึ้นแล้ว อีกสองวันแม่กลับบ้านนะลูก”" },
  { open: "วันที่ 6 · วันเสาร์ โรงเรียนปิด", plan: [M, K, S], script: { 0: "twist", 1: "twist" }, hint: { at: 1, id: 2 },
    close: "แม่: “พรุ่งนี้แม่จะแวะไปนั่งที่ร้านนะ ไม่ต้องบอกใครล่ะ”" },
  { open: "วันที่ 7 · แม่ออกจากโรงพยาบาลแล้ว", plan: [S, M, K, MOM.id],
    close: "" },
];

export const storyDay = (day: number): StoryDay | undefined => STORY_DAYS[day - 1];

/** The visit for this queue: scripted where the story needs it, otherwise the normal rules (no random twist). */
export function storyVisit(day: number, index: number, bond: Bond, c: Customer): Visit {
  const d = storyDay(day);
  const usualText = REGIONS[c.region].usual;
  if (c.id === MOM.id) return { order: MOM.usual, text: "ขอเหมือนเดิม", twist: false, level: 3 };
  if (d?.script?.[index] === "usual") return { order: c.usual, text: usualText, twist: false, level: 3 };
  const v = visitOrder(c, bond, day, 1, usualText);
  if (d?.script?.[index] === "twist" && v.level >= 2) {
    return { order: { ...c.usual, ...c.twist.change }, text: c.twist.text, twist: true, level: v.level };
  }
  return v;
}

export function storyOutcome(day: number, index: number, bond: Bond, visit: Visit, result: ServeResult, helped: boolean) {
  const resolved = resolveVisit(bond, visit, result, helped);
  const id = storyDay(day)?.plan[index];
  const perfect = result.kind === "perfect";
  const base = { ...resolved, retry: false, finished: false, earn: result.earn, note: undefined as string | undefined, hint: undefined as number | undefined };

  // Day 1, first queue: Mom's regular says "the usual" and we cannot know it.
  if (day === 1 && index === 0 && !perfect) {
    return { ...base, after: { ...resolved.after, points: 0, seenUsual: false }, delta: -bond.points,
      note: "ลุงเป็นลูกค้าประจำของแม่ แต่เรายังจำลุงไม่ได้ · ความสนิทลดลง" };
  }
  if (id === MOM.id) {
    return { ...base, retry: !perfect, earn: 0,
      note: perfect ? undefined : "แม่ยิ้ม: “ตำปู เผ็ดสองเม็ด ไม่ใส่ถั่ว ลองใหม่นะลูก”" };
  }
  const h = storyDay(day)?.hint;
  return { ...base, hint: h && h.at === index ? h.id : undefined };
}

// ---- Progress (separate from the normal-mode save) ----

const KEY = "kho-muean-doem-story-v1";

export interface StoryProgress { save: Save; hints: number[] }

export function newStory(): StoryProgress {
  const save = newSave();
  return {
    save: {
      ...save, cast: [...STORY_CAST], featured: STORY_CAST[0], unlocked: null,
      // Uncle Somboon has been Mom's regular for 30 years: he starts at "known".
      bonds: {
        [S]: { ...EMPTY_BOND, points: 2, visits: 30, everKnown: true, seenUsual: true },
        // Mom is everyone's "known" person; the player just never learned her order.
        [MOM.id]: { ...EMPTY_BOND, points: 2, everKnown: true, seenUsual: true },
      },
    },
    hints: [],
  };
}

export function loadStory(): StoryProgress | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as StoryProgress;
    if (!p?.save || typeof p.save.day !== "number" || !Array.isArray(p.hints)) return null;
    return { save: { ...p.save, cast: [...STORY_CAST], unlocked: null }, hints: p.hints.filter((h) => HINTS[h]) };
  } catch { return null; }
}

export function writeStory(p: StoryProgress) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* play on in memory */ }
}

export function clearStory() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
