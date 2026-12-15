import { voicePriority } from "./soundManager";
import type { Customer, LineKey } from "./types";

export type { LineKey } from "./types";
export const LINE_KEYS: LineKey[] = ["say", "regular", "twist", "usual", "ok", "known", "bad", "annoy"];
export interface Line {
  key: LineKey;
  text: string;
}

type Voice = Pick<Customer, "id" | "lang" | "rate" | "pitch" | "voiced">;
const prepared = new Map<string, HTMLAudioElement>();
const LOAD_LIMIT = 2500;
let generation = 0;
let loading = false;
let release: (() => void) | undefined;

export function hasRecording(c: Pick<Customer, "voiced">, key: LineKey) {
  return c.voiced === true || (Array.isArray(c.voiced) && c.voiced.includes(key));
}

export function audioUrl(c: Pick<Customer, "id">, key: LineKey): string {
  return `/audio/${c.id}-${key}.mp3`;
}

// Warm just the opening order for each recorded guest. Never autoplay here.
export function preloadOrders(customers: Voice[]) {
  if (typeof Audio === "undefined") return;
  for (const c of customers) {
    const url = audioUrl(c, "say");
    if (!hasRecording(c, "say") || prepared.has(url)) continue;
    try {
      const audio = new Audio();
      audio.preload = "auto";
      prepared.set(url, audio);
      audio.onerror = () => {
        if (prepared.get(url) === audio) prepared.delete(url);
      };
      audio.src = url;
    } catch { prepared.delete(url); }
  }
}

export function clearPreload() {
  for (const audio of prepared.values()) {
    audio.onerror = null;
    audio.removeAttribute("src");
    audio.load();
  }
  prepared.clear();
}

export function speechActive() {
  return !!release;
}

export function speechLoading() {
  return loading;
}

export function stopSpeech() {
  generation++;
  loading = false;
  const cleanup = release;
  release = undefined;
  cleanup?.();
  voicePriority(false);
}

export function voiceMissing(lang: string): boolean {
  if (typeof window === "undefined" || !window.speechSynthesis) return true;
  const voices = window.speechSynthesis.getVoices();
  return voices.length > 0 && !voices.some((v) => v.lang.toLowerCase().startsWith(lang));
}

// Each source owns its handlers and timeout. Retire it before switching to
// synthesis or the next line, even if both play() rejection and error fire.
export function speakLines(c: Voice, lines: Line[], onFailure?: () => void, onComplete?: () => void): boolean {
  stopSpeech();
  if (!lines.length || typeof window === "undefined" || (typeof document !== "undefined" && document.hidden)) return false;

  function play(index: number, recorded: boolean) {
    voicePriority(true);
    const line = lines[index];
    const token = ++generation;
    let timer: ReturnType<typeof setTimeout>;
    let detach = () => {};
    release = () => { clearTimeout(timer); detach(); };

    function finish(failed: boolean): void {
      if (token !== generation) return;
      stopSpeech();
      if (failed && recorded) return play(index, false);
      // A missing annoyed preface must never swallow the actual order.
      if (index + 1 < lines.length) return next(index + 1);
      if (failed) onFailure?.();
      onComplete?.();
    }
    const fail = () => finish(true);
    const end = () => finish(false);
    function waiting() {
      if (token !== generation || loading) return;
      loading = true;
      clearTimeout(timer);
      timer = setTimeout(fail, LOAD_LIMIT);
    }
    function started() {
      if (token !== generation) return;
      loading = false;
      clearTimeout(timer);
      timer = setTimeout(fail, 20000);
    }
    waiting();
    try {
      if (recorded) {
        const url = audioUrl(c, line.key);
        const audio = prepared.get(url) ?? new Audio(url);
        prepared.delete(url);
        detach = () => {
          audio.onended = audio.onerror = audio.onplaying = audio.onwaiting = null;
          audio.pause();
        };
        audio.onplaying = started;
        audio.onwaiting = waiting;
        audio.onended = end;
        audio.onerror = fail;
        void audio.play().catch(fail);
        return;
      }
      if (voiceMissing(c.lang)) return fail();
      const synth = window.speechSynthesis;
      const u = new SpeechSynthesisUtterance(line.text);
      u.lang = c.lang === "en" ? "en-US" : "th-TH";
      const voice = synth.getVoices().find(v => v.lang.toLowerCase().startsWith(c.lang));
      if (voice) u.voice = voice;
      u.rate = Math.min(0.95, Math.max(0.8, c.rate * 0.85));
      u.pitch = Math.min(1.05, Math.max(0.95, c.pitch));
      u.onstart = started;
      u.onend = end;
      u.onerror = fail;
      detach = () => {
        u.onstart = u.onend = u.onerror = null;
        synth.cancel();
      };
      synth.speak(u);
    } catch { fail(); }
  }
  function next(index: number) {
    play(index, hasRecording(c, lines[index].key));
  }
  next(0);
  return true;
}
