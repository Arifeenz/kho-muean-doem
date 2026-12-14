import assert from "node:assert/strict";
import test from "node:test";
import { existsSync } from "node:fs";
import { CUSTOMER_BY_ID, REGIONS } from "./customers";
import { MENUS } from "./menus";
import { EMPTY_BOND, grade, PATIENCE_SEC, visitOrder } from "./rules";
import { EMPTY_SCORE, scoreAttempt } from "./performance";
import { audioUrl, hasRecording, LINE_KEYS, speakLines, speechActive, speechLoading, stopSpeech } from "./speech";

const south = CUSTOMER_BY_ID["south-man"];
const north = CUSTOMER_BY_ID["north-kamkaew"];
const order = { key: "say", text: south.say } as const;

test("both regional voice sets cover all eight lines", () => {
  assert.deepEqual(south.usual, { type: "thai", chili: 3, peanut: true });
  assert.deepEqual(south.twist.change, { peanut: false });
  assert.deepEqual(north.usual, { type: "thai", chili: 0, peanut: true });
  assert.deepEqual(north.twist.change, { peanut: false });
  for (const c of [south,north]) for (const key of LINE_KEYS) {
    assert.equal(hasRecording(c,key), true);
    assert.ok(existsSync("public" + audioUrl(c,key)));
  }
});

test("south-man twist keeps three chilies, removes peanuts and scores only the active recipe", () => {
  const bond = { ...EMPTY_BOND, points: 1 };
  const visit = visitOrder(south, bond, 4, 0, REGIONS.south.usual);
  assert.equal(visit.twist, true);
  assert.equal(visit.text, "เอาเหมือนเดิม แต่วันนี้ไม่ต้องใส่ถั่วนะ");
  assert.equal(audioUrl(south, "twist"), "/audio/south-man-twist.mp3");
  assert.deepEqual(visit.order, { type: "thai", chili: 3, peanut: false });
  const score = (build: typeof visit.order) => {
    const result = grade(MENUS[south.menu], build, visit.order, PATIENCE_SEC, false);
    return scoreAttempt(EMPTY_SCORE, { index: 0, correct: result.kind === "perfect", twist: visit.twist }).raw;
  };
  assert.equal(score(visit.order), 150);
  assert.equal(score(south.usual), 0);
  assert.equal(score({ ...south.usual, chili: 5 }), 0);
  assert.deepEqual(visitOrder(south, bond, 4, 1, REGIONS.south.usual).order,
    { type: "thai", chili: 3, peanut: true });
  const yoh = CUSTOMER_BY_ID["south-yoh"];
  assert.equal(yoh.region, south.region);
  assert.deepEqual(visitOrder(yoh, bond, 4, 0, REGIONS.south.usual).order,
    { ...yoh.usual, type: "thai" });
  assert.equal(REGIONS.south.usual, "เอาเหมือนเดิมหนิ");
});

class Clip {
  onplaying?: () => void;
  onwaiting?: () => void;
  onerror?: () => void;
  onended?: () => void;
  paused = false;
  constructor(readonly url: string) { clips.push(this); }
  play() { return Promise.resolve(); }
  pause() { this.paused = true; }
}
const clips: Clip[] = [];

test("Somboon plays local MP3 for every line without browser speech synthesis", t => {
  Object.assign(globalThis, { window: {}, Audio: Clip });
  t.after(() => {
    stopSpeech();
    clips.length = 0;
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "Audio");
  });
  const uncle = CUSTOMER_BY_ID["isan-somboon"];
  let captions = 0;
  for (const key of LINE_KEYS) {
    const url = "/audio/isan-somboon-" + key + ".mp3";
    assert.ok(existsSync("public" + url));
    speakLines(uncle, [{key, text: uncle.say}], () => { captions++; });
    const clip = clips.at(-1)!;
    assert.equal(clip.url, url);
    clip.onplaying!();
    clip.onended!();
  }
  assert.equal(captions, 0);
});

test("replay, buffering, failed preface, stale callbacks and cancellation", t => {
  Object.assign(globalThis, { window: {}, Audio: Clip });
  t.after(() => {
    stopSpeech();
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "Audio");
  });
  let captions = 0;
  const fallback = () => { captions++; };
  speakLines(south,[order],fallback);
  const first = clips[0], lateError = first.onerror!, lateEnd = first.onended!;
  assert.ok(speechLoading());
  first.onplaying!();
  assert.ok(!speechLoading() && speechActive());
  first.onwaiting!();
  assert.ok(speechLoading());
  speakLines(south,[{key:"annoy",text:"..."},order],fallback);
  assert.ok(first.paused);
  lateError();
  lateEnd();
  assert.equal(captions,0);
  assert.equal(clips.length,2);
  const error = clips[1].onerror!;
  error();
  error();
  assert.equal(clips.length,3);
  assert.equal(clips[2].url,"/audio/south-man-say.mp3");
  assert.equal(captions,0);
  clips[2].onerror!();
  assert.equal(captions,1);
  assert.ok(!speechActive() && !speechLoading());
  speakLines({...south, voiced:["say"]},[{key:"twist",text:south.twist.text}],fallback);
  assert.equal(clips.length,3);
  assert.equal(captions,2);
  speakLines(north,[order],fallback);
  const stale = clips[3].onerror!;
  stopSpeech();
  stale();
  assert.equal(captions,2);
  assert.ok(!speechActive() && !speechLoading());
});
