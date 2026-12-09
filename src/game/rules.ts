import type { Build, DishType, Order, ServeResult } from "./types";

/**
 * Pure game rules. No DOM, no randomness, no time: so this file can move to the
 * server unchanged (API route) when the answer must be hidden from the browser.
 */
export const DAY_SIZE = 8; // customers per day
export const GOAL = 380; // baht needed to win the day
export const MAX_STRIKES = 3;
export const PATIENCE_SEC = 35;
export const MAX_CHILI = 5;
export const MAX_TIP = 30;

export const DISH_NAME: Record<DishType, string> = { thai: "ตำไทย", pu: "ตำปู", pupla: "ตำปูปลาร้า" };
export const PRICE: Record<DishType, number> = { thai: 50, pu: 60, pupla: 60 };

/** Replay 1 is free; replay 2 costs 20% patience; replay 3+ costs 30%. */
export function replayPenalty(replayCount: number): number {
  if (replayCount >= 3) return 0.3;
  if (replayCount === 2) return 0.2;
  return 0;
}

export function grade(build: Build, order: Order, patienceLeft: number, revealed: boolean): ServeResult {
  const notes: string[] = [];
  if (build.type !== order.type) notes.push("สั่ง" + DISH_NAME[order.type]);
  if (build.chili !== order.chili) notes.push(`พริก ${order.chili} เม็ด`);
  if (build.peanut !== order.peanut) notes.push(order.peanut ? "ต้องใส่ถั่ว" : "ไม่ใส่ถั่ว");

  if (notes.length === 0) {
    const ratio = Math.max(0, Math.min(1, patienceLeft / PATIENCE_SEC));
    const tip = Math.round(MAX_TIP * ratio * (revealed ? 0.5 : 1));
    return { kind: "perfect", earn: PRICE[order.type] + tip, tip };
  }
  if (notes.length === 1) return { kind: "minor", earn: Math.round(PRICE[order.type] / 2), notes };
  return { kind: "wrong", earn: 0, notes };
}

/** A customer becomes a "regular" (future NFT) when served perfectly without reading the text. */
export function earnsRegular(result: ServeResult, revealed: boolean, replays: number): boolean {
  return result.kind === "perfect" && !revealed && replays < 2;
}

export function shuffle<T>(items: T[], rand: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
