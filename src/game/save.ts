import { CUSTOMERS } from "./customers";
import { LEVEL_AT, START_CAST, UNLOCK_PER_DAY } from "./rules";
import type { Bond } from "./types";

/**
 * POC progress lives in this browser only (localStorage). It moves to the server
 * database before anything is claimable on-chain (see docs/SECURITY.md).
 */
export interface Save {
  v: 1;
  day: number;
  cast: string[]; // unlocked customer ids
  bonds: Record<string, Bond>;
  bestMoney: number;
}

const KEY = "kho-muean-doem.v1";

export function newSave(): Save {
  return { v: 1, day: 1, cast: [...START_CAST], bonds: {}, bestMoney: 0 };
}

/** A save where three customers already know you: for demos at the event. */
export function demoSave(): Save {
  const s = newSave();
  s.day = 4;
  s.cast = CUSTOMERS.slice(0, 6).map((c) => c.id);
  for (const id of s.cast.slice(0, 3)) s.bonds[id] = { points: LEVEL_AT[3], visits: 6, learned: true };
  s.bonds[s.cast[3]] = { points: LEVEL_AT[2], visits: 3, learned: true };
  return s;
}

export function loadSave(): Save | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Save;
    return s && s.v === 1 && Array.isArray(s.cast) ? s : null;
  } catch {
    return null;
  }
}

export function writeSave(s: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage may be unavailable (private mode, sandbox): play continues without saving */
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** After a day ends: next day, unlock the next customers in list order. */
export function nextDay(s: Save, money: number): Save {
  const locked = CUSTOMERS.map((c) => c.id).filter((id) => !s.cast.includes(id));
  return {
    ...s,
    day: s.day + 1,
    cast: [...s.cast, ...locked.slice(0, UNLOCK_PER_DAY)],
    bestMoney: Math.max(s.bestMoney, money),
  };
}
