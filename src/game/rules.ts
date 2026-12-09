import type { Build } from "./menus";
import type { Bond, Customer, Level, Menu, Order, ServeResult } from "./types";

/**
 * Pure game rules. No DOM and no clock, randomness comes in as a parameter:
 * this file can move to the server unchanged when answers must be hidden.
 */
export const DAY_SIZE = 8; // visits per day
export const GOAL = 380; // baht needed to win the day
export const MAX_STRIKES = 3;
export const PATIENCE_SEC = 35;
export const MAX_TIP = 30;
export const NOTEBOOK_COST = 0.15; // share of patience lost when opening the notebook
export const TWIST_CHANCE = 0.3;
export const START_CAST = ["isan-somboon", "south-man", "cen-nid", "en-emma"];
export const UNLOCK_PER_DAY = 2;
export const MAX_VISITS_PER_DAY = 3;

/** Bond points needed: level 2 at 2 points, level 3 ("ขอเหมือนเดิม") at 4. */
export const LEVEL_AT: Record<Level, number> = { 1: 0, 2: 2, 3: 4 };
export const LEVEL_NAME: Record<Level, string> = { 1: "ลูกค้าใหม่", 2: "ขาประจำ", 3: "รู้ใจ" };

export function levelOf(points: number): Level {
  if (points >= LEVEL_AT[3]) return 3;
  if (points >= LEVEL_AT[2]) return 2;
  return 1;
}

/** Replay 1 is free; replay 2 costs 20% patience; replay 3+ costs 30%. */
export function replayPenalty(replayCount: number): number {
  if (replayCount >= 3) return 0.3;
  if (replayCount === 2) return 0.2;
  return 0;
}

export function priceOf(menu: Menu, order: Order): number {
  let p = menu.price.base;
  for (const [key, table] of Object.entries(menu.price.add ?? {})) p += table[String(order[key])] ?? 0;
  return p;
}

/** Human-readable description of what was wrong for one option. */
function describe(menu: Menu, key: string, value: Order[string]): string {
  const o = menu.options.find((x) => x.key === key);
  if (!o) return key;
  if (o.kind === "one") return "สั่ง" + (o.choices.find((c) => c.id === value)?.label ?? String(value));
  if (o.kind === "count") return `${o.label} ${value}`;
  return value ? o.on : o.off;
}

/** Short description of a whole order, for the notebook: "ตำปูปลาร้า · พริก 5 · ใส่ถั่ว" */
export function describeOrder(menu: Menu, order: Order): string {
  return menu.options
    .map((o) => {
      const v = order[o.key];
      if (o.kind === "one") return o.choices.find((c) => c.id === v)?.label ?? String(v);
      if (o.kind === "count") return `${o.label} ${v}`;
      return v ? o.on : o.off;
    })
    .join(" · ");
}

export function grade(
  menu: Menu,
  build: Build,
  order: Order,
  patienceLeft: number,
  helped: boolean,
): ServeResult {
  const notes = menu.options.filter((o) => build[o.key] !== order[o.key]).map((o) => describe(menu, o.key, order[o.key]));
  const price = priceOf(menu, order);
  if (notes.length === 0) {
    const ratio = Math.max(0, Math.min(1, patienceLeft / PATIENCE_SEC));
    const tip = Math.round(MAX_TIP * ratio * (helped ? 0.5 : 1));
    return { kind: "perfect", earn: price + tip, tip };
  }
  if (notes.length === 1) return { kind: "minor", earn: Math.round(price / 2), notes };
  return { kind: "wrong", earn: 0, notes };
}

/** Bond grows only when you got it right on your own; mistakes and walk-outs cost a point. */
export function bondDelta(result: ServeResult | "walkout", helped: boolean): number {
  if (result === "walkout" || result.kind === "wrong") return -1;
  if (result.kind === "perfect" && !helped) return 1;
  return 0;
}

export function applyBond(b: Bond, delta: number, learnedNow: boolean): Bond {
  return { points: Math.max(0, b.points + delta), visits: b.visits + 1, learned: b.learned || learnedNow };
}

/** What the customer orders this visit, and what they say. */
export function visitOrder(c: Customer, level: Level, twistRoll: number, usualPhrase: string) {
  const twist = level >= 2 && twistRoll < TWIST_CHANCE;
  const order: Order = twist ? { ...c.usual, ...c.twist.change } : c.usual;
  const text = twist ? c.twist.text : level === 1 ? c.say : level === 2 ? c.regularLine : usualPhrase;
  return { order, text, twist };
}

/** Plan a day's visits: up to MAX_VISITS_PER_DAY per customer, never the same customer twice in a row. */
export function planDay(cast: string[], rand: () => number): string[] {
  const count: Record<string, number> = {};
  const plan: string[] = [];
  for (let i = 0; i < DAY_SIZE; i++) {
    const options = cast.filter((id) => (count[id] ?? 0) < MAX_VISITS_PER_DAY && id !== plan[plan.length - 1]);
    if (options.length === 0) break;
    const id = options[Math.floor(rand() * options.length)];
    count[id] = (count[id] ?? 0) + 1;
    plan.push(id);
  }
  return plan;
}
