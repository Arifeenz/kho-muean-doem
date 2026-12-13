export const ENABLE_INTERACTIVE_COOKING = true;
export const ENTER_MS = 300, HIT_MS = 330, PLATE_MS = 480;
export const TURN = Math.PI * 2;

export type Point = { x: number; y: number };
export type CookingResult = {
  mode: "manual" | "auto";
  poundCount: number;
  perfectPounds: number;
  mixCompleted: boolean;
  assistedMix: boolean;
  durationMs: number;
};

export type Cooking = {
  stage: "enter" | "pound" | "mix" | "plate" | "done";
  elapsed: number;
  age: number;
  hits: number;
  gold: number;
  mixed: number;
  assisted: boolean;
};

export const initialCooking: Cooking = {
  stage: "enter", elapsed: 0, age: 0, hits: 0, gold: 0, mixed: 0, assisted: false,
};

type Action = { type: "tick"; ms: number } | { type: "hit"; gold: boolean }
  | { type: "stir"; progress: number } | { type: "assist" };

function mix(s: Cooking, progress: number): Cooking {
  return progress >= 1 ? { ...s, stage: "plate", age: 0, mixed: 1 }
    : { ...s, mixed: Math.max(s.mixed, progress) };
}

export function cook(s: Cooking, action: Action): Cooking {
  if (s.stage === "done") return s;
  switch (action.type) {
    case "hit":
      if (s.stage !== "pound" || (s.hits && s.age < HIT_MS) || s.hits >= 3) return s;
      return { ...s, age: 0, hits: s.hits + 1, gold: s.gold + Number(action.gold) };
    case "assist":
      return s.stage === "mix" ? { ...s, assisted: true } : s;
    case "stir":
      return s.stage === "mix" && !s.assisted ? mix(s, action.progress) : s;
    case "tick": {
      const t = { ...s, age: s.age + action.ms, elapsed: s.elapsed + action.ms };
      if (t.stage === "enter" && t.age >= ENTER_MS) return { ...t, stage: "pound", age: 0 };
      if (t.stage === "pound" && t.hits === 3 && t.age >= HIT_MS) return { ...t, stage: "mix", age: 0 };
      if (t.stage === "mix" && t.assisted) return mix(t, t.mixed + action.ms / 1250);
      if (t.stage === "plate" && t.age >= PLATE_MS) return { ...t, stage: "done", age: 0 };
      return t;
    }
  }
}

export function cookingResult(s: Cooking): CookingResult {
  return { mode: "manual", poundCount: s.hits, perfectPounds: s.gold,
    mixCompleted: s.mixed === 1, assistedMix: s.assisted, durationMs: Math.round(s.elapsed) };
}

export function onBeat(result: CookingResult) {
  return result.mode === "manual" && result.perfectPounds >= 2;
}

// Coordinates relative to the mortar centre, inner radius 100.
// Track signed travel per drag so back-and-forth tremor cannot farm progress.
export type Drag = { last: Point; angle: number; base: number };
export function dragStep(drag: Drag, p: Point) {
  const { last: q, base } = drag;
  const distance = Math.hypot(p.x - q.x, p.y - q.y);
  if (distance < 3) return null;
  const radius = (v: Point) => Math.hypot(v.x, v.y);
  const delta = Math.atan2(q.x * p.y - q.y * p.x, q.x * p.x + q.y * p.y);
  if (Math.min(radius(q), radius(p)) < 16 || Math.abs(delta) > Math.PI / 2)
    return { last: p, angle: drag.angle, base, delta: 0, progress: base };
  const step = Math.sign(delta) * Math.min(Math.abs(delta), distance / 44);
  const angle = drag.angle + step;
  return { last: p, angle, base, delta: step, progress: base + Math.max(0, Math.abs(angle) - 0.09) / TURN };
}
