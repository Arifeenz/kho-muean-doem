import { CUSTOMER_BY_ID, REGIONS } from "./customers";
import { resolveVisit, visitOrder, type Visit } from "./rules";
import type { Bond, ServeResult } from "./types";

const lead = "isan-somboon";
export const DEMO_PLAN = [lead, "south-man", lead, "north-kamkaew", lead] as const;

/** Time stamp shown as each demo queue starts, so repeat visits read as days passing. */
export interface Stamp { th: string; en: string }
export const DEMO_STAMPS: readonly Stamp[] = [
  { th: "เย็นวันจันทร์", en: "Monday evening" },
  { th: "เย็นวันจันทร์", en: "Monday evening" },
  { th: "สองวันต่อมา", en: "Two days later" },
  { th: "เย็นเดียวกัน", en: "Same evening" },
  { th: "หนึ่งสัปดาห์ต่อมา", en: "One week later" },
];
export const BONUS_STAMP: Stamp = { th: "อีกเย็นหนึ่ง", en: "Another evening" };

export function demoVisit(index: number, bond: Bond) {
  const customer = CUSTOMER_BY_ID[DEMO_PLAN[index]];
  return visitOrder(customer, bond, 1, 1, REGIONS[customer.region].usual);
}

// A failed attempt is practice only. Commit neither partial pay nor streak changes.
export function demoOutcome(index: number, bond: Bond, visit: Visit, result: ServeResult, helped: boolean) {
  const resolved = resolveVisit(bond, visit, result, helped);
  const final = index === DEMO_PLAN.length - 1;
  const retry = result.kind !== "perfect" || (DEMO_PLAN[index] === lead && helped)
    || (final && !resolved.firstMemory);
  return {
    ...resolved, retry, finished: final && !retry,
    after: retry ? bond : resolved.after, earn: retry ? 0 : result.earn,
  };
}

export function bonusVisit(): Visit {
  const c = CUSTOMER_BY_ID[lead];
  return { level: 3, twist: true, text: c.twist.text, order: { ...c.usual, ...c.twist.change } };
}

// The card and all five main queue results are final before this optional dish.
export function bonusOutcome(bond: Bond, result: ServeResult) {
  const finished = result.kind === "perfect";
  return {
    after: bond, delta: 0, major: false, firstKnown: false, firstMemory: false,
    retry: !finished, finished, earn: 0,
  };
}
