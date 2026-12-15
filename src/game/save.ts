import { CUSTOMERS } from "./customers";
import { DEMO_PLAN } from "./demo";
import { chooseFeatured, LEVEL_AT, START_CAST, UNLOCK_PER_DAY } from "./rules";
import type { Bond } from "./types";

export type Mode = "normal" | "demo" | "story";

export interface Save {
  v: 2;
  day: number;
  cast: string[];
  bonds: Record<string, Bond>;
  bestMoney: number;
  featured: string;
  unlocked: string | null;
}

const LEGACY_KEY = "kho-muean-doem.v1";
const KEY = "kho-muean-doem.v2";
const ids = CUSTOMERS.map((c) => c.id);

export function newSave(): Save {
  return {
    v: 2, day: 1, cast: [...START_CAST], bonds: {}, bestMoney: 0,
    featured: "isan-somboon", unlocked: null,
  };
}

export function demoSave(): Save {
  return { ...newSave(), cast: [...new Set(DEMO_PLAN)], featured: DEMO_PLAN[0] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function restoreBond(raw: Record<string, unknown>, legacy: boolean): Bond {
  const old = count(raw.points);
  // Preserve v1 tiers (0–1 / 2–3 / 4+) and surplus points above the last threshold.
  const points = legacy ? (old < 2 ? 0 : old < 4 ? 1 : LEVEL_AT[3] + old - 4) : old;
  const memorySuccess = !legacy && raw.memorySuccess === true;
  const seenUsual = memorySuccess || (!legacy && raw.seenUsual === true);
  return {
    points, visits: count(raw.visits), learned: raw.learned === true,
    majorStreak: !legacy && raw.majorStreak === 1 ? 1 : 0,
    everKnown: points >= LEVEL_AT[3] || seenUsual || (!legacy && raw.everKnown === true),
    seenUsual, memorySuccess,
  };
}

export function restoreSave(raw: unknown): Save | null {
  if (!isRecord(raw) || (raw.v !== 1 && raw.v !== 2)) return null;
  const s = newSave();
  s.day = count(raw.day) || 1;
  s.bestMoney = count(raw.bestMoney);
  if (Array.isArray(raw.cast)) {
    s.cast = [...new Set([...START_CAST, ...raw.cast.filter((id) => ids.includes(id))])];
  }
  if (isRecord(raw.bonds)) {
    for (const id of s.cast) {
      const b = raw.bonds[id];
      if (isRecord(b)) s.bonds[id] = restoreBond(b, raw.v === 1);
    }
  }
  if (s.day > 1) {
    const latest = raw.v === 1 && s.cast.length > START_CAST.length ? s.cast.at(-1) : raw.unlocked;
    if (typeof latest === "string" && s.cast.includes(latest)) s.unlocked = latest;
    s.featured = typeof raw.featured === "string" && s.cast.includes(raw.featured)
      ? raw.featured : s.unlocked ?? START_CAST[0];
  }
  return s;
}

export function loadSave(): Save | null {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
    return raw ? restoreSave(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function writeSave(s: Save, mode: Mode) {
  if (mode !== "normal") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* Storage may be unavailable. Continue playing in memory. */
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    /* ignore */
  }
}

export function nextDay(s: Save, money: number, roll: number): Save {
  const additions = ids.filter((id) => !s.cast.includes(id)).slice(0, UNLOCK_PER_DAY);
  const cast = [...s.cast, ...additions];
  return {
    ...s, day: s.day + 1, cast,
    unlocked: additions[0] ?? null,
    featured: chooseFeatured(cast, s.bonds, s.featured, roll),
    bestMoney: Math.max(s.bestMoney, money),
  };
}
