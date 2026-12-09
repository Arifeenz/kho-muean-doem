import type { Customer } from "./types";

/**
 * Plays a customer's line. Order of preference:
 * 1. a recorded file in /public/audio (customer.audio), for the main order line
 * 2. the browser's speech synthesis (placeholder voice, central-Thai accent)
 * Returns false when nothing can be played, so the UI can show the text instead.
 */
let current: HTMLAudioElement | null = null;

export function stopSpeech() {
  current?.pause();
  current = null;
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

export function hasVoice(lang: string): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  return window.speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith(lang));
}

export function speak(text: string, c: Pick<Customer, "lang" | "rate" | "pitch">, audioFile?: string): boolean {
  stopSpeech();
  if (audioFile) {
    current = new Audio(`/audio/${audioFile}`);
    current.play().catch(() => speakSynth(text, c));
    return true;
  }
  return speakSynth(text, c);
}

function speakSynth(text: string, c: Pick<Customer, "lang" | "rate" | "pitch">): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = c.lang === "en" ? "en-US" : "th-TH";
    const v = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(c.lang));
    if (v) u.voice = v;
    u.rate = c.rate;
    u.pitch = c.pitch;
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}
