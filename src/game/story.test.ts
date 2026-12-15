import assert from "node:assert/strict";
import test from "node:test";
import { CUSTOMER_BY_ID, REGIONS } from "./customers";
import { MENUS } from "./menus";
import { EMPTY_BOND, grade, levelOf, recordVisit } from "./rules";
import { HINTS, MOM, STORY_CAST, STORY_DAYS, STORY_DAYS_TOTAL, customerOf, newStory, storyOutcome, storyVisit } from "./story";

const menu = MENUS.somtum;
const serve = (order: Record<string, string | number | boolean>, want: Record<string, string | number | boolean>, helped = false) =>
  grade(menu, order, want, 35, helped);

test("seven days, every queue is a known customer and Mom comes last on day 7", () => {
  assert.equal(STORY_DAYS.length, STORY_DAYS_TOTAL);
  for (const d of STORY_DAYS) for (const id of d.plan) assert.ok(customerOf(id), id);
  assert.deepEqual(STORY_DAYS[6].plan.at(-1), MOM.id);
  assert.ok(STORY_DAYS.slice(0, 6).every((d) => d.close.length > 0));
});

test("each hint is given exactly once, by the customer who knows it, before day 7", () => {
  const given = STORY_DAYS.flatMap((d, i) => (d.hint ? [{ ...d.hint, day: i + 1, who: d.plan[d.hint.at] }] : []));
  assert.deepEqual(given.map((g) => g.id).sort(), [0, 1, 2]);
  for (const g of given) {
    assert.ok(g.day < 7);
    assert.equal(g.who, HINTS[g.id].by);
  }
});

test("the three hints add up to Mom's order", () => {
  assert.deepEqual(MOM.usual, { type: "pu", chili: 2, peanut: false });
  assert.match(HINTS[0].note, /ตำปู/);
  assert.match(HINTS[1].note, /2/);
  assert.match(HINTS[2].note, /ไม่ใส่ถั่ว/);
});

test("day 1: Uncle Somboon says the usual and a miss drops his hearts", () => {
  const s = newStory();
  const c = CUSTOMER_BY_ID["isan-somboon"];
  const bond = s.save.bonds[c.id];
  assert.equal(levelOf(bond.points), 3);
  const v = storyVisit(1, 0, bond, c);
  assert.equal(v.level, 3);
  assert.equal(v.text, REGIONS.isan.usual);
  const miss = storyOutcome(1, 0, bond, v, serve({ type: "thai", chili: 1, peanut: false }, v.order), false);
  assert.equal(miss.after.points, 0);
  assert.equal(miss.retry, false);
  assert.ok(miss.note);
  // He comes back the next day and orders in full again.
  assert.equal(storyVisit(2, 1, recordVisit(miss.after, v), c).level, 1);
});

test("a hint arrives after its queue even when the dish was wrong", () => {
  const d4 = STORY_DAYS[3];
  const c = CUSTOMER_BY_ID[d4.plan[d4.hint!.at]];
  const v = storyVisit(4, d4.hint!.at, EMPTY_BOND, c);
  const r = storyOutcome(4, d4.hint!.at, EMPTY_BOND, v, serve({ type: "thai", chili: 0, peanut: false }, v.order), false);
  assert.equal(r.hint, d4.hint!.id);
});

test("scripted twist only once the customer is a regular", () => {
  const c = CUSTOMER_BY_ID["isan-somboon"];
  assert.equal(storyVisit(5, 0, EMPTY_BOND, c).twist, false);
  const regular = { ...EMPTY_BOND, points: 1 };
  const v = storyVisit(5, 0, regular, c);
  assert.equal(v.twist, true);
  assert.equal(v.order.chili, 0);
});

test("Mom says only 'the usual'; a wrong dish retries with her recipe, a right one ends the story", () => {
  const v = storyVisit(7, 3, EMPTY_BOND, MOM);
  assert.equal(v.text, "ขอเหมือนเดิม");
  const wrong = storyOutcome(7, 3, EMPTY_BOND, v, serve({ type: "pupla", chili: 2, peanut: false }, v.order), false);
  assert.equal(wrong.retry, true);
  assert.match(wrong.note!, /ตำปู/);
  const right = storyOutcome(7, 3, EMPTY_BOND, v, serve(MOM.usual, v.order), false);
  assert.equal(right.retry, false);
  assert.equal(right.firstMemory, true);
});

test("story cast is the three voiced regulars", () => {
  assert.deepEqual(newStory().save.cast, STORY_CAST);
  for (const id of STORY_CAST) assert.ok(CUSTOMER_BY_ID[id].voiced);
});
