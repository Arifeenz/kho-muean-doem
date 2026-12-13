import { CUSTOMER_BY_ID, REGIONS } from "./customers";
import { resolveVisit, visitOrder, type Visit } from "./rules";
import type { Bond, ServeResult } from "./types";

const lead = "isan-somboon";
export const DEMO_PLAN = [lead, "south-man", lead, "north-kamkaew", lead] as const;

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
