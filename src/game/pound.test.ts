import test from "node:test";
import assert from "node:assert/strict";
import { createPound, rhythmPraise } from "./pound";

test("rapid taps commit once after two strokes", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const action = createPound();
  let served = 0;
  for (let i = 0; i < 20; i++) assert.equal(action.start(() => served++), i === 0);
  t.mock.timers.tick(449);
  assert.equal(served, 0);
  t.mock.timers.tick(1);
  assert.equal(served, 1);
});

test("restart during a stroke cancels only the old result", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const action = createPound();
  const results: string[] = [];
  action.start(() => results.push("old"));
  t.mock.timers.tick(200);
  action.cancel();
  action.start(() => results.push("new"));
  t.mock.timers.tick(450);
  assert.deepEqual(results, ["new"]);
});

test("only perfect dishes in gold get extra praise", () => {
  assert.equal(rhythmPraise(true, true), "เข้าจังหวะ!");
  assert.equal(rhythmPraise(true, false), "");
  assert.equal(rhythmPraise(false, true), "");
});
