import test from "node:test";
import assert from "node:assert/strict";
import { CUSTOMERS } from "./customers";
import { EMPTY_BOND, levelOf } from "./rules";
import { clearSave, demoSave, loadSave, newSave, nextDay, restoreSave, writeSave } from "./save";

const cast = CUSTOMERS.slice(0, 6).map((c) => c.id);
const legacy = {
  v: 1, day: 7, cast, bestMoney: 512,
  bonds: Object.fromEntries(cast.map((id, points) => [id, { points, learned: true, visits: 9 }])),
};

test("legacy tiers and progress survive migration without invented memories", () => {
  const s = restoreSave(legacy);
  assert.ok(s);
  assert.equal(s.v, 2);
  assert.equal(s.day, 7);
  assert.equal(s.bestMoney, 512);
  assert.deepEqual(s.cast, cast);
  assert.deepEqual(cast.map((id) => levelOf(s.bonds[id].points)), [1, 1, 2, 2, 3, 3]);
  for (const [i, id] of cast.entries()) {
    const b = s.bonds[id];
    assert.ok(b.learned);
    assert.equal(b.visits, 9);
    assert.equal(b.everKnown, i >= 4);
    assert.equal(b.seenUsual, false);
    assert.equal(b.memorySuccess, false);
    assert.equal(b.majorStreak, 0);
  }
  assert.deepEqual(restoreSave(s), s);
});

test("v2 preserves daily selection, streak and milestones after a demotion", () => {
  const s = nextDay(newSave(), 200, 0.5);
  s.bonds[cast[0]] = {
    ...EMPTY_BOND, points: 1, majorStreak: 1, learned: true, visits: 6,
    seenUsual: true, everKnown: true, memorySuccess: true,
  };
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(s))), s);
});

test("invalid data, missing keys, duplicate or stale customer ids are safe", () => {
  for (const bad of [null, false, 1, [], "x", {}, { v: 9 }]) assert.equal(restoreSave(bad), null);
  assert.deepEqual(restoreSave({ v: 2 }), newSave());
  const s = restoreSave({
    v: 2, day: -1, bestMoney: "100", cast: ["bogus", cast[0], cast[0], null, "__proto__"],
    featured: "bad", bonds: { [cast[0]]: { majorStreak: 5, points: -1 }, [cast[1]]: null },
  });
  assert.deepEqual(s, { ...newSave(), bonds: { [cast[0]]: EMPTY_BOND } });
});

function storage() {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const data = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
      removeItem: (key: string) => data.delete(key),
    },
  });
  return {
    data,
    restore: () => {
      if (previous) Object.defineProperty(globalThis, "localStorage", previous);
      else Reflect.deleteProperty(globalThis, "localStorage");
    },
  };
}

test("load v1, prefer v2 on reload, reset both keys and tolerate broken JSON", (t) => {
  const mock = storage();
  t.after(mock.restore);
  mock.data.set("kho-muean-doem.v1", "oops");
  assert.equal(loadSave(), null);
  mock.data.set("kho-muean-doem.v1", JSON.stringify(legacy));
  const migrated = loadSave();
  assert.ok(migrated);
  const next = nextDay(migrated, 600, 0);
  writeSave(next, "normal");
  assert.deepEqual(loadSave(), next);
  assert.deepEqual(loadSave(), next);
  clearSave();
  assert.equal(loadSave(), null);
});

test("demo cannot persist on an empty device or overwrite normal saves across days", (t) => {
  const mock = storage();
  t.after(mock.restore);
  writeSave(demoSave(), "demo");
  assert.equal(mock.data.size, 0);
  const normal = nextDay(newSave(), 500, 0.5);
  writeSave(normal, "normal");
  const snapshot = [...mock.data];
  writeSave(demoSave(), "demo");
  writeSave(nextDay(demoSave(), 700, 0.4), "demo");
  assert.deepEqual([...mock.data], snapshot);
  assert.deepEqual(loadSave(), normal);
});
