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
export const TWIST_CHANCES = [0, 0.15, 0.20, 0.25] as const; // day 1, 2, 3, 4+
export const START_CAST = ["isan-somboon", "south-man", "cen-nid", "en-emma"];
export const UNLOCK_PER_DAY = 1;
export const MAX_VISITS_PER_DAY = 3;

export const LEVEL_AT: Record<Level, number> = { 1: 0, 2: 1, 3: 2 };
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

export const EMPTY_BOND: Bond = {
  points: 0, visits: 0, learned: false, majorStreak: 0,
  everKnown: false, seenUsual: false, memorySuccess: false,
};

export function twistChance(day: number): number {
  return TWIST_CHANCES[Math.min(day, TWIST_CHANCES.length) - 1];
}

/** Snapshot the level before serving. Seeing a usual and remembering it are independent. */
export function visitOrder(c: Customer, bond: Bond, day: number, roll: number, usualPhrase: string) {
  const level = levelOf(bond.points);
  const eligible = level === 2 || (level === 3 && bond.seenUsual);
  const twist = eligible && roll < twistChance(day)
    && Object.entries(c.twist.change).some(([key, value]) => c.usual[key] !== value);
  const order = twist ? { ...c.usual, ...c.twist.change } : c.usual;
  const text = twist ? c.twist.text : level === 1 ? c.say : level === 2 ? c.regularLine : usualPhrase;
  return { order, text, twist, level };
}

export type Visit = ReturnType<typeof visitOrder>;

export function recordVisit(b: Bond, visit: Visit): Bond {
  return visit.level === 3 && !visit.twist && !b.seenUsual ? { ...b, seenUsual: true } : b;
}

/** Resolve both serving and timeout through the same per-customer rules. */
export function resolveVisit(b: Bond, visit: Visit, result: ServeResult | "walkout", helped: boolean) {
  const major = result === "walkout" || result.kind === "wrong";
  const perfect = result !== "walkout" && result.kind === "perfect";
  const earned = perfect && !helped;
  const penalty = major && b.majorStreak === 1;
  const points = Math.max(0, b.points + Number(earned) - Number(penalty));
  const firstKnown = !b.everKnown && visit.level < 3 && levelOf(points) === 3;
  const firstMemory = !b.memorySuccess && visit.level === 3 && !visit.twist && earned;
  const after: Bond = {
    ...recordVisit(b, visit),
    points, visits: b.visits + 1,
    majorStreak: major && !penalty ? 1 : 0,
    learned: b.learned || (perfect && !visit.twist),
    everKnown: b.everKnown || visit.level === 3 || firstKnown,
    memorySuccess: b.memorySuccess || firstMemory,
  };
  return { after, major, firstKnown, firstMemory, delta: points - b.points };
}

export function chooseFeatured(cast: string[], bonds: Record<string, Bond>, previous: string, roll: number) {
  const others = cast.filter((id) => id !== previous);
  const candidates = others.filter((id) => levelOf(bonds[id]?.points ?? 0) < 3);
  const pool = candidates.length ? candidates : others;
  return pool.length ? pool[Math.floor(roll * pool.length)] : previous;
}

/** Three disjoint windows leave at least one intervening visit. Cycle through
 * shuffled guests so even a four-person cast never needs a retry. */
export function planDay(
  cast: string[], featured: string, unlocked: string | null, rand: () => number,
): string[] {
  const guests = cast.filter((id) => id !== featured);
  if (!cast.includes(featured) || guests.length < 3) throw new Error("Invalid daily cast");
  for (let i = guests.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [guests[i], guests[j]] = [guests[j], guests[i]];
  }
  const guestSlots = DAY_SIZE - MAX_VISITS_PER_DAY;
  const newcomer = unlocked ? guests.indexOf(unlocked) : -1;
  if (newcomer >= guestSlots) guests[Math.floor(rand() * guestSlots)] = guests[newcomer];

  const slots = [0, 3, 6].map((start) => start + Math.floor(rand() * 2));
  let index = 0;
  return Array.from({ length: DAY_SIZE }, (_, i) =>
    slots.includes(i) ? featured : guests[index++ % guests.length]);
}
