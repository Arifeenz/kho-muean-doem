"use client";

import { useEffect, useState } from "react";
import Avatar from "./Avatar";
import Hearts from "./Hearts";
import Kitchen from "./Kitchen";
import Mortar from "./Mortar";
import { CUSTOMER_BY_ID, REGIONS } from "@/game/customers";
import { MENUS, emptyBuild, type Build } from "@/game/menus";
import {
  DAY_SIZE, GOAL, LEVEL_NAME, MAX_STRIKES, NOTEBOOK_COST, PATIENCE_SEC,
  applyBond, bondDelta, describeOrder, grade, levelOf, planDay, priceOf, replayPenalty, visitOrder,
} from "@/game/rules";
import { clearSave, demoSave, loadSave, newSave, nextDay, writeSave, type Save } from "@/game/save";
import { speak, stopSpeech } from "@/game/speech";
import type { Bond, Customer, Level, Mood, Order } from "@/game/types";

type Phase = "start" | "order" | "feedback" | "end";
type Bubble = { kind: "hidden" | "text" | "feedback"; main: string; sub?: string };
interface Visit { order: Order; text: string; twist: boolean; level: Level }

interface State {
  phase: Phase;
  save: Save;
  plan: string[];
  index: number;
  turn: number; // increments for every new visit, drives the speech effect
  money: number;
  strikes: number;
  perfect: number;
  newlyKnown: string[];
  visit: Visit | null;
  patience: number;
  replays: number;
  revealed: boolean;
  peeked: boolean;
  mood: Mood;
  build: Build;
  bubble: Bubble;
  notebook: boolean;
}

const NO_BOND: Bond = { points: 0, visits: 0, learned: false };
const bondOf = (save: Save, id: string) => save.bonds[id] ?? NO_BOND;

const initial: State = {
  phase: "start", save: newSave(), plan: [], index: 0, turn: 0, money: 0, strikes: 0, perfect: 0, newlyKnown: [],
  visit: null, patience: PATIENCE_SEC, replays: 0, revealed: false, peeked: false, mood: "happy",
  build: { type: "pupla", chili: 2, peanut: true },
  bubble: { kind: "hidden", main: "กดเปิดร้าน แล้วลูกค้าจะเริ่มสั่ง" }, notebook: false,
};

function freshVisit(s: State, index: number): State {
  const c = CUSTOMER_BY_ID[s.plan[index]];
  const level = levelOf(bondOf(s.save, c.id).points);
  const v = visitOrder(c, level, Math.random(), REGIONS[c.region].usual);
  return {
    ...s, phase: "order", index, turn: s.turn + 1, visit: { ...v, level }, patience: PATIENCE_SEC, replays: 0,
    revealed: false, peeked: false, mood: "calm", build: emptyBuild(MENUS[c.menu]), notebook: false,
    bubble: { kind: "hidden", main: level === 3 ? "ลูกค้ารู้ใจเดินเข้ามา..." : "กำลังสั่ง... ตั้งใจฟัง" },
  };
}

function advance(s: State): State {
  const i = s.index + 1;
  if (i >= s.plan.length || s.strikes >= MAX_STRIKES) return { ...s, phase: "end", notebook: false, save: nextDay(s.save, s.money) };
  return freshVisit(s, i);
}

function startDay(s: State, save: Save): State {
  const plan = planDay(save.cast, Math.random);
  return freshVisit({ ...initial, save, plan, turn: s.turn }, 0);
}

/** True when the device has voices loaded but none for this language. */
function voiceMissing(lang: string): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return true;
  const voices = window.speechSynthesis.getVoices();
  return voices.length > 0 && !voices.some((v) => v.lang.toLowerCase().startsWith(lang));
}

/** Recorded audio only exists for the level-1 full order line. */
function sayVisit(c: Customer, v: Visit, prefix = ""): boolean {
  const audio = v.level === 1 && !v.twist && !prefix ? c.audio : undefined;
  if (!audio && voiceMissing(c.lang)) return false;
  return speak(prefix + v.text, c, audio);
}

export default function Game() {
  const [s, setS] = useState<State>(initial);
  const c = CUSTOMER_BY_ID[s.plan[s.index]] ?? CUSTOMER_BY_ID["isan-somboon"];
  const region = REGIONS[c.region];
  const menu = MENUS[c.menu];
  const bond = bondOf(s.save, c.id);

  // Load progress once, and warm up the voice list (Chrome fills it asynchronously).
  useEffect(() => {
    const saved = loadSave();
    if (saved) setS((p) => ({ ...p, save: saved }));
    if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
    return stopSpeech;
  }, []);

  // Persist progress whenever it changes.
  useEffect(() => {
    if (s.phase !== "start") writeSave(s.save);
  }, [s.save, s.phase]);

  // Patience timer.
  useEffect(() => {
    if (s.phase !== "order") return;
    const id = setInterval(() => {
      setS((p) => {
        if (p.phase !== "order") return p;
        const patience = Math.max(0, p.patience - 0.1);
        if (patience <= 0) {
          const cid = p.plan[p.index];
          const save = { ...p.save, bonds: { ...p.save.bonds, [cid]: applyBond(bondOf(p.save, cid), bondDelta("walkout", false), false) } };
          return {
            ...p, save, patience: 0, phase: "feedback", strikes: p.strikes + 1, mood: "angry",
            bubble: { kind: "feedback", main: "รอนานเกินไป ลูกค้าเดินหนีแล้ว", sub: "ความสนิท −1" },
          };
        }
        const mood = patience / PATIENCE_SEC < 0.35 && p.mood === "calm" ? "annoy" : p.mood;
        return { ...p, patience, mood };
      });
    }, 100);
    return () => clearInterval(id);
  }, [s.phase]);

  // Speak when a new customer arrives.
  useEffect(() => {
    if (s.turn === 0 || !s.visit) return;
    const cust = CUSTOMER_BY_ID[s.plan[s.index]];
    const v = s.visit;
    const t = setTimeout(() => {
      if (!sayVisit(cust, v)) {
        setS((p) => ({ ...p, bubble: { kind: "text", main: v.text, sub: "เครื่องนี้ไม่มีเสียงภาษานี้ เลยแสดงข้อความแทน" } }));
      }
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.turn]);

  // Next customer after feedback.
  useEffect(() => {
    if (s.phase !== "feedback") return;
    const t = setTimeout(() => setS(advance), 2800);
    return () => clearTimeout(t);
  }, [s.phase, s.turn]);

  const canAct = s.phase === "order";

  const begin = (save: Save) => setS((p) => startDay(p, save));
  const resetAll = () => {
    clearSave();
    setS((p) => ({ ...p, save: newSave() }));
  };

  const setOpt = (key: string, value: string | number | boolean) =>
    canAct && setS((p) => ({ ...p, build: { ...p.build, [key]: value } }));

  const replay = () => {
    if (!canAct || !s.visit) return;
    const replays = s.replays + 1;
    const cost = replayPenalty(replays) * PATIENCE_SEC;
    const mood: Mood = replays >= 3 ? "angry" : replays === 2 ? "annoy" : s.mood;
    setS((p) => ({ ...p, replays, mood, patience: Math.max(1, p.patience - cost) }));
    if (!sayVisit(c, s.visit, replays >= 2 ? region.annoy + " " : "")) reveal();
  };

  const reveal = () => {
    if (!canAct || !s.visit) return;
    const text = s.visit.text;
    setS((p) => ({ ...p, revealed: true, bubble: { kind: "text", main: text } }));
  };

  const openNotebook = () => {
    if (canAct && !s.peeked) {
      setS((p) => ({ ...p, notebook: true, peeked: true, patience: Math.max(1, p.patience - NOTEBOOK_COST * PATIENCE_SEC) }));
    } else {
      setS((p) => ({ ...p, notebook: true }));
    }
  };

  const serve = () => {
    if (!canAct || !s.visit) return;
    if (menu.options.some((o) => s.build[o.key] === null)) {
      setS((p) => ({ ...p, bubble: { ...p.bubble, sub: "เลือกเมนูก่อนเสิร์ฟ" } }));
      return;
    }
    const helped = s.revealed || s.peeked;
    const r = grade(menu, s.build, s.visit.order, s.patience, helped);
    const delta = bondDelta(r, helped);
    const before = bondOf(s.save, c.id);
    const after = applyBond(before, delta, r.kind === "perfect" && !s.visit.twist);
    const becameKnown = levelOf(after.points) === 3 && levelOf(before.points) < 3;
    const bondNote = delta > 0 ? "ความสนิท +1" : delta < 0 ? "ความสนิท −1" : helped && r.kind === "perfect" ? "ใช้ตัวช่วย ความสนิทไม่เพิ่ม" : "";
    let bubble: Bubble;
    let mood: Mood;
    if (r.kind === "perfect") {
      const main = becameKnown ? `${region.ok} ต่อไปขอเหมือนเดิมเลยนะ` : region.ok;
      bubble = { kind: "feedback", main, sub: [`+฿${priceOf(menu, s.visit.order)} ทิป ฿${r.tip}`, bondNote].filter(Boolean).join(" · ") };
      mood = "happy";
      speak(main, c);
    } else {
      const pay = r.kind === "minor" ? `ได้ ฿${r.earn}` : "ไม่จ่าย";
      bubble = { kind: "feedback", main: region.bad, sub: [`ที่สั่งจริง: ${r.notes.join(", ")} · ${pay}`, bondNote].filter(Boolean).join(" · ") };
      mood = r.kind === "minor" ? "annoy" : "angry";
      speak(region.bad, c);
    }
    setS((p) => ({
      ...p, phase: "feedback", bubble, mood, money: p.money + r.earn,
      strikes: p.strikes + (r.kind === "wrong" ? 1 : 0),
      perfect: p.perfect + (r.kind === "perfect" ? 1 : 0),
      newlyKnown: becameKnown ? [...p.newlyKnown, c.id] : p.newlyKnown,
      save: { ...p.save, bonds: { ...p.save.bonds, [c.id]: after } },
    }));
  };

  const pct = (s.patience / PATIENCE_SEC) * 100;
  const barColor = pct > 50 ? "var(--pap)" : pct > 25 ? "var(--lamp)" : "var(--chili)";
  const won = s.money >= GOAL && s.strikes < MAX_STRIKES;
  const served = s.phase === "start" ? 0 : Math.min(s.index + 1, s.plan.length || DAY_SIZE);
  const dayShown = s.phase === "end" ? s.save.day - 1 : s.save.day;
  const knownCount = s.save.cast.filter((id) => levelOf(bondOf(s.save, id).points) === 3).length;
  const level = s.visit?.level ?? 1;

  return (
    <div className="game">
      <header className="hud">
        <div className="title">ขอเหมือนเดิม</div>
        <div>วันที่ <b>{dayShown}</b></div>
        <div>เงิน <b>฿{s.money}</b> / ฿{GOAL}</div>
        <div>ลูกค้า <b>{served}/{s.plan.length || DAY_SIZE}</b></div>
        <div className="lives" aria-label={`พลาดหนักไปแล้ว ${s.strikes} จาก ${MAX_STRIKES}`}>
          {Array.from({ length: MAX_STRIKES }, (_, k) => <i key={k} className={k < s.strikes ? "off" : ""} />)}
        </div>
        <button className="book" onClick={openNotebook} disabled={s.phase === "feedback"}>
          สมุดจด{canAct && !s.peeked ? " (เสียเวลา)" : ""}
        </button>
      </header>

      <main className="scene" aria-live="polite">
        <div className="awning" />
        <div className="bulbs">{Array.from({ length: 6 }, (_, i) => <span key={i} />)}</div>
        <div className="who">
          <div className="tag">{region.tag} · {c.name}</div>
          <Avatar look={c.look} mood={s.mood} />
          <div className="lvl"><span>{LEVEL_NAME[level]}</span><Hearts points={bond.points} /></div>
        </div>
        <div className="talk">
          <div className="bubble">
            {s.bubble.kind === "hidden" && <span className="hid">{s.bubble.main}</span>}
            {s.bubble.kind === "text" && <span>{s.bubble.main}</span>}
            {s.bubble.kind === "feedback" && <span className="fb">{s.bubble.main}</span>}
            {s.bubble.sub && <div className="sub">{s.bubble.sub}</div>}
          </div>
          <div className="pat"><div style={{ width: `${pct}%`, background: barColor }} /></div>
          <div className="acts">
            <button onClick={replay} disabled={!canAct}>ฟังอีกครั้ง</button>
            <button onClick={reveal} disabled={!canAct || s.revealed}>ดูข้อความ (ทิปลดครึ่ง)</button>
          </div>
        </div>
        <div className="counter" />
      </main>

      <section className="kitchen">
        <Kitchen menu={menu} build={s.build} disabled={!canAct} onChange={setOpt} />
        <div className="mortar">
          <Mortar build={s.build} />
          <button className="serve" onClick={serve} disabled={!canAct}>เสิร์ฟ</button>
        </div>
      </section>

      {s.notebook && (
        <div className="over" onClick={() => setS((p) => ({ ...p, notebook: false }))}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <h1>สมุดจดลูกค้า</h1>
            <p className="small">เปิดสมุดระหว่างลูกค้าสั่ง เสียความอดทน {Math.round(NOTEBOOK_COST * 100)}% และรอบนั้นความสนิทจะไม่เพิ่ม</p>
            <ul className="book-list">
              {s.save.cast.map((id) => {
                const cu = CUSTOMER_BY_ID[id];
                const b = bondOf(s.save, id);
                return (
                  <li key={id}>
                    <Avatar look={cu.look} mood="calm" size={44} />
                    <div>
                      <b>{cu.name}</b> <span className="small">{REGIONS[cu.region].tag} · {LEVEL_NAME[levelOf(b.points)]}</span> <Hearts points={b.points} />
                      <div>{b.learned ? describeOrder(MENUS[cu.menu], cu.usual) : <span className="small">ยังจำเมนูประจำไม่ได้</span>}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <button className="go" onClick={() => setS((p) => ({ ...p, notebook: false }))}>ปิดสมุด</button>
          </div>
        </div>
      )}

      {s.phase === "start" && !s.notebook && (
        <div className="over">
          <div className="card">
            <h1>ขอเหมือนเดิม</h1>
            <p>คุณคือแม่ค้าส้มตำ ลูกค้าจากทุกภาคพูดสั่งด้วยสำเนียงของตัวเอง ไม่มีรูปให้ดู ต้องฟังแล้วตำให้ถูก</p>
            <p>เสิร์ฟถูกบ่อยๆ ลูกค้าจะสนิทขึ้น จาก<b>ลูกค้าใหม่</b>ที่สั่งเต็มประโยค เป็น<b>ขาประจำ</b>ที่พูดสั้นลง จนเป็น<b>ลูกค้ารู้ใจ</b>ที่เดินมาพูดแค่ &ldquo;ขอเหมือนเดิม&rdquo; คุณต้องจำเองว่าเขากินอะไร</p>
            <p className="small">วันละ {DAY_SIZE} คิว · เป้า ฿{GOAL} · พลาดหนักได้ {MAX_STRIKES} ครั้ง · ฟังซ้ำบ่อยลูกค้าหัวร้อน · ความคืบหน้าเก็บไว้ในเบราว์เซอร์นี้</p>
            <button className="go" onClick={() => begin(s.save)}>เปิดร้าน วันที่ {s.save.day} (เปิดเสียงด้วย)</button>
            <div className="minor">
              {s.save.day > 1 && <button onClick={resetAll}>เริ่มร้านใหม่ตั้งแต่วันแรก</button>}
              <button onClick={() => begin(demoSave())}>โหมดเดโม: มีลูกค้ารู้ใจแล้ว 3 คน</button>
            </div>
            <p className="small">ต้นแบบทดสอบ: บทพูดเป็นตัวอย่างที่ต้องให้คนในแต่ละภาคตรวจ เสียงใช้เสียงอ่านของเบราว์เซอร์</p>
          </div>
        </div>
      )}

      {s.phase === "end" && !s.notebook && (
        <div className="over">
          <div className="card">
            <h1>{won ? "ปิดร้านกำไรงาม" : s.strikes >= MAX_STRIKES ? "วันนี้ร้านเจ๊ง" : "ยังไม่ถึงเป้า"}</h1>
            <div className="stats">
              <div><b>฿{s.money}</b>เงินวันนี้</div>
              <div><b>{s.perfect}/{served}</b>เป๊ะ</div>
              <div><b>{knownCount}</b>ลูกค้ารู้ใจ</div>
            </div>
            {s.newlyKnown.length > 0 ? (
              <>
                <p><b>ลูกค้าที่บอกว่า &ldquo;ต่อไปขอเหมือนเดิม&rdquo; วันนี้</b></p>
                <div className="regs">
                  {s.newlyKnown.map((id) => (
                    <div className="reg" key={id}>
                      <Avatar look={CUSTOMER_BY_ID[id].look} mood="happy" size={60} />
                      <div>{CUSTOMER_BY_ID[id].name}</div>
                      <div className="small">{REGIONS[CUSTOMER_BY_ID[id].region].tag}</div>
                    </div>
                  ))}
                </div>
                <button className="claim" disabled>Claim การ์ดลูกค้ารู้ใจบน KUB Chain (เร็วๆ นี้)</button>
              </>
            ) : (
              <p className="small">ยังไม่มีลูกค้าใหม่ที่รู้ใจ เสิร์ฟถูกเองโดยไม่ใช้ตัวช่วย ความสนิทจะเพิ่มทีละขั้น</p>
            )}
            <p className="small">พรุ่งนี้มีลูกค้าหน้าใหม่แวะมาเพิ่ม</p>
            <button className="go" onClick={() => begin(s.save)}>เปิดร้าน วันที่ {s.save.day}</button>
            <button className="ghost" onClick={openNotebook}>เปิดสมุดจด</button>
          </div>
        </div>
      )}
    </div>
  );
}
