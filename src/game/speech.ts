import type { Customer } from "./types";

/**
 * Every line a customer can say has a key. A voiced customer (customer.voiced = true)
 * plays /audio/<customer.id>-<key>.mp3, e.g. /audio/isan-somboon-usual.mp3.
 * Missing files fall back to the browser voice for that line only.
 */
export type LineKey = "say" | "regular" | "twist" | "usual" | "ok" | "known" | "bad" | "annoy";
export const LINE_KEYS: LineKey[] = ["say", "regular", "twist", "usual", "ok", "known", "bad", "annoy"];

export interface Line {
  key: LineKey;
  text: string;
}

type Voice = Pick<Customer, "id" | "lang" | "rate" | "pitch" | "voiced">;

let current: HTMLAudioElement | null = null;
let queueId = 0;

export function speechActive() {
  return !!(current && !current.ended && !current.error)
    || !!window.speechSynthesis?.speaking || !!window.speechSynthesis?.pending;
}

export function stopSpeech() {
  queueId++;
  current?.pause();
  current = null;
  if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
}

export function audioUrl(c: Pick<Customer, "id">, key: LineKey): string {
  return `/audio/${c.id}-${key}.mp3`;
}

/** True when the device has voices loaded but none for this language. */
export function voiceMissing(lang: string): boolean {
  if (typeof window === "undefined" || !window.speechSynthesis) return true;
  const voices = window.speechSynthesis.getVoices();
  return voices.length > 0 && !voices.some((v) => v.lang.toLowerCase().startsWith(lang));
}

/**
 * Plays lines one after another (e.g. an annoyed remark, then the order again).
 * Returns false when nothing can be played, so the UI can show the text instead.
 */
export function speakLines(c: Voice, lines: Line[], onFailure?: () => void): boolean {
  stopSpeech();
  const id = queueId;
  const fail = () => { if (id === queueId) onFailure?.(); };
  if (!c.voiced) {
    if (voiceMissing(c.lang)) return false;
    return speakSynth(lines.map((l) => l.text).join(" "), c, undefined, fail);
  }
  const playAt = (i: number) => {
    if (id !== queueId || i >= lines.length) return;
    const next = () => playAt(i + 1);
    const a = new Audio(audioUrl(c, lines[i].key));
    current = a;
    a.onended = next;
    let triedSynth = false;
    const fallback = () => {
      if (id !== queueId || triedSynth) return;
      triedSynth = true;
      if (voiceMissing(c.lang) || !speakSynth(lines[i].text, c, next, fail)) fail();
    };
    a.onerror = fallback;
    a.play().catch(fallback);
  };
  playAt(0);
  return true;
}

function speakSynth(text: string, c: Voice, onEnd?: () => void, onFailure?: () => void): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = c.lang === "en" ? "en-US" : "th-TH";
    const v = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(c.lang));
    if (v) u.voice = v;
    // Browser voices garble Thai when pitch moves far from 1 or rate goes above 1,
    // so the fallback voice stays close to neutral and a little slower than normal.
    u.rate = Math.min(0.95, Math.max(0.8, c.rate * 0.85));
    u.pitch = Math.min(1.05, Math.max(0.95, c.pitch));
    if (onEnd) u.onend = onEnd;
    if (onFailure) u.onerror = onFailure;
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}
