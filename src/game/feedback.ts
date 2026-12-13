import type { Build } from "./menus";
import type { Order, ServeResult } from "./types";

export type Reaction = "correct" | "too_spicy" | "not_spicy_enough" | "wrong_menu"
  | "missing_peanuts" | "unwanted_peanuts" | "memory_success";

export function reactionFor(order: Order, build: Build, memory: boolean): Reaction {
  if (memory) return "memory_success";
  if (build.type !== order.type) return "wrong_menu";
  if (Number(build.chili) > Number(order.chili)) return "too_spicy";
  if (Number(build.chili) < Number(order.chili)) return "not_spicy_enough";
  if (build.peanut !== order.peanut) return order.peanut ? "missing_peanuts" : "unwanted_peanuts";
  return "correct";
}

export const EMPTY_RUN = { combo: 0, best: 0, streak: 0, perfects: 0 };
export type Run = typeof EMPTY_RUN;

export function updateRun(run: Run, kind: ServeResult["kind"] | "walkout", retry: boolean, hit: boolean): Run {
  if (kind !== "perfect") return { ...run, combo: 0, streak: 0 };
  if (retry) return run;
  const combo = run.combo + 1;
  return {
    combo, best: Math.max(run.best, combo),
    streak: hit ? run.streak + 1 : 0,
    perfects: run.perfects + Number(hit),
  };
}

export function comboLabel(count: number) {
  if (!count) return "";
  if (count === 1) return "อร่อย!";
  return (["", "", "แซ่บ!", "แซ่บหลาย!", "มือทอง!"][count] ?? "เซียนครกทองคำ!") + " ×" + count;
}
