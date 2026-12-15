"use client";

import Link from "next/link";
import { DayScore, Results, Standings } from "./Scores";
import { EMPTY_SCORE, maximumDemo, normalize, scoreAttempt, type Score, type Settings } from "@/game/performance";
import CookingScene from "./CookingScene";
import { ENABLE_INTERACTIVE_COOKING, onBeat, type CookingResult } from "@/game/cooking";
import River from "./River";
import Rhythm, { inGold, SHOW_RHYTHM } from "./Rhythm";
import Combo from "./Combo";
import { EMPTY_RUN, reactionFor, updateRun, type Reaction, type Run } from "@/game/feedback";
import { createPound } from "@/game/pound";
import {
  startSound, stopSound, muteSound, syncVisibility, playNotebook, playWriting, playMemoryUnlock,
} from "@/game/soundManager";
import { kitchenSound, silence, disposeAudio } from "@/game/sfx";
import { useEffect, useMemo, useRef, useState } from "react";
import Avatar from "./Avatar";
import Hearts from "./Hearts";
import Kitchen from "./Kitchen";
import Mortar from "./Mortar";
import { BONUS_STAMP, bonusOutcome, bonusVisit, DEMO_PLAN, DEMO_STAMPS, demoOutcome, demoVisit } from "@/game/demo";
import IntroOverlay, { type IntroVariant } from "./IntroOverlay";
import MemoryShelf from "./MemoryShelf";
import { CARD_OF, MEMORY_CONTRACT } from "@/game/memory";
import { customerOf, HINTS, loadStory, MOM, newStory, STORY_CAST, STORY_DAYS_TOTAL, storyDay, storyOutcome, storyVisit, writeStory, clearStory } from "@/game/story";
import { CUSTOMER_BY_ID, REGIONS } from "@/game/customers";
import { MENUS, emptyBuild, type Build } from "@/game/menus";
import {
  DAY_SIZE, GOAL, LEVEL_NAME, MAX_STRIKES, NOTEBOOK_COST, PATIENCE_SEC,
  EMPTY_BOND, describeOrder, grade, levelOf, planDay, priceOf, recordVisit,
  replayPenalty, resolveVisit, visitOrder, type Visit,
} from "@/game/rules";
import { clearSave, demoSave, loadSave, newSave, nextDay, writeSave, type Mode, type Save } from "@/game/save";
import { clearPreload, preloadOrders, speakLines, speechLoading, stopSpeech, type LineKey } from "@/game/speech";
import type { Bond, Customer, Mood } from "@/game/types";

type Phase = "start" | "order" | "cooking" | "pounding" | "celebrate" | "feedback" | "end";
type Bubble = { kind: "hidden" | "text" | "feedback"; main: string; sub?: string };


const settings = (): Settings => ({
  interactive: ENABLE_INTERACTIVE_COOKING,
  rhythm: SHOW_RHYTHM && !matchMedia("(prefers-reduced-motion: reduce)").matches,
});
function newRound() {
  return { ...initial, settings: settings(), runId: Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-") };
}

interface State {
  score: Score;
  settings: Settings;
  runId: string;
  completed: number;
  phase: Phase;
  mode: Mode;
  retry: boolean;
  run: Run;
  bonus?: boolean;
  reaction?: Reaction;
  gold?: boolean;
  cookingResult?: CookingResult;
  grew?: boolean;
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
  hints: number[];
}

const bondOf = (save: Save, id: string) => save.bonds[id] ?? EMPTY_BOND;

function withBond(save: Save, id: string, bond: Bond): Save {
  return { ...save, bonds: { ...save.bonds, [id]: bond } };
}

function majorNote(bond: Bond, delta: number) {
  if (delta < 0) return "ความสนิท −1";
  return bond.majorStreak ? "พลาดหนักครั้งแรก ความสนิทคงเดิม" : "ความสนิทคงเดิม";
}

const initial: State = {
  score: EMPTY_SCORE, runId: "", completed: 0, settings: { interactive: ENABLE_INTERACTIVE_COOKING, rhythm: SHOW_RHYTHM },
  phase: "start", run: EMPTY_RUN, mode: "normal", retry: false, save: newSave(), plan: [], index: 0, turn: 0, money: 0, strikes: 0, perfect: 0, newlyKnown: [],
  visit: null, patience: PATIENCE_SEC, replays: 0, revealed: false, peeked: false, mood: "happy",
  build: { type: "pupla", chili: 2, peanut: true },
  bubble: { kind: "hidden", main: "กดเปิดร้าน แล้วลูกค้าจะเริ่มสั่ง" }, notebook: false, hints: [],
};

function freshVisit(s: State, index: number, roll: number): State {
  const c = customerOf(s.plan[index])!;
  const before = bondOf(s.save, c.id);
  const visit = s.bonus ? bonusVisit() : s.mode === "demo" ? demoVisit(index, before)
    : s.mode === "story" ? storyVisit(s.save.day, index, before, c)
    : visitOrder(c, before, s.save.day, roll, REGIONS[c.region].usual);
  const seen = recordVisit(before, visit);
  return {
    ...s, phase: "order", cookingResult: undefined, gold: false, reaction: undefined, grew: false, retry: false, index, turn: s.turn + 1, visit, patience: PATIENCE_SEC, replays: 0,
    save: seen === before ? s.save : withBond(s.save, c.id, seen),
    revealed: false, peeked: false, mood: "calm", build: emptyBuild(MENUS[c.menu]), notebook: false,
    bubble: { kind: "hidden", main: visit.level === 3 ? "ลูกค้ารู้ใจเดินเข้ามา..." : "กำลังสั่ง... ตั้งใจฟัง" },
  };
}

function advance(s: State, roll: number): State {
  const i = s.index + 1;
  if (i >= s.plan.length || s.strikes >= MAX_STRIKES) {
    const next = nextDay(s.save, s.money, roll);
    return { ...s, phase: "end", notebook: false,
      save: s.mode === "story" ? { ...next, cast: [...STORY_CAST], unlocked: null } : next };
  }
  return freshVisit(s, i, roll);
}

/** Which recorded line this visit uses. */
function visitKey(v: Visit): LineKey {
  if (v.twist) return "twist";
  return v.level === 1 ? "say" : v.level === 2 ? "regular" : "usual";
}

function sayVisit(c: Customer, v: Visit, onFailure: () => void, annoyed = false) {
  silence();
  const line = { key: visitKey(v), text: v.text };
  if (!speakLines(c, annoyed ? [{ key: "annoy", text: REGIONS[c.region].annoy }, line] : [line], onFailure)) onFailure();
}

export default function Game() {
  const [s, setS] = useState<State>(initial);
  const [standings, setStandings] = useState<Settings | null>(null);
  const [pound] = useState(createPound);
  const bar = useRef<HTMLDivElement>(null);
  const [muted, setMuted] = useState(false);
  const [intro, setIntro] = useState<{ variant: IntroVariant; then: () => void } | null>(null);
  const quiet = useRef(false);
  const demo = s.mode === "demo";
  const c = customerOf(s.plan[s.index]) ?? CUSTOMER_BY_ID["isan-somboon"];
  const story = s.mode === "story";
  const region = REGIONS[c.region];
  const menu = MENUS[c.menu];
  const bond = bondOf(s.save, c.id);

  // Load progress once, and warm up the voice list (Chrome fills it asynchronously).
  useEffect(() => {
    const saved = loadSave();
    if (saved) setS((p) => ({ ...p, save: saved }));
    window.speechSynthesis?.getVoices();
    const visibility = () => {
      if (document.hidden) stopSpeech();
      syncVisibility();
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      stopSpeech(); clearPreload(); disposeAudio(); pound.cancel();
    };
  }, [pound]);

  useEffect(() => {
    if (s.phase === "feedback" && s.patience === 0) stopSpeech();
    if (s.phase !== "celebrate") return;
    const t = setTimeout(() => setS((p) => p.turn === s.turn && p.phase === "celebrate"
      ? { ...p, phase: "end" } : p), 1300);
    return () => clearTimeout(t);
  }, [s.phase, s.turn, s.patience]);

  // Persist progress whenever it changes.
  useEffect(() => {
    if (s.phase === "start") return;
    if (s.mode === "story") writeStory({ save: s.save, hints: s.hints });
    else writeSave(s.save, s.mode);
  }, [s.save, s.phase, s.mode, s.hints]);

  // Patience timer.
  useEffect(() => {
    if (demo || s.phase !== "order") return;
    const id = setInterval(() => {
      // Pause only while the current source buffers, not while it speaks.
      if (speechLoading()) return;
      setS((p) => {
        if (p.phase !== "order" || !p.visit) return p;
        const patience = Math.max(0, p.patience - 0.1);
        if (patience <= 0) {
          const cid = p.plan[p.index];
          const { after, delta } = resolveVisit(bondOf(p.save, cid), p.visit, "walkout", false);
          const save = withBond(p.save, cid, after);
          return {
            ...p, save, score: scoreAttempt(p.score, { index: p.index, correct: false }),
            run: updateRun(p.run, "walkout", false, false), notebook: false, patience: 0, phase: "feedback", strikes: p.strikes + 1, mood: "angry",
            bubble: { kind: "feedback", main: "รอนานเกินไป ลูกค้าเดินหนีแล้ว", sub: majorNote(after, delta) },
          };
        }
        const mood = patience / PATIENCE_SEC < 0.35 && p.mood === "calm" ? "annoy" : p.mood;
        return { ...p, patience, mood };
      });
    }, 100);
    return () => clearInterval(id);
  }, [s.phase, demo]);

  // Automatic captions do not count as a player-requested hint.
  function showFallback(visit: Visit) {
    setS((p) => p.phase === "order" && p.visit === visit && !p.revealed
      ? { ...p, bubble: { kind: "text", main: visit.text, sub: "แสดงข้อความแทนเสียง" } }
      : p);
  }

  useEffect(() => {
    const visit = s.visit;
    if (s.phase !== "order" || !visit) return;
    if (muted) { showFallback(visit); return; }
    if (s.replays > 0) return;
    const t = setTimeout(() => sayVisit(c, visit, () => showFallback(visit)), 400);
    return () => clearTimeout(t);
  }, [c, s.phase, s.visit, s.replays, muted]);

  // Next customer after feedback.
  useEffect(() => {
    if (demo || s.phase !== "feedback") return;
    const t = setTimeout(() => {
      stopSpeech();
      const roll = Math.random();
      setS((p) => p.phase !== "feedback" || p.turn !== s.turn ? p : p.retry ? freshVisit(p, p.index, roll) : advance(p, roll));
    }, 2800);
    return () => clearTimeout(t);
  }, [s.phase, s.turn, demo]);

  const canAct = s.phase === "order";

  const startDemo = () => {
    pound.cancel();
    silence();
    stopSpeech();
    if (!quiet.current) preloadOrders(DEMO_PLAN.map(id => CUSTOMER_BY_ID[id]));
    setS(freshVisit({ ...newRound(), mode: "demo", save: demoSave(), plan: [...DEMO_PLAN], turn: s.turn }, 0, 1));
  };

  const startBonus = () => {
    stopSpeech();
    silence();
    setS((p) => p.mode === "demo" && p.phase === "end" && !p.bonus
      ? freshVisit({ ...p, bonus: true }, p.index, 1) : p);
  };

  const exitDemo = () => {
    pound.cancel();
    silence();
    stopSpeech();
    clearPreload();
    stopSound();
    setS({ ...initial, save: loadSave() ?? newSave(), turn: s.turn + 1 });
  };

  const continueDemo = () => {
    pound.cancel();
    silence();
    stopSpeech();
    setS((p) => p.mode === "demo" && p.phase === "feedback" && p.turn === s.turn
      ? freshVisit(p, p.retry ? p.index : p.index + 1, 1) : p);
  };

  const begin = (save: Save) => {
    startSound(quiet.current);
    stopSpeech();
    const plan = planDay(save.cast, save.featured, save.unlocked, Math.random);
    setS(freshVisit({ ...newRound(), save, plan, turn: s.turn }, 0, Math.random()));
  };
  const beginStory = (prog: { save: Save; hints: number[] }) => {
    const d = storyDay(prog.save.day);
    if (!d) return;
    stopSpeech();
    setS(freshVisit({ ...newRound(), mode: "story", save: prog.save, hints: prog.hints, plan: [...d.plan], turn: s.turn }, 0, 1));
  };
  const startStory = () => {
    startSound(quiet.current);
    const saved = loadStory();
    if (saved && saved.save.day > 1 && saved.save.day <= STORY_DAYS_TOTAL) beginStory(saved);
    else setIntro({ variant: "story", then: () => beginStory(newStory()) });
  };
  const restartStory = () => {
    clearStory();
    setS({ ...initial, save: loadSave() ?? newSave(), turn: s.turn + 1 });
    setIntro({ variant: "story", then: () => beginStory(newStory()) });
  };
  const toTitle = () => {
    stopSound();
    stopSpeech();
    setS({ ...initial, save: loadSave() ?? newSave(), turn: s.turn + 1 });
  };
  const resetAll = () => {
    clearSave();
    setS((p) => ({ ...p, save: newSave() }));
  };

  const setOpt = (key: string, value: string | number | boolean) => {
    if (!canAct || s.build[key] === value) return;
    const added = key === "chili" ? Number(value) > Number(s.build[key])
      : key === "peanut" ? value === true : true;
    if (!muted && added) kitchenSound(key);
    setS((p) => ({ ...p, build: { ...p.build, [key]: value } }));
  };

  const replay = () => {
    if (!canAct || !s.visit) return;
    const replays = s.replays + 1;
    const cost = demo ? 0 : replayPenalty(replays) * PATIENCE_SEC;
    const mood: Mood = replays >= 3 ? "angry" : replays === 2 ? "annoy" : s.mood;
    setS((p) => ({ ...p, replays, mood, patience: Math.max(1, p.patience - cost) }));
    const visit = s.visit;
    sayVisit(c, visit, () => showFallback(visit), replays >= 2);
  };

  const reveal = () => {
    if (!canAct || !s.visit) return;
    const text = s.visit.text;
    setS((p) => ({ ...p, revealed: true, bubble: { kind: "text", main: text } }));
  };

  const openNotebook = () => {
    if (!s.notebook) playNotebook();
    if (canAct && !s.peeked) {
      setS((p) => ({ ...p, notebook: true, peeked: true, patience: demo ? p.patience : Math.max(1, p.patience - NOTEBOOK_COST * PATIENCE_SEC) }));
    } else {
      setS((p) => ({ ...p, notebook: true }));
    }
  };

  const serve = (manual: boolean) => {
    if (!canAct || !s.visit) return;
    if (menu.options.some((o) => s.build[o.key] === null)) {
      setS((p) => ({ ...p, bubble: { ...p.bubble, sub: "เลือกเมนูก่อนเสิร์ฟ" } }));
      return;
    }
    if (manual) {
      stopSpeech();
      silence();
      // Freeze both the build and tip clock at the same order boundary.
      setS((p) => p.turn === s.turn && p.phase === "order"
        ? { ...p, phase: "cooking", build: { ...s.build }, patience: s.patience } : p);
      return;
    }
    settle();
  };

  const settle = (result?: CookingResult) => {
    if (!s.visit || s.phase !== (result ? "cooking" : "order")) return;
    const hit = demo && SHOW_RHYTHM && (ENABLE_INTERACTIVE_COOKING
      ? !!result && onBeat(result) : inGold(bar.current));
    const helped = s.revealed || s.peeked;
    const r = grade(menu, s.build, s.visit.order, s.patience, helped);
    const storyRes = story && !s.bonus ? storyOutcome(s.save.day, s.index, bond, s.visit, r, helped) : null;
    const attempt = s.bonus ? bonusOutcome(bond, r) : demo ? demoOutcome(s.index, bond, s.visit, r, helped) : storyRes;
    const storyNote = storyRes?.note;
    const storyHint = storyRes?.hint;
    const { after, delta, major, firstKnown, firstMemory } = attempt ?? resolveVisit(bond, s.visit, r, helped);
    const retry = attempt?.retry ?? false;
    const run = s.bonus ? s.run : updateRun(s.run, r.kind, retry, hit);
    const reaction = reactionFor(s.visit.order, s.build, firstMemory || !!(s.bonus && attempt?.finished));
    const gold = hit && !retry && r.kind === "perfect";
    const bondNote = major ? majorNote(after, delta)
      : delta > 0 ? "ความสนิท +1" : helped && r.kind === "perfect" ? "ใช้ตัวช่วย ความสนิทไม่เพิ่ม" : "";
    let bubble: Bubble;
    let mood: Mood;
    if (r.kind === "perfect") {
      const main = firstKnown ? region.known : region.ok;
      const praise = s.bonus ? "จำได้ แถมยังรู้ใจอีกต่างหาก!" : firstMemory ? `คุณจำ${c.name}ได้แล้ว!` : main;
      bubble = { kind: "feedback", main: praise, sub: s.bonus ? undefined : [`+฿${priceOf(menu, s.visit.order)} ทิป ฿${r.tip}`, bondNote].filter(Boolean).join(" · ") };
      mood = "happy";
    } else {
      const pay = demo ? "ลองอีกครั้งได้" : r.kind === "minor" ? `ได้ ฿${r.earn}` : "ไม่จ่าย";
      bubble = { kind: "feedback", main: region.bad, sub: [`ที่สั่งจริง: ${r.notes.join(", ")} · ${pay}`, demo ? "" : bondNote].filter(Boolean).join(" · ") };
      mood = r.kind === "minor" ? "annoy" : "angry";
    }
    if (storyNote) bubble.sub = storyNote;
    if (storyHint !== undefined) {
      bubble = { kind: "feedback", main: HINTS[storyHint].line, sub: `จดลงสมุดของแม่: ${HINTS[storyHint].note}` };
    }
    if (retry && helped && r.kind === "perfect") {
      bubble.sub = "ลองเสิร์ฟเองโดยไม่เปิดสมุดหรือดูข้อความ เพื่อให้ลุงจำคุณได้";
    }
    const finish = (cookingResult?: CookingResult) => {
      silence();
      if (!quiet.current) {
        const key = r.kind !== "perfect" ? "bad" : firstKnown ? "known" : "ok";
        const newHint = storyHint !== undefined && !s.hints.includes(storyHint);
        const recorded = newHint || (!bond.learned && after.learned);
        const afterVoice = firstMemory && !retry ? playMemoryUnlock : recorded ? playWriting : undefined;
        speakLines(c, [{ key, text: region[key] }], undefined, afterVoice);
      }
      const completed = Date.now();
      setS((p) => p.phase !== (result ? "cooking" : "pounding") || p.turn !== s.turn ? p : ({
        ...p, cookingResult, run, reaction, gold, grew: delta > 0,
        completed: !p.bonus && attempt?.finished ? completed : p.completed,
        score: scoreAttempt(p.score, {
          index: p.index, correct: r.kind === "perfect", retry, surprise: p.bonus,
          firstMemory, twist: p.visit?.twist, gold: gold && p.settings.rhythm, cooking: cookingResult,
        }),
        phase: attempt?.finished ? "celebrate" : "feedback", retry, bubble, mood,
        money: p.money + (attempt?.earn ?? r.earn),
        strikes: p.strikes + Number(!demo && !story && major),
        hints: storyHint !== undefined && !p.hints.includes(storyHint) ? [...p.hints, storyHint] : p.hints,
        perfect: p.perfect + Number(!s.bonus && !retry && r.kind === "perfect"),
        newlyKnown: !demo && firstKnown ? [...p.newlyKnown, c.id] : p.newlyKnown,
        save: s.bonus ? p.save : withBond(p.save, c.id, after),
      }));
    };
    if (result) return finish(result);
    const start = performance.now();
    if (!pound.start(() => finish(ENABLE_INTERACTIVE_COOKING ? {
      mode: "auto", poundCount: 2, perfectPounds: 0, mixCompleted: false,
      assistedMix: false, durationMs: Math.round(performance.now() - start),
    } : undefined))) return;
    stopSpeech();
    silence();
    if (!muted) kitchenSound("pound", !firstMemory && run.combo > s.run.combo ? run.combo : 0);
    setS((p) => p.turn === s.turn && p.phase === "order" ? { ...p, phase: "pounding" } : p);
  };

  const ceiling = useMemo(() => maximumDemo(s.settings), [s.settings]);
  const liveScore = demo ? normalize(s.score.raw, ceiling) : s.score.raw;
  const pct = (s.patience / PATIENCE_SEC) * 100;
  const barColor = pct > 50 ? "var(--pap)" : pct > 25 ? "var(--lamp)" : "var(--chili)";
  const won = s.money >= GOAL && s.strikes < MAX_STRIKES;
  const served = s.phase === "start" ? 0 : Math.min(s.index + 1, s.plan.length || DAY_SIZE);
  const dayShown = s.phase === "end" ? s.save.day - 1 : s.save.day;
  const knownCount = s.save.cast.filter((id) => levelOf(bondOf(s.save, id).points) === 3).length;
  const level = levelOf(bond.points);
  const earnedCards = s.save.cast.filter((id) => CARD_OF[id] && levelOf(bondOf(s.save, id).points) === 3).map((id) => CARD_OF[id]);
  const stamp = demo ? (s.bonus ? BONUS_STAMP : DEMO_STAMPS[s.index]) : undefined;
  const subtitle = s.visit ? c.en?.[visitKey(s.visit)] : undefined;

  return (
    <div className={demo ? "game demo" : "game"}>
      <header className="hud">
        {demo ? <>
          <b>{s.bonus ? "จานพิเศษ" : `DEMO · ${served}/${s.plan.length}`}<span className="live-score">{liveScore} คะแนน</span></b>
          <button className="book" onClick={startDemo}>เริ่มเดโมใหม่</button>
          <button className="book" onClick={exitDemo}>ออกจากเดโม</button>
        </> : <>
        <div className="title">ขอเหมือนเดิม</div>
        <div>วันที่ <b>{dayShown}</b></div>
        <div>เงิน <b>฿{s.money}</b> / ฿{GOAL}<span className="live-score">{liveScore} คะแนน</span></div>
        <div>ลูกค้า <b>{served}/{s.plan.length || DAY_SIZE}</b></div>
        <div className="lives" aria-label={`พลาดหนักไปแล้ว ${s.strikes} จาก ${MAX_STRIKES}`}>
          {Array.from({ length: MAX_STRIKES }, (_, k) => <i key={k} className={k < s.strikes ? "off" : ""} />)}
        </div>
        </>}
        <button className="book" onClick={openNotebook} disabled={!canAct && s.phase !== "end"}>
          สมุดของแม่{!demo && canAct && !s.peeked ? " (เสียเวลา)" : ""}
        </button>
        <button className="book mute" aria-pressed={muted} onClick={() => {
          quiet.current = !muted;
          muteSound(!muted);
          setMuted(!muted);
          stopSpeech();
          silence();
        }}>{muted ? "เปิดเสียง" : "ปิดเสียง"}</button>
      </header>

      {s.phase === "cooking" ? (
        <CookingScene key={s.turn} build={s.build} rhythm={demo && SHOW_RHYTHM}
          muted={muted} onFinish={settle} />
      ) : <>
      <main className="scene" aria-live="polite">
        <div className="scenery"><River panorama /></div>
        <div className="awning" />
        <div className="bulbs">{Array.from({ length: 6 }, (_, i) => <span key={i} />)}</div>
        {demo && s.phase === "order" && stamp && (
          <div key={`stamp-${s.turn}`} className="stamp" aria-hidden><b>{stamp.th}</b><small>{stamp.en}</small></div>
        )}
        <div key={s.turn} className={`who ${s.cookingResult?.mode === "manual" ? "returned" : ""} ${s.phase === "order" ? "chat" : ""} ${demo && s.index === 2 ? "greet" : ""}`}>
          <div className="tag">{region.tag} · {c.name}</div>
          <Avatar reaction={s.reaction} id={c.id} look={c.look} mood={s.mood} />
          <div className="lvl"><span>{LEVEL_NAME[level]}</span><span key={s.phase} className={s.grew ? "pop" : ""}><Hearts points={bond.points} /></span></div>
        </div>
        <div className="talk">
          {!s.bonus && !s.retry && s.run.combo > 0 && s.reaction && (
            <Combo count={s.run.combo} />
          )}
          <div className="bubble">
            {s.bubble.kind === "hidden" && <span className="hid">{s.bubble.main}</span>}
            {s.bubble.kind === "text" && <span>{s.bubble.main}</span>}
            {demo && s.bubble.kind === "text" && subtitle && <small className="en-sub">{subtitle}</small>}
            {s.bubble.kind === "feedback" && <span className="fb">{s.bubble.main}</span>}

            {s.bubble.sub && <div className="sub">{s.bubble.sub}</div>}
            {demo && !s.bonus && s.retry && <div className="sub">คิวนี้ 0 คะแนน · ลองใหม่เพื่อผ่านเท่านั้น</div>}
          </div>
          {!demo && <div className="pat"><div style={{ width: `${pct}%`, background: barColor }} /></div>}
          {demo && s.phase === "feedback" ? (
            <button className="serve demo-next" onClick={continueDemo}>{s.retry ? "ลองคิวเดิมอีกครั้ง" : "ไปคิวถัดไป"}</button>
          ) : <div className="acts">
            <button onClick={replay} disabled={!canAct || muted}>ฟังอีกครั้ง</button>
            <button onClick={reveal} disabled={!canAct || s.bubble.kind === "text"}>{demo ? "ดูข้อความ" : "ดูข้อความ (ทิปลดครึ่ง)"}</button>
          </div>}
        </div>
        <div className="counter" />
      </main>

      <section className="kitchen">
        <Kitchen menu={menu} build={s.build} disabled={!canAct} onChange={setOpt} />
        <div className={`mortar${s.phase === "pounding" ? " pounding" : ""}${s.gold && s.run.streak >= 3 && !s.bonus ? " golden" : ""}`}>
          <Mortar build={s.build} />
          {ENABLE_INTERACTIVE_COOKING && !s.gold && (
            <button className="auto-cook" onClick={() => serve(false)} disabled={!canAct}>ตำอัตโนมัติ</button>
          )}
          {demo && SHOW_RHYTHM && (!ENABLE_INTERACTIVE_COOKING || s.gold) && <div className={ENABLE_INTERACTIVE_COOKING ? "beat cooked" : "beat"}>{!ENABLE_INTERACTIVE_COOKING && <Rhythm bar={bar} />}{s.gold && <strong className="perfect-flash">PERFECT!</strong>}</div>}
          <button className="serve" onClick={() => serve(ENABLE_INTERACTIVE_COOKING)} disabled={!canAct}>{s.phase === "pounding" ? "ตำ…" : ENABLE_INTERACTIVE_COOKING ? "เริ่มตำ!" : "เสิร์ฟ"}</button>
        </div>
      </section>
      </>}

      {s.notebook && (
        <div className="over" onClick={() => setS((p) => ({ ...p, notebook: false }))}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <h1>สมุดของแม่</h1>
            <p className="small">{s.bonus ? "จานพิเศษนี้ลองได้เรื่อย ๆ สถิติ 5 คิวแรกจะคงเดิม" : demo ? "เปิดสมุดแล้วความสนิทจะไม่เพิ่ม หากเป็นคิวลุงสมบัติต้องลองใหม่" : `เปิดสมุดระหว่างลูกค้าสั่ง เสียความอดทน ${Math.round(NOTEBOOK_COST * 100)}% และรอบนั้นความสนิทจะไม่เพิ่ม`}</p>
            <ul className="book-list">
              {s.save.cast.map((id) => {
                const cu = CUSTOMER_BY_ID[id];
                const b = bondOf(s.save, id);
                return (
                  <li key={id}>
                    <Avatar id={cu.id} look={cu.look} mood="calm" size={44} />
                    <div>
                      <b>{cu.name}</b> <span className="small">{REGIONS[cu.region].tag} · {LEVEL_NAME[levelOf(b.points)]}</span> <Hearts points={b.points} />
                      <div>{b.learned ? describeOrder(MENUS[cu.menu], cu.usual) : <span className="small">ยังจำเมนูประจำไม่ได้</span>}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
            {story && (
              <div className="mom-page">
                <b>หน้าสุดท้าย · {MOM.name}</b>
                <span className="small">แม่ไม่เคยจดว่าตัวเองกินอะไร ลูกค้าแต่ละคนรู้กันคนละนิด</span>
                <ul>{HINTS.map((h, i) => <li key={i}>{s.hints.includes(i) ? h.note : "…ยังไม่มีใครเล่า"}</li>)}</ul>
              </div>
            )}
            <MemoryShelf eligible={earnedCards} />
            <button className="go" onClick={() => setS((p) => ({ ...p, notebook: false }))}>ปิดสมุด</button>
          </div>
        </div>
      )}

      {standings && <Standings settings={standings} close={() => setStandings(null)} />}
      {intro && <IntroOverlay variant={intro.variant} muted={muted} onDone={() => { const then = intro.then; setIntro(null); then(); }} />}
      {s.phase === "start" && !intro && !s.notebook && !standings && (
        <div className="over">
          <div className="card welcome">
            <div className="shop"><River /><div className="awning" />
              {demoSave().cast.map((id) => <Avatar key={id} id={id} look={CUSTOMER_BY_ID[id].look} mood="happy" />)}
            </div>
            <h1>ขอเหมือนเดิม</h1>
            <p className="small">ร้านส้มตำแม่น้อย · ท่าน้ำกำปง</p>
            <p>ฟังลูกค้าสั่ง แล้วจำให้ได้ว่าใครกินอะไร</p>
            <button className="go" onClick={() => {
              startSound(quiet.current);
              setIntro({ variant: "pitch", then: startDemo });
            }}>ทดลองเล่น 5 คิว</button>
            <button className="go story-go" onClick={startStory}>โหมดเรื่องราว · 7 วันกับร้านของแม่</button>
            <button className="ghost" onClick={() => begin(s.save)}>โหมดทั่วไป{s.save.day > 1 ? " · เล่นต่อ" : ""} · วันที่ {s.save.day}</button>
            <button className="ghost view-board" onClick={() => setStandings(settings())}>ดูอันดับบนเครื่องนี้</button>
            <Link href="/bonus" className="ghost" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 44, borderRadius: 12, textDecoration: "none" }}>Solana Memory Passport</Link>
            <details><summary>วิธีเล่น</summary>
            <p>เดโมคิดคะแนนครั้งแรกของแต่ละคิวเท่านั้น ถ้าทำผิดหรือใช้ตัวช่วยจนต้องลองใหม่ คิวนั้นได้ 0 และเริ่มคอมโบคะแนนใหม่ ลองซ้ำเพื่อผ่านได้ แต่จะไม่ได้คะแนนเพิ่ม</p>
            <p>แม่น้อยตำส้มตำริมน้ำมา 30 ปีจนข้อมือเจ็บ คุณกลับบ้านมารับร้านต่อ ลูกค้าประจำของแม่มาจากทุกภาค พูดสั่งด้วยสำเนียงของตัวเอง ไม่มีรูปให้ดู ต้องฟังแล้วตำให้ถูก และจำให้ได้เหมือนที่แม่เคยจำ</p>
            <p>เสิร์ฟถูกเองสองครั้ง ลูกค้าจะสนิทขึ้น จาก<b>ลูกค้าใหม่</b>ที่สั่งเต็มประโยค เป็น<b>ขาประจำ</b>ที่พูดสั้นลง จนเป็น<b>ลูกค้ารู้ใจ</b>ที่เดินมาพูดแค่ &ldquo;ขอเหมือนเดิม&rdquo; คุณต้องจำเองว่าเขากินอะไร</p>
            <p className="small">วันละ {DAY_SIZE} คิว · เป้า ฿{GOAL} · พลาดหนักได้ {MAX_STRIKES} ครั้ง · ฟังซ้ำบ่อยลูกค้าหัวร้อน · ความคืบหน้าเก็บไว้ในเบราว์เซอร์นี้</p>
            {ENABLE_INTERACTIVE_COOKING ? <p>เลือกเมนู พริก และถั่ว กดเริ่มตำ! แตะครก 3 ครั้ง แล้วลากช้อนเป็นวง หรือเลือกตำอัตโนมัติ ทำถูกและคลุกเองได้เพิ่ม 20 แต้ม</p> : <p>เลือกเมนู พริก และถั่ว แล้วกดเสิร์ฟครั้งเดียว</p>}
            <p>ถูกครั้งแรก +100 จำได้เองครั้งแรก +100 รับมือคำสั่งเปลี่ยนสูตร +50 คอมโบตั้งแต่จานที่ 2 เพิ่มทีละ 10 สูงสุด 40 ต่อจาน จานพิเศษแยกจากคะแนนหลัก</p>
            {SHOW_RHYTHM && <p>เมื่อมีแถบทองในเดโม {ENABLE_INTERACTIVE_COOKING ? "ตำตรงสีทองอย่างน้อย 2 ครั้ง" : "กดเสิร์ฟตรงสีทอง"} และทำถูกครั้งแรกได้เพิ่ม 30 แต้ม ทิปเท่าเดิม</p>}
            </details>
            {s.save.day > 1 && <button className="ghost" onClick={resetAll}>เริ่มร้านใหม่ตั้งแต่วันแรก</button>}
          </div>
        </div>
      )}

      {demo && s.phase === "end" && (
        <Results score={s.score} settings={s.settings} completed={s.completed} runId={s.runId}
          money={s.money} special={!!s.bonus} play={startDemo} bonus={startBonus} exit={exitDemo}>
            <div className="preview">
              <Avatar id={c.id} look={c.look} mood="happy" size={104} />
              <b>{c.name} · {region.tag}</b>
              <span>ลูกค้า{LEVEL_NAME[level]}</span>
              <Hearts points={bond.points} />
              {c.story && <div className="memory">
                <strong>{c.story.cardTitle}</strong>
                <em>{c.story.enTitle}</em>
                <span>{c.story.memory}</span>
                <span className="en-sub">{c.story.enMemory}</span>
                <span className="souvenir">ของที่ระลึก: {c.story.souvenir}</span>
              </div>}
              {!MEMORY_CONTRACT && <small>การ์ดตัวอย่าง · ยังไม่ได้ Mint NFT</small>}
            </div>
            <MemoryShelf eligible={earnedCards} />
        </Results>
      )}

      {!demo && !story && s.phase === "end" && !s.notebook && (
        <div className="over">
          <div className="card">
            <h1>{won ? "ปิดร้านกำไรงาม" : s.strikes >= MAX_STRIKES ? "วันนี้ร้านเจ๊ง" : "ยังไม่ถึงเป้า"}</h1>
            <div className="stats">
              <div><b>฿{s.money}</b>เงินวันนี้</div>
              <div><b>{s.perfect}/{served}</b>เป๊ะ</div>
              <div><b>{knownCount}</b>ลูกค้ารู้ใจ</div>
            </div>
            <DayScore day={dayShown} runId={s.runId} score={s.score} />
            <p className="small">Best Combo ×{s.run.best}</p>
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
                <MemoryShelf eligible={earnedCards} />
              </>
            ) : (
              <p className="small">ยังไม่มีลูกค้าใหม่ที่รู้ใจ เสิร์ฟถูกเองโดยไม่ดูข้อความหรือสมุดของแม่ จะได้ความสนิทเพิ่มครั้งละ 1 แต้ม</p>
            )}
            {s.save.unlocked && <p className="small">พรุ่งนี้มีลูกค้าหน้าใหม่แวะมาเพิ่ม</p>}
            <button className="go" onClick={() => begin(s.save)}>เปิดร้าน วันที่ {s.save.day}</button>
            <button className="ghost" onClick={openNotebook}>เปิดสมุดของแม่</button>
          </div>
        </div>
      )}
      {story && s.phase === "end" && !s.notebook && s.save.day <= STORY_DAYS_TOTAL && (
        <div className="over">
          <div className="card story-end">
            <h1>ปิดร้าน วันที่ {s.save.day - 1}</h1>
            <div className="stats">
              <div><b>฿{s.money}</b>เงินวันนี้</div>
              <div><b>{s.perfect}/{served}</b>เป๊ะ</div>
              <div><b>{s.hints.length}/3</b>คำใบ้สูตรแม่</div>
            </div>
            {storyDay(s.save.day - 1)?.close && <p className="call">📞 {storyDay(s.save.day - 1)?.close}</p>}
            <button className="go" onClick={() => beginStory({ save: s.save, hints: s.hints })}>{storyDay(s.save.day)?.open}</button>
            <button className="ghost" onClick={openNotebook}>เปิดสมุดของแม่</button>
            <button className="ghost" onClick={toTitle}>กลับหน้าแรก (เล่นต่อได้ภายหลัง)</button>
          </div>
        </div>
      )}

      {story && s.phase === "end" && !s.notebook && s.save.day > STORY_DAYS_TOTAL && (
        <div className="over">
          <div className="card story-ending">
            <Avatar id={MOM.id} look={MOM.look} mood="happy" size={120} />
            <h1>หน้าสุดท้ายของสมุดแม่</h1>
            <p className="call">แม่ชิมคำแรก แล้วเงียบไปครู่หนึ่ง<br /><b>“30 ปี เพิ่งมีคนตำให้แม่กิน”</b></p>
            <p className="small">แม่หยิบปากกา เขียนบรรทัดสุดท้ายลงในสมุดด้วยลายมือตัวเอง<br />ตำปู · เผ็ด 2 เม็ด · ไม่ใส่ถั่ว</p>
            <p className="sign">ส้มตำแม่น้อย · ขอเหมือนเดิม</p>
            <p className="small">“ร้านนี้เป็นของลูกแล้วนะ” — Mom: &ldquo;It&apos;s your stall now.&rdquo;</p>
            <MemoryShelf eligible={earnedCards} />
            <button className="go" onClick={toTitle}>เปิดร้านต่อในโหมดทั่วไป</button>
            <button className="ghost" onClick={restartStory}>เริ่มเรื่องใหม่</button>
          </div>
        </div>
      )}
    </div>
  );
}
