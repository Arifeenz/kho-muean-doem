import type { CookingResult } from "./cooking";
import { DEMO_PLAN, demoVisit } from "./demo";
import { EMPTY_BOND, resolveVisit } from "./rules";
import type { Bond } from "./types";

export const POINTS = { correct: 100, memory: 100, twist: 50, gold: 30, manual: 20, step: 10, cap: 40 };
export type Settings = { interactive: boolean; rhythm: boolean };
export function ruleset(s: Settings) {
  return "demo-v1-" + (s.interactive ? "manual" : "classic") + (s.rhythm ? "-beat" : "-free");
}

export const EMPTY_SCORE = {
  raw: 0, attempts: 0, correct: 0, combo: 0, best: 0, perfect: 0, manual: 0, memory: 0,
};
export type Score = typeof EMPTY_SCORE;
type Attempt = {
  index: number; correct: boolean; retry?: boolean; surprise?: boolean;
  firstMemory?: boolean; twist?: boolean; gold?: boolean; cooking?: CookingResult;
};

function points(combo: number, memory: boolean, twist: boolean, gold: boolean, manual: boolean) {
  return POINTS.correct + Math.min(POINTS.cap, (combo - 1) * POINTS.step)
    + Number(memory) * POINTS.memory + Number(twist) * POINTS.twist
    + Number(gold) * POINTS.gold + Number(manual) * POINTS.manual;
}

// Queues are sequential. Consume the index even on failure, before practice begins.
export function scoreAttempt(s: Score, a: Attempt): Score {
  if (a.surprise || a.index !== s.attempts) return s;
  const attempts = s.attempts + 1;
  if (!a.correct || a.retry) return { ...s, attempts, combo: 0 };
  const combo = s.combo + 1;
  const manual = a.cooking?.mode === "manual" && a.cooking.mixCompleted && !a.cooking.assistedMix;
  const gold = !!a.gold && a.cooking?.mode !== "auto";
  const memory = !!a.firstMemory && !a.twist;
  return {
    attempts, correct: s.correct + 1, combo, best: Math.max(s.best, combo),
    raw: s.raw + points(combo, memory, !!a.twist, gold, manual),
    perfect: s.perfect + Number(gold), manual: s.manual + Number(manual),
    memory: s.memory + Number(memory),
  };
}

// Replay the actual queue with all orders correct, no hints, and all enabled bonuses.
export function maximumDemo(settings: Settings) {
  const bonds = new Map<string, Bond>();
  return DEMO_PLAN.reduce((total, id, index) => {
    const before = bonds.get(id) ?? EMPTY_BOND;
    const visit = demoVisit(index, before);
    const result = resolveVisit(before, visit, { kind: "perfect", earn: 0, tip: 0 }, false);
    bonds.set(id, result.after);
    return total + points(index + 1, result.firstMemory, visit.twist, settings.rhythm, settings.interactive);
  }, 0);
}

export function normalize(raw: number, maximum: number) {
  return maximum > 0 ? Math.max(0, Math.min(1000, Math.round(raw / maximum * 1000))) : 0;
}

const ranks = [
  { min: 950, grade: "S+", title: "เซียนครกในตำนาน", color: "#ffd14a" },
  { min: 850, grade: "S", title: "เซียนครกทองคำ", color: "#ffa742" },
  { min: 700, grade: "A", title: "มือหนึ่งประจำซอย", color: "#6ce0aa" },
  { min: 500, grade: "B", title: "ดาวรุ่งตลาดนัด", color: "#87cefa" },
  { min: 300, grade: "C", title: "เด็กฝึกตำ", color: "#d7adfa" },
  { min: 0, grade: "D", title: "มือใหม่หัดจับสาก", color: "#dfc8aa" },
];
export function rankOf(score: number) {
  return ranks.find(r => score >= r.min) ?? ranks[ranks.length - 1];
}
