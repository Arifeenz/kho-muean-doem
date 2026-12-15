import { useLayoutEffect, useRef, useState } from "react";
import { cook, cookingResult, dragStep, initialCooking, TURN, type CookingResult, type Drag, type Point } from "@/game/cooking";
import type { Build } from "@/game/menus";
import { kitchenSound, silence } from "@/game/sfx";
import Rhythm, { inGold } from "./Rhythm";
import { stopMixing } from "@/game/soundManager";
import { createMortar, IMPACT_MS, SERVE_MS } from "./cookingArt";
import "./cooking.css";

type Props = {
  build: Build;
  rhythm: boolean;
  muted: boolean;
  onFinish: (result: CookingResult) => void;
};

export default function CookingScene({ build, rhythm, muted, onFinish }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const assist = useRef<HTMLButtonElement>(null);
  const latest = useRef({ muted, onFinish });
  const [view, setView] = useState(initialCooking);
  useLayoutEffect(() => { latest.current = { muted, onFinish }; });

  useLayoutEffect(() => {
    const el = canvas.current!;
    const art = createMortar(el, build);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let state = initialCooking;
    let dirty = true;
    let pointer: number | undefined;
    let drag: Drag | undefined;
    let frame = 0, last = performance.now();
    function sound(key: string) {
      if (!latest.current.muted && !document.hidden) kitchenSound(key);
    }
    function release() {
      stopMixing();
      if (pointer !== undefined && el.hasPointerCapture(pointer)) el.releasePointerCapture(pointer);
      pointer = undefined;
      drag = undefined;
    }
    function dispatch(action: Parameters<typeof cook>[1]) {
      const prev = state;
      state = cook(prev, action);
      if (state === prev) return false;
      if (action.type !== "tick" || state.stage !== prev.stage) dirty = true;
      if (state.stage !== prev.stage) {
        release();
      }
      if (prev.stage !== state.stage || prev.hits !== state.hits || prev.assisted !== state.assisted ||
          Math.floor(prev.mixed * 100) !== Math.floor(state.mixed * 100)) setView(state);
      return true;
    }
    function hit(p: Point) {
      if (dispatch({ type: "hit", gold: rhythm && inGold(bar.current) })) {
        art.aim(p);
      }
    }
    function stir(p: Point, delta: number) {
      dirty = true;
      art.stir(p, delta);
      if (Math.abs(delta) > 0.005) sound("stir");
    }
    function tick(now: number) {
      const ms = Math.min(64, Math.max(0, now - last));
      last = now;
      if (state.stage === "mix" && state.assisted) {
        const a = TURN * state.mixed;
        stir({ x: 58 * Math.cos(a), y: 58 * Math.sin(a) }, TURN * ms / 1250);
      }
      const before = state.age;
      dispatch({ type: "tick", ms });
      if (state.stage === "pound" && state.hits && before < IMPACT_MS && state.age >= IMPACT_MS) sound("strike");
      if (state.stage === "plate" && before <= SERVE_MS && state.age > SERVE_MS) sound("plate");
      if (state.stage === "done") {
        latest.current.onFinish(cookingResult(state));
        return;
      }
      if (dirty || state.stage === "plate" || state.age < 800) art.draw(state, ms, reduced.matches);
      dirty = false;
      frame = requestAnimationFrame(tick);
    }
    function visibility() {
      cancelAnimationFrame(frame);
      release();
      silence();
      last = performance.now();
      if (!document.hidden) frame = requestAnimationFrame(tick);
    }
    function point(e: PointerEvent) {
      const rect = el.getBoundingClientRect();
      return { x: ((e.clientX - rect.left) / rect.width - 0.5) * 256,
        y: ((e.clientY - rect.top) / rect.height - 0.5) * 256 };
    }
    function down(e: PointerEvent) {
      if (pointer !== undefined || e.button !== 0 || document.hidden) return;
      const p = point(e);
      if (Math.hypot(p.x, p.y) > 101) return;
      if (state.stage === "pound") hit(p);
      else if (state.stage === "mix" && !state.assisted) {
        el.setPointerCapture(e.pointerId);
        pointer = e.pointerId;
        drag = { last: p, angle: 0, base: state.mixed };
        stir(p, 0);
      }
    }
    function move(e: PointerEvent) {
      if (pointer !== e.pointerId || !drag) return;
      const p = point(e);
      const scale = Math.max(1, Math.hypot(p.x, p.y) / 94);
      const next = dragStep(drag, { x: p.x / scale, y: p.y / scale });
      if (!next) return;
      drag = next;
      stir(next.last, next.delta);
      dispatch({ type: "stir", progress: next.progress });
    }
    function up(e: PointerEvent) {
      if (pointer === e.pointerId) release();
    }
    function autoMix() {
      release();
      dispatch({ type: "assist" });
    }
    function key(e: KeyboardEvent) {
      if (e.code !== "Space" && e.key !== "Enter") return;
      e.preventDefault();
      if (e.repeat || document.hidden) return;
      if (state.stage === "mix") autoMix();
      else if (state.stage === "pound") hit({ x: [0, -32, 30][state.hits], y: 8 });
    }

    const button = assist.current!;
    button.addEventListener("click", autoMix);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("lostpointercapture", up);
    el.addEventListener("keydown", key);
    window.addEventListener("resize", release);
    document.addEventListener("visibilitychange", visibility);
    el.focus({ preventScroll: true });
    visibility();
    return () => {
      cancelAnimationFrame(frame);
      release();
      silence();
      button.removeEventListener("click", autoMix);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("lostpointercapture", up);
      el.removeEventListener("keydown", key);
      window.removeEventListener("resize", release);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [build, rhythm]);

  const mixing = view.stage === "mix";
  const plated = view.mixed === 1;
  const pounding = !plated && !mixing;
  const percent = Math.floor(view.mixed * 100);
  return <main className="cook-scene" data-stage={view.stage}>
    <canvas ref={canvas} width="256" height="256" tabIndex={0} role="button"
      aria-label={pounding ? "แตะครกเพื่อตำ หรือกด Space หรือ Enter" : "ลากเป็นวง หรือกด Enter เพื่อคลุก"} />
    <section className="cook-guide">
      <div className="cook-steps">{["ตำ", "คลุก", "จัดจาน"].map((label, i) =>
        <span key={label} aria-current={i === (pounding ? 0 : mixing ? 1 : 2) ? "step" : undefined}>{i + 1} {label}</span>)}</div>
      <h2 aria-live="polite">{pounding ? "แตะในครกเพื่อตำ" : mixing ? "ลากช้อนคลุกให้เข้ากัน" : "พร้อมเสิร์ฟ!"}</h2>
      {pounding ? <>
        <strong>ตำ {view.hits}/3</strong>
        {rhythm && <div className="cook-beat"><Rhythm bar={bar} /><small>ตรงสีทอง {view.gold}/2 · ลุ้น Perfect</small></div>}
        <small>แตะ หรือกด Space / Enter</small>
      </> : <><progress max={100} value={percent} aria-label="คลุก" /><strong>{percent}%</strong></>}
      <button ref={assist} hidden={!mixing} disabled={view.assisted}>คลุกด้วยช้อน</button>
    </section>
  </main>;
}
