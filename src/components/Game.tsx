"use client";

import { useEffect, useState } from "react";
import Avatar from "./Avatar";
import Mortar from "./Mortar";
import { CUSTOMERS, REGIONS } from "@/game/customers";
import {
  DAY_SIZE, DISH_NAME, GOAL, MAX_CHILI, MAX_STRIKES, PATIENCE_SEC, PRICE,
  earnsRegular, grade, replayPenalty, shuffle,
} from "@/game/rules";
import { speak, stopSpeech } from "@/game/speech";
import type { Build, Customer, DishType, Mood } from "@/game/types";

type Phase = "start" | "order" | "feedback" | "end";
type Bubble = { kind: "hidden" | "text" | "feedback"; main: string; sub?: string };

interface State {
  phase: Phase;
  queue: Customer[];
  index: number;
  turn: number; // increments for every new customer, drives the speech effect
  money: number;
  strikes: number;
  perfect: number;
  regulars: Customer[];
  patience: number;
  replays: number;
  revealed: boolean;
  mood: Mood;
  build: Build;
  bubble: Bubble;
}

const EMPTY_BUILD: Build = { type: null, chili: 0, peanut: false };
const WAITING: Bubble = { kind: "hidden", main: "กำลังสั่ง... ตั้งใจฟัง" };

const initial: State = {
  phase: "start", queue: [], index: 0, turn: 0, money: 0, strikes: 0, perfect: 0, regulars: [],
  patience: PATIENCE_SEC, replays: 0, revealed: false, mood: "happy",
  build: { type: "pupla", chili: 2, peanut: true },
  bubble: { kind: "hidden", main: "กดเปิดร้าน แล้วลูกค้าจะเริ่มสั่ง" },
};

function freshCustomer(s: State, index: number): State {
  return {
    ...s, phase: "order", index, turn: s.turn + 1, patience: PATIENCE_SEC, replays: 0,
    revealed: false, mood: "calm", build: EMPTY_BUILD, bubble: WAITING,
  };
}

function advance(s: State): State {
  const i = s.index + 1;
  if (i >= s.queue.length || s.strikes >= MAX_STRIKES) return { ...s, phase: "end" };
  return freshCustomer(s, i);
}

/** True when the device has voices loaded but none for this language. */
function voiceMissing(lang: string): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return true;
  const voices = window.speechSynthesis.getVoices();
  return voices.length > 0 && !voices.some((v) => v.lang.toLowerCase().startsWith(lang));
}

export default function Game() {
  const [s, setS] = useState<State>(initial);
  const cur = s.queue[s.index] ?? CUSTOMERS[1];
  const region = REGIONS[cur.region];

  // Load voices early (Chrome fills the list asynchronously).
  useEffect(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
    return stopSpeech;
  }, []);

  // Patience timer.
  useEffect(() => {
    if (s.phase !== "order") return;
    const id = setInterval(() => {
      setS((p) => {
        if (p.phase !== "order") return p;
        const patience = Math.max(0, p.patience - 0.1);
        if (patience <= 0) {
          return {
            ...p, patience: 0, phase: "feedback", strikes: p.strikes + 1, mood: "angry",
            bubble: { kind: "feedback", main: "รอนานเกินไป ลูกค้าเดินหนีแล้ว" },
          };
        }
        const mood = patience / PATIENCE_SEC < 0.35 && p.mood === "calm" ? "annoy" : p.mood;
        return { ...p, patience, mood };
      });
    }, 100);
    return () => clearInterval(id);
  }, [s.phase]);

  // Speak the order when a new customer arrives.
  useEffect(() => {
    if (s.turn === 0) return;
    const c = s.queue[s.index];
    if (!c) return;
    const t = setTimeout(() => {
      const ok = c.audio || !voiceMissing(c.lang) ? speak(c.text, c, c.audio) : false;
      if (!ok) {
        setS((p) => ({ ...p, bubble: { kind: "text", main: c.text, sub: "เครื่องนี้ไม่มีเสียงภาษานี้ เลยแสดงข้อความแทน" } }));
      }
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.turn]);

  // Move to the next customer after feedback.
  useEffect(() => {
    if (s.phase !== "feedback") return;
    const t = setTimeout(() => setS(advance), 2600);
    return () => clearTimeout(t);
  }, [s.phase, s.turn]);

  const start = () => {
    const queue = shuffle(CUSTOMERS).slice(0, DAY_SIZE);
    setS(freshCustomer({ ...initial, queue, turn: s.turn }, 0));
  };

  const canAct = s.phase === "order";
  const setBuild = (b: Partial<Build>) => canAct && setS((p) => ({ ...p, build: { ...p.build, ...b } }));

  const replay = () => {
    if (!canAct) return;
    const replays = s.replays + 1;
    const cost = replayPenalty(replays) * PATIENCE_SEC;
    const mood: Mood = replays >= 3 ? "angry" : replays === 2 ? "annoy" : s.mood;
    setS((p) => ({ ...p, replays, mood, patience: Math.max(1, p.patience - cost) }));
    const line = replays >= 2 && !cur.audio ? `${region.annoy} ${cur.text}` : cur.text;
    if (!speak(line, cur, cur.audio)) reveal();
  };

  const reveal = () => {
    if (!canAct) return;
    setS((p) => ({ ...p, revealed: true, bubble: { kind: "text", main: cur.text } }));
  };

  const serve = () => {
    if (!canAct) return;
    if (!s.build.type) {
      setS((p) => ({ ...p, bubble: { ...p.bubble, sub: "เลือกเมนูก่อนเสิร์ฟ" } }));
      return;
    }
    const r = grade(s.build, cur.order, s.patience, s.revealed);
    const regular = earnsRegular(r, s.revealed, s.replays) && !s.regulars.some((c) => c.id === cur.id);
    let bubble: Bubble;
    let mood: Mood;
    if (r.kind === "perfect") {
      bubble = { kind: "feedback", main: region.ok, sub: `+฿${PRICE[cur.order.type]} ทิป ฿${r.tip}` };
      mood = "happy";
      speak(region.ok, cur);
    } else {
      bubble = {
        kind: "feedback", main: region.bad,
        sub: `ที่สั่งจริง: ${r.notes.join(", ")} · ${r.kind === "minor" ? `ได้ ฿${r.earn}` : "ไม่จ่าย"}`,
      };
      mood = r.kind === "minor" ? "annoy" : "angry";
      speak(region.bad, cur);
    }
    setS((p) => ({
      ...p, phase: "feedback", bubble, mood, money: p.money + r.earn,
      strikes: p.strikes + (r.kind === "wrong" ? 1 : 0),
      perfect: p.perfect + (r.kind === "perfect" ? 1 : 0),
      regulars: regular ? [...p.regulars, cur] : p.regulars,
    }));
  };

  const pct = (s.patience / PATIENCE_SEC) * 100;
  const barColor = pct > 50 ? "var(--pap)" : pct > 25 ? "var(--lamp)" : "var(--chili)";
  const won = s.money >= GOAL && s.strikes < MAX_STRIKES;
  const served = s.phase === "start" ? 0 : Math.min(s.index + 1, DAY_SIZE);

  return (
    <div className="game">
      <header className="hud">
        <div className="title">ร้านส้มตำฟังเสียง</div>
        <div>เงิน <b>฿{s.money}</b> / ฿{GOAL}</div>
        <div>ลูกค้า <b>{served}/{DAY_SIZE}</b></div>
        <div className="lives" aria-label={`พลาดหนักไปแล้ว ${s.strikes} จาก ${MAX_STRIKES}`}>
          {Array.from({ length: MAX_STRIKES }, (_, k) => <i key={k} className={k < s.strikes ? "off" : ""} />)}
        </div>
      </header>

      <main className="scene" aria-live="polite">
        <div className="awning" />
        <div className="bulbs">{Array.from({ length: 6 }, (_, i) => <span key={i} />)}</div>
        <div className="who">
          <div className="tag">{region.tag} · {cur.name}</div>
          <Avatar look={cur.look} mood={s.mood} />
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
        <div>
          <div className="row">
            <span className="lbl">เมนู</span>
            {(Object.keys(DISH_NAME) as DishType[]).map((t) => (
              <button key={t} className="opt" aria-pressed={s.build.type === t} onClick={() => setBuild({ type: t })}>
                {DISH_NAME[t]}
              </button>
            ))}
          </div>
          <div className="row">
            <span className="lbl">พริก</span>
            <button className="step" aria-label="ลดพริก" onClick={() => setBuild({ chili: Math.max(0, s.build.chili - 1) })}>−</button>
            <div className="chilis">
              {Array.from({ length: MAX_CHILI }, (_, i) => (
                <svg key={i} viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                  <path d="M3 6 q9 -4 15 8 q-8 4 -15 -8z" fill={i < s.build.chili ? "#e5392b" : "#3a4a45"} />
                </svg>
              ))}
              <span className="num">{s.build.chili}</span>
            </div>
            <button className="step" aria-label="เพิ่มพริก" onClick={() => setBuild({ chili: Math.min(MAX_CHILI, s.build.chili + 1) })}>+</button>
          </div>
          <div className="row">
            <span className="lbl">ถั่ว</span>
            <button className="opt" aria-pressed={s.build.peanut} onClick={() => setBuild({ peanut: !s.build.peanut })}>
              {s.build.peanut ? "ใส่ถั่ว" : "ไม่ใส่ถั่ว"}
            </button>
          </div>
        </div>
        <div className="mortar">
          <Mortar build={s.build} />
          <button className="serve" onClick={serve} disabled={!canAct}>เสิร์ฟ</button>
        </div>
      </section>

      {s.phase === "start" && (
        <div className="over">
          <div className="card">
            <h1>ร้านส้มตำฟังเสียง</h1>
            <p>ลูกค้าจะพูดสั่งส้มตำด้วยภาษาของตัวเอง ทั้งอีสาน เหนือ ใต้ กลาง ไทยปนอังกฤษ และฝรั่ง ไม่มีรูปให้ดู ต้องฟังแล้วตำให้ถูก</p>
            <p>เลือกเมนู จำนวนพริก และใส่ถั่วหรือไม่ แล้วกดเสิร์ฟก่อนหลอดความอดทนหมด ฟังซ้ำได้ แต่ถ้าขอบ่อยลูกค้าจะหัวร้อน ทำยอดให้ถึง ฿{GOAL} ภายในลูกค้า {DAY_SIZE} คน พลาดหนักได้ {MAX_STRIKES} ครั้ง</p>
            <button className="go" onClick={start}>เปิดร้าน (เปิดเสียงด้วย)</button>
            <p className="small">ต้นแบบทดสอบ: บทพูดเป็นตัวอย่างที่ต้องให้คนในแต่ละภาคตรวจ เสียงใช้เสียงอ่านของเบราว์เซอร์ ยังไม่ใช่เสียงจริง</p>
          </div>
        </div>
      )}

      {s.phase === "end" && (
        <div className="over">
          <div className="card">
            <h1>{won ? "ปิดร้านกำไรงาม" : s.strikes >= MAX_STRIKES ? "ร้านเจ๊งวันนี้" : "ยังไม่ถึงเป้า"}</h1>
            <div className="stats">
              <div><b>฿{s.money}</b>เงิน</div>
              <div><b>{s.perfect}/{served}</b>เป๊ะ</div>
              <div><b>{s.strikes}</b>พลาดหนัก</div>
            </div>
            <p><b>ลูกค้าประจำที่ได้วันนี้</b></p>
            <div className="regs">
              {s.regulars.length === 0 && <p className="small">ยังไม่มี ต้องเสิร์ฟถูกเป๊ะโดยไม่เปิดข้อความ</p>}
              {s.regulars.map((c) => (
                <div className="reg" key={c.id}>
                  <Avatar look={c.look} mood="happy" size={60} />
                  <div>{c.name}</div>
                  <div className="small">{REGIONS[c.region].tag}</div>
                </div>
              ))}
            </div>
            <button className="claim" disabled>Claim ลูกค้าประจำบน KUB Chain (เร็วๆ นี้)</button>
            <button className="go" onClick={start}>เปิดร้านอีกรอบ</button>
          </div>
        </div>
      )}
    </div>
  );
}
