import test from "node:test";
import assert from "node:assert/strict";
import { EMPTY_SCORE, scoreAttempt, ruleset, maximumDemo, normalize, rankOf } from "./performance";
import { leaderboard, nickname, personalBest, type Entry } from "./leaderboard";

const manual = { mode:"manual", poundCount:3, perfectPounds:2, mixCompleted:true, assistedMix:false, durationMs:3400 } as const;
const first = { index:0, correct:true, gold:true, cooking:manual };
const settings = { interactive:true, rhythm:true };

test("score the real demo ceiling and cap combo at five", () => {
  let s = EMPTY_SCORE;
  for (let index=0;index<5;index++) s = scoreAttempt(s,{...first,index,firstMemory:index===4});
  assert.equal(s.raw,950);
  assert.equal(s.raw,maximumDemo(settings));
  assert.equal(scoreAttempt(s,{...first,index:5}).raw,1140);
  assert.equal(s.best,5);
});

test("feature ceilings and distinct versions", () => {
  const versions = new Set<string>();
  for (const interactive of [true,false]) for (const rhythm of [true,false]) {
    versions.add(ruleset({interactive,rhythm}));
    assert.equal(maximumDemo({interactive,rhythm}),700+(interactive?100:0)+(rhythm?150:0));
  }
  assert.equal(versions.size,4);
});

test("normalize, round and clamp", () => {
  assert.equal(normalize(700,950),737);
  assert.equal(normalize(950,950),1000);
  assert.equal(normalize(-10,950),0);
  assert.equal(normalize(1200,950),1000);
  assert.equal(normalize(0,0),0);
});

test("every rank boundary", () => {
  assert.deepEqual([0,299,300,499,500,699,700,849,850,949,950,1000].map(n=>rankOf(n).grade),
    ["D","D","C","C","B","B","A","A","S","S","S+","S+"]);
});

test("miss and mandatory helper retry consume the first attempt", () => {
  for (const attempt of [{...first,correct:false},{...first,retry:true}]) {
    const failed = scoreAttempt(EMPTY_SCORE,attempt);
    assert.equal(failed.raw,0);
    assert.equal(scoreAttempt(failed,first),failed);
    assert.equal(scoreAttempt(failed,{...first,index:1}).raw,150);
    assert.equal(failed.correct,0);
  }
});

test("callbacks, stale queue and surprise never double score", () => {
  const s = scoreAttempt(EMPTY_SCORE,first);
  assert.equal(scoreAttempt(s,first),s);
  assert.equal(scoreAttempt(s,{...first,index:1,surprise:true,twist:true}),s);
  assert.equal(scoreAttempt(EMPTY_SCORE,{...first,index:2}),EMPTY_SCORE);
});

test("assisted mix keeps rhythm but no manual bonus", () => {
  assert.equal(scoreAttempt(EMPTY_SCORE,{...first,cooking:{...manual,assistedMix:true}}).raw,130);
});

test("auto awards recipe and combo only", () => {
  const auto = {...first,cooking:{...manual,mode:"auto" as const}};
  const s = scoreAttempt(EMPTY_SCORE,auto);
  assert.equal(s.raw,100);
  assert.equal(scoreAttempt(s,{...auto,index:1}).raw,210);
});

test("only resolved first memory grants memory, twist is distinct", () => {
  assert.equal(scoreAttempt(EMPTY_SCORE,{...first,firstMemory:true}).raw,250);
  assert.equal(scoreAttempt(EMPTY_SCORE,{...first,twist:true}).raw,200);
  assert.equal(scoreAttempt(EMPTY_SCORE,{...first,twist:true,correct:false}).raw,0);
  assert.equal(scoreAttempt(EMPTY_SCORE,{...first,gold:false}).raw,120);
});

function mock() {
  const values = new Map<string,string>();
  const api = leaderboard({ getItem:key=>values.get(key)??null, setItem:(k,v)=>values.set(k,v) });
  return {values,api};
}
const version = ruleset(settings);
const entry: Entry = {name:"Feen",score:950,rank:"S+",accuracy:100,best:5,perfect:5,completed:200,runId:"one",ruleset:version};

test("nickname trims, handles Thai graphemes and rejects markup", () => {
  assert.equal(nickname("  ป้าหนึ่ง  5  "),"ป้าหนึ่ง 5");
  assert.equal(nickname("กิ".repeat(16)),"กิ".repeat(16));
  for (const bad of ["a".repeat(17),"   ","<img>"]) assert.equal(nickname(bad),"");
});

test("leaderboard tie breaks, earliest first, top ten", () => {
  const {api} = mock();
  const rows = [{score:949,rank:"S"},{accuracy:80},{perfect:4},{best:4},{completed:220},{completed:180}];
  rows.forEach((row,i)=>api.submit({...entry,...row,name:"p"+i,runId:"r"+i}));
  assert.deepEqual(api.board(version)?.top.map(e=>e.name),["p5","p4","p3","p2","p1","p0"]);
  for (let i=0;i<15;i++) api.submit({...entry,name:"n"+i,runId:"id"+i});
  assert.equal(api.board(version)?.top.length,10);
});

test("one personal best per nickname, even superseded runs cannot resubmit", () => {
  const {api}=mock();
  assert.equal(api.submit(entry),"saved");
  api.submit({...entry,name:"feen",score:1000,runId:"two"});
  assert.equal(api.submit({...entry,name:"Other"}),"duplicate");
  assert.equal(api.board(version)?.entries.length,1);
  assert.equal(personalBest(api.board(version)!.entries,"FEEN"),1000);
  assert.equal(api.board(ruleset({...settings,rhythm:false}))?.top.length,0);
  api.markSpecial(version,"two");
  assert.deepEqual(api.board(version)?.specials,["two"]);
});

test("invalid data, access denial and quota error", () => {
  const {values,api}=mock();
  api.submit(entry);
  for (const raw of ["{","[]",'{"entries":[null],"submitted":[],"specials":[]}']) {
    values.set([...values.keys()][0],raw);
    assert.deepEqual(api.board(version)?.top,[]);
  }
  const fail=()=>{throw Error("denied");};
  assert.equal(leaderboard({getItem:fail,setItem:fail}).board(version),null);
  assert.equal(leaderboard({getItem:()=>null,setItem:fail}).submit(entry),"unavailable");
});

test("daily best is idempotent and separate from demo and Save V2", () => {
  const {values,api}=mock();
  values.set("kho-muean-doem.v2","original");
  assert.equal(api.recordDay(1,"day1",{...EMPTY_SCORE,raw:400}),400);
  assert.equal(api.recordDay(1,"day1",{...EMPTY_SCORE,raw:900}),400);
  assert.equal(api.recordDay(2,"day2",EMPTY_SCORE),400);
  assert.deepEqual(api.board(version)?.top,[]);
  api.submit(entry);
  assert.equal(values.get("kho-muean-doem.v2"),"original");
});
