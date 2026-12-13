import test from "node:test";
import assert from "node:assert/strict";
import { CUSTOMER_BY_ID } from "./customers";
import { DEMO_PLAN, bonusVisit, bonusOutcome, demoOutcome, demoVisit } from "./demo";
import { comboLabel, EMPTY_RUN, reactionFor, updateRun } from "./feedback";
import { MENUS } from "./menus";
import { EMPTY_BOND, grade } from "./rules";

const c = CUSTOMER_BY_ID[DEMO_PLAN[0]];
const original = c.usual;

test("five passed orders and higher combos use the right titles", () => {
  let run = EMPTY_RUN;
  for (const label of ["อร่อย!", "แซ่บ! ×2", "แซ่บหลาย! ×3", "มือทอง! ×4", "เซียนครกทองคำ! ×5", "เซียนครกทองคำ! ×6"]) {
    run = updateRun(run, "perfect", false, false);
    assert.equal(comboLabel(run.combo), label);
  }
  assert.equal(run.best, 6);
  assert.equal(EMPTY_RUN.combo, 0);
});

test("missed rhythm keeps correct combo but breaks perfect streak", () => {
  let run = EMPTY_RUN;
  for (let i = 0; i < 3; i++) run = updateRun(run, "perfect", false, true);
  assert.equal(run.streak, 3);
  assert.deepEqual(updateRun(run, "perfect", false, false), { best: 4, combo: 4, streak: 0, perfects: 3 });
});

test("errors and timeout reset both chains, never award perfect, retain best", () => {
  const run = updateRun(EMPTY_RUN, "perfect", false, true);
  for (const kind of ["minor", "wrong", "walkout"] as const) {
    assert.deepEqual(updateRun(run, kind, true, true), { best: 1, combo: 0, streak: 0, perfects: 1 });
  }
});

test("aided demo retry does not count twice", () => {
  const v = demoVisit(0, EMPTY_BOND);
  const r = grade(MENUS[c.menu], original, v.order, 35, true);
  let run = EMPTY_RUN;
  for (const helped of [true, true, false]) {
    const result = demoOutcome(0, EMPTY_BOND, v, r, helped);
    run = updateRun(run, r.kind, result.retry, true);
  }
  assert.deepEqual(run, { best: 1, combo: 1, streak: 1, perfects: 1 });
});

test("memory, menu, chili and peanut reactions follow priority", () => {
  const o = { ...original, chili: 2, peanut: true };
  assert.equal(reactionFor(o, o, true), "memory_success");
  assert.equal(reactionFor(o, o, false), "correct");
  assert.equal(reactionFor(o, { type: "other", chili: 4, peanut: false }, false), "wrong_menu");
  assert.equal(reactionFor(o, { ...o, chili: 4, peanut: false }, false), "too_spicy");
  assert.equal(reactionFor(o, { ...o, chili: 1 }, false), "not_spicy_enough");
  assert.equal(reactionFor(o, { ...o, peanut: false }, false), "missing_peanuts");
  assert.equal(reactionFor({ ...o, peanut: false }, o, false), "unwanted_peanuts");
});

test("surprise uses one real twist and compares against the active order", () => {
  const before = { ...original };
  const v = bonusVisit();
  assert.equal(v.text, c.twist.text);
  assert.equal(Object.keys(original).filter(k => original[k] !== v.order[k]).length, 1);
  assert.equal(reactionFor(v.order, original, false), "too_spicy");
  assert.equal(reactionFor(v.order, v.order, false), "correct");
  assert.deepEqual(original, before);
});

test("surprise retry and success never grant money, bond or milestones", () => {
  const b = { ...EMPTY_BOND, points: 3, memorySuccess: true };
  const v = bonusVisit();
  for (const build of [original, v.order]) {
    const result = bonusOutcome(b, grade(MENUS[c.menu], build, v.order, 35, false));
    assert.equal(result.after, b);
    assert.equal(result.earn, 0);
    assert.equal(result.finished, build === v.order);
    assert.equal(result.retry, !result.finished);
    assert.ok(!result.firstKnown && !result.firstMemory);
  }
});
