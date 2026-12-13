import test from "node:test";
import assert from "node:assert/strict";
import { cook, cookingResult, dragStep, initialCooking, onBeat, TURN, type Cooking, type Drag } from "./cooking";

const tick = (s: Cooking, ms: number) => cook(s, { type: "tick", ms });
const hit = (s: Cooking, gold = true) => cook(s, { type: "hit", gold });
const ready = tick(initialCooking, 300);
const first = hit(ready);
const third = hit(tick(hit(tick(first, 330), false), 330));
const mixing = tick(third, 330);

test("ignore early, repeated and fourth strokes", () => {
  assert.equal(hit(initialCooking), initialCooking);
  assert.equal(hit(first), first);
  assert.equal(hit(tick(first,329)).hits, 1);
  assert.equal(hit(third), third);
  assert.equal(hit(mixing), mixing);
  assert.equal(mixing.stage, "mix");
});

test("mix only after three strokes and finish plating once", () => {
  const stir = { type: "stir", progress: 1.2 } as const;
  assert.equal(cook(first, stir), first);
  const plate = cook(mixing, stir);
  assert.equal(cook(plate, stir), plate);
  assert.equal(tick(plate,479).stage, "plate");
  const done = tick(plate,480);
  assert.equal(done.stage, "done");
  assert.equal(tick(done,500), done);
  assert.deepEqual(cookingResult(done), {mode:"manual", poundCount:3, perfectPounds:2,
    assistedMix:false, mixCompleted:true, durationMs:1770});
});

test("assisted mixing ignores manual input and takes 1250ms from zero", () => {
  const s = cook(mixing, {type:"assist"});
  assert.equal(cook(s,{type:"stir",progress:1}),s);
  assert.equal(tick(s,1249).stage,"mix");
  assert.equal(tick(s,1250).stage,"plate");
});

test("only manual cooking with two or more gold hits meets rhythm threshold", () => {
  const r = cookingResult(mixing);
  assert.ok(onBeat(r));
  assert.ok(!onBeat({...r, perfectPounds:1}));
  assert.ok(!onBeat({...r, mode:"auto"}));
});

const start: Drag = { last:{x:60,y:0}, angle:0, base:0 };
for (const dir of [-1,1]) test("circular drag direction " + dir, () => {
  let d = start, progress = 0;
  for (let i=1;i<=34;i++) {
    const a = dir*i*TURN/32;
    const next = dragStep(d,{x:60*Math.cos(a),y:50*Math.sin(a)})!;
    d = next;
    progress = next.progress;
  }
  assert.ok(progress >= 1);
});

test("ignore stationary, centre crossing, radial movement and jitter", () => {
  assert.equal(dragStep(start,start.last), null);
  assert.equal(dragStep(start,{x:60,y:2}),null);
  for (const x of [-60,0,32]) assert.equal(dragStep(start,{x,y:0})!.progress,0);
  let d = start;
  for (let i=0;i<100;i++) {
    const next = dragStep(d,{x:60,y:i%2 ? 0 : 4})!;
    assert.equal(next.progress,0);
    d = next;
  }
});
