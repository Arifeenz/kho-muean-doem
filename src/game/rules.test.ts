import assert from "node:assert/strict";
import test from "node:test";
import { CUSTOMERS, REGIONS } from "./customers";
import { MENUS } from "./menus";
import {
  chooseFeatured, EMPTY_BOND, GOAL, grade, levelOf, MAX_STRIKES, MAX_TIP, PATIENCE_SEC,
  planDay, recordVisit, replayPenalty, resolveVisit, START_CAST, twistChance, visitOrder,
} from "./rules";
import { newSave, nextDay } from "./save";
import type { Bond } from "./types";

function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const customer = CUSTOMERS[0];
const phrase = REGIONS[customer.region].usual;
const menu = MENUS[customer.menu];
const order = customer.usual;
const perfect = grade(menu, order, order, 35, false);
const minor = grade(menu, { ...order, chili: 0 }, order, 35, false);
const wrong = grade(menu, { ...order, chili: 0, peanut: false }, order, 35, false);
const regular = { ...EMPTY_BOND, points: 1 };
const known = { ...EMPTY_BOND, points: 2, everKnown: true };
const visit = (b: Bond, day = 1, roll = 0) => visitOrder(customer, b, day, roll, phrase);

test("6,000 seeded queues cover all starter/guest constraints and unlocks", () => {
  const variations = new Set<string>();
  for (let seed = 1; seed <= 500; seed++) {
    const rand = seeded(seed);
    let s = newSave();
    for (let day = 1; day <= 12; day++) {
      const plan = planDay(s.cast, s.featured, s.unlocked, rand);
      assert.equal(plan.length, 8);
      assert.ok(plan.every((id, i) => s.cast.includes(id) && plan[i - 1] !== id));
      for (const id of s.cast) {
        const count = plan.filter((p) => p === id).length;
        assert.ok(count <= 3);
        if (id === s.featured) assert.equal(count, 3);
      }
      for (const start of [0, 3, 6]) assert.ok(plan.slice(start, start + 2).includes(s.featured));
      if (day === 1) {
        assert.equal(s.featured, "isan-somboon");
        assert.deepEqual(new Set(plan), new Set(START_CAST));
        variations.add(plan.join());
      }
      const added = CUSTOMERS[day + 2]?.id;
      if (day > 1) {
        assert.equal(s.unlocked, added ?? null);
        if (added) assert.ok(plan.includes(added));
      }
      const next = nextDay(s, 0, rand());
      assert.equal(next.cast.length, Math.min(s.cast.length + 1, CUSTOMERS.length));
      assert.notEqual(next.featured, s.featured);
      s = next;
    }
  }
  assert.ok(variations.size > 10);
});

test("queue terminates for constant random and prioritizes a non-known guest", () => {
  for (const roll of [0, 0.999999]) {
    const [a, b, c, d] = START_CAST;
    assert.equal(chooseFeatured(START_CAST, { [b]: known, [c]: known }, a, roll), d);
    assert.equal(planDay(START_CAST, a, null, () => roll).length, 8);
  }
});

test("every day-one third featured visit is a normal usual after two unaided wins", () => {
  for (let seed = 1; seed <= 500; seed++) {
    const s = newSave();
    const rand = seeded(seed);
    let b = EMPTY_BOND;
    const lines = [];
    for (const id of planDay(s.cast, s.featured, null, rand)) {
      if (id !== s.featured) continue;
      const v = visit(b, 1, rand());
      lines.push(v.text);
      assert.equal(v.twist, false);
      const result = resolveVisit(b, v, perfect, false);
      assert.equal(result.firstKnown, lines.length === 2);
      assert.equal(result.firstMemory, lines.length === 3);
      b = result.after;
      assert.equal(levelOf(b.points), Math.min(lines.length + 1, 3));
    }
    assert.deepEqual(lines, [customer.say, customer.regularLine, phrase]);
  }
});

test("replay is free once and does not count as a reveal", () => {
  assert.deepEqual([1, 2, 3].map(replayPenalty), [0, 0.2, 0.3]);
  assert.equal(resolveVisit(regular, visit(regular), perfect, false).after.points, 2);
});

test("a hint allows learning but no bond or memory success", () => {
  const r = resolveVisit(known, visit(known), perfect, true);
  assert.equal(r.after.points, 2);
  assert.equal(r.after.learned, true);
  assert.equal(r.firstMemory, false);
  assert.equal(r.after.seenUsual, true);
  assert.ok(resolveVisit(r.after, visit(r.after), perfect, false).firstMemory);
});

test("major and timeout pair across days for this customer only", () => {
  const s = newSave();
  const [a, b] = s.cast;
  s.bonds[a] = resolveVisit(known, visit(known), wrong, false).after;
  assert.equal(s.bonds[a].points, 2);
  assert.equal(s.bonds[a].majorStreak, 1);
  s.bonds[b] = resolveVisit(regular, visit(regular), perfect, false).after;
  const next = nextDay(s, 50, 0);
  const before = next.bonds[a];
  const result = resolveVisit(before, visit(before), "walkout", false);
  assert.ok(result.major);
  assert.equal(result.delta, -1);
  assert.equal(result.after.majorStreak, 0);
  assert.equal(levelOf(result.after.points), 2);
  assert.equal(next.bonds[b].points, 2);
});

test("minor, aided and unaided wins each interrupt a major streak", () => {
  const b = { ...regular, majorStreak: 1 as const };
  for (const result of [minor, perfect]) {
    for (const helped of [false, true]) {
      const r = resolveVisit(b, visit(b), result, helped);
      assert.equal(r.after.majorStreak, 0);
      assert.equal(r.after.points, result === perfect && !helped ? 2 : 1);
      assert.equal(r.major, false);
    }
  }
});

test("bond never drops below zero and a pair resets the streak", () => {
  let b = EMPTY_BOND;
  for (let i = 1; i <= 6; i++) {
    b = resolveVisit(b, visit(b), wrong, false).after;
    assert.equal(b.points, 0);
    assert.equal(b.majorStreak, i % 2);
    assert.equal(b.visits, i);
  }
});

test("first known and first memory never repeat after losing and regaining level", () => {
  const promoted = resolveVisit(regular, visit(regular), perfect, false);
  assert.ok(promoted.firstKnown);
  assert.ok(!promoted.firstMemory);
  const memory = resolveVisit(promoted.after, visit(promoted.after), perfect, false);
  assert.ok(memory.firstMemory);
  let b = memory.after;
  for (let i = 0; i < 4; i++) b = resolveVisit(b, visit(b), wrong, false).after;
  assert.equal(b.points, 1);
  const again = resolveVisit(b, visit(b), perfect, false);
  assert.ok(!again.firstKnown);
  assert.ok(!resolveVisit(again.after, visit(again.after), perfect, false).firstMemory);
});

test("daily twist thresholds are exclusive and never affect new customers", () => {
  for (const [day, rate] of [[1, 0], [2, 0.15], [3, 0.2], [4, 0.25], [99, 0.25]]) {
    assert.equal(twistChance(day), rate);
    assert.equal(visit(regular, day, rate).twist, false);
    assert.equal(visit(regular, day, Math.max(0, rate - 0.0001)).twist, rate > 0);
    assert.equal(visit(EMPTY_BOND, day).twist, false);
  }
});

test("first usual protected until seen even without memory success", () => {
  const first = visit(known, 4);
  assert.equal(first.text, phrase);
  assert.equal(first.twist, false);
  const seen = recordVisit(known, first);
  assert.equal(seen.seenUsual, true);
  assert.equal(seen.memorySuccess, false);
  const twist = visit(seen, 4);
  assert.ok(twist.twist);
  const result = resolveVisit(seen, twist, perfect, false);
  assert.ok(!result.after.memorySuccess && !result.after.learned);
  assert.ok(!resolveVisit(known, first, minor, false).firstMemory);
});

test("twists change only this order and never the learned recipe", () => {
  for (const c of CUSTOMERS) {
    const copy = { ...c.usual };
    const b = { ...known, seenUsual: true, learned: true };
    const v = visitOrder(c, b, 4, 0, REGIONS[c.region].usual);
    assert.ok(v.twist);
    assert.notDeepEqual(v.order, copy);
    assert.deepEqual(c.usual, copy);
    assert.ok(resolveVisit(b, v, perfect, false).after.learned);
    assert.deepEqual(visitOrder(c, b, 4, 1, phrase).order, copy);
  }
  const same = { ...customer, twist: { ...customer.twist, change: { ...order } } };
  assert.equal(visitOrder(same, regular, 3, 0, phrase).twist, false);
});

test("base prices, half pay, tips, timer, goal and strike cap are unchanged", () => {
  assert.deepEqual([PATIENCE_SEC, GOAL, MAX_TIP, MAX_STRIKES], [35, 380, 30, 3]);
  assert.deepEqual(perfect, { kind: "perfect", earn: 90, tip: 30 });
  assert.deepEqual(grade(menu, order, order, 35, true), { kind: "perfect", earn: 75, tip: 15 });
  assert.deepEqual(grade(menu, order, order, 17.5, false), { kind: "perfect", earn: 75, tip: 15 });
  for (const [type, price] of Object.entries({ thai: 50, pu: 60, pupla: 60 })) {
    const o = { ...order, type };
    assert.equal(grade(menu, o, o, 0, false).earn, price);
  }
  assert.equal(minor.kind, "minor");
  assert.equal(minor.earn, 30);
  assert.equal(wrong.kind, "wrong");
  assert.equal(wrong.earn, 0);
  assert.equal(resolveVisit(regular, visit(regular), wrong, false).major, true);
});
