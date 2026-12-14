import assert from "node:assert/strict";
import test from "node:test";
import { CUSTOMER_BY_ID, REGIONS } from "./customers";
import { DEMO_PLAN, DEMO_STAMPS, demoOutcome, demoVisit } from "./demo";
import { MENUS } from "./menus";
import { EMPTY_BOND, grade } from "./rules";
import { demoSave, newSave, writeSave } from "./save";

const lead = CUSTOMER_BY_ID[DEMO_PLAN[0]];
const visit = demoVisit(0, EMPTY_BOND);
const perfect = grade(MENUS[lead.menu], visit.order, visit.order, 35, false);

test("pitch always starts with the same five real customers and empty progress", () => {
  assert.deepEqual(DEMO_PLAN, ["isan-somboon", "south-man", "isan-somboon", "north-kamkaew", "isan-somboon"]);
  for (const id of DEMO_PLAN) assert.ok(CUSTOMER_BY_ID[id]);
  const s = demoSave();
  s.bonds[lead.id] = { ...EMPTY_BOND, points: 4 };
  assert.deepEqual(demoSave().bonds, {});
  assert.deepEqual(demoSave().cast, [...new Set(DEMO_PLAN)]);
});

test("real unaided orders build bond 0-1-2, then first memory and preview only on the fifth", () => {
  const s = demoSave();
  DEMO_PLAN.forEach((id, i) => {
    const c = CUSTOMER_BY_ID[id];
    const b = s.bonds[id] ?? EMPTY_BOND;
    const v = demoVisit(i, b);
    assert.deepEqual(v, demoVisit(i, b));
    assert.equal(v.twist, false);
    assert.equal(v.text, i === 4 ? REGIONS[c.region].usual : i === 2 ? c.regularLine : c.say);
    assert.equal(b.points, [0, 0, 1, 0, 2][i]);
    const r = demoOutcome(i, b, v, grade(MENUS[c.menu], c.usual, v.order, 35, false), false);
    assert.equal(r.retry, false);
    assert.equal(r.firstKnown, i === 2);
    assert.equal(r.firstMemory, i === 4);
    assert.equal(r.finished, i === 4);
    s.bonds[id] = r.after;
  });
  assert.equal(s.bonds[lead.id].memorySuccess, true);
  assert.deepEqual(demoSave().bonds, {});
});

test("repeated minor and major mistakes pay zero and keep this queue and bond intact", () => {
  let money = 0;
  for (const build of [{ ...visit.order, chili: -1 }, {}, {}, {}, {}]) {
    const r = demoOutcome(0, EMPTY_BOND, visit, grade(MENUS[lead.menu], build, visit.order, 35, false), false);
    assert.ok(r.retry && !r.finished);
    assert.deepEqual(r.after, EMPTY_BOND);
    assert.deepEqual(demoVisit(0, r.after), visit);
    money += r.earn;
  }
  const pass = demoOutcome(0, EMPTY_BOND, visit, perfect, false);
  assert.equal(money + pass.earn, perfect.earn);
  assert.equal(pass.after.points, 1);
});

test("a hint on any lead visit requires retry without money, promotion or memory", () => {
  let b = EMPTY_BOND;
  for (const i of [0, 2, 4]) {
    const v = demoVisit(i, b);
    const r = demoOutcome(i, b, v, perfect, true);
    assert.ok(r.retry && !r.finished && !r.firstKnown && !r.firstMemory);
    assert.equal(r.earn, 0);
    assert.deepEqual(r.after, b);
    b = demoOutcome(i, b, v, perfect, false).after;
  }
  assert.ok(b.memorySuccess);
});

test("helped side guests can continue without earning bond", () => {
  const r = demoOutcome(1, EMPTY_BOND, demoVisit(1, EMPTY_BOND), perfect, true);
  assert.ok(!r.retry && !r.finished);
  assert.equal(r.after.points, 0);
});

test("exiting a completed demo cannot persist a claim or change normal progress", (t) => {
  const normal = newSave();
  const writes: string[] = [];
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true, value: { setItem: (_key: string, data: string) => writes.push(data) },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });
  writeSave(normal, "normal");
  const s = demoSave();
  const b = { ...EMPTY_BOND, points: 2, everKnown: true };
  const outcome = demoOutcome(4, b, demoVisit(4, b), perfect, false);
  assert.ok(outcome.finished);
  s.bonds[lead.id] = outcome.after;
  writeSave(s, "demo");
  assert.deepEqual(writes, [JSON.stringify(normal)]);
});

test("every demo queue has a Thai and English time stamp", () => {
  assert.equal(DEMO_STAMPS.length, DEMO_PLAN.length);
  for (const st of DEMO_STAMPS) assert.ok(st.th && st.en);
});

test("story text on cards never reveals a customer's usual order", () => {
  for (const id of new Set(DEMO_PLAN)) {
    const c = CUSTOMER_BY_ID[id];
    assert.ok(c.story && c.en?.usual, `${id} needs story and subtitles`);
    const text = Object.values(c.story).join(" ");
    assert.ok(!/เม็ด|ถั่ว|chili|peanut/i.test(text), `${id} story leaks the order`);
  }
});
