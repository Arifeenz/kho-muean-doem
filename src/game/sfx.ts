import { speechActive } from "./speech";

let ctx: AudioContext | undefined;
const playing = new Set<OscillatorNode>();

export function silence() {
  for (const osc of playing) osc.disconnect();
  playing.clear();
}

export function disposeAudio() {
  silence();
  void ctx?.close().catch(() => {});
  ctx = undefined;
}

// Kitchen interactions and their animations always yield to speech.
export function kitchenSound(key: string, combo = 0) {
  if (speechActive() || !window.AudioContext) return;
  try {
    const audio = ctx ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume().catch(() => {});
    const pound = key === "pound";
    const freq = key === "strike" ? 165 + Math.random() * 45
      : key === "stir" ? 310 + Math.random() * 90 : key === "plate" ? 1080 : pound ? 190 : key === "chili" ? 820 : key === "peanut" ? 580 : 390;
    const notes = pound ? [0.105, 0.33] : key === "strike" ? [0.11] : [0];
    // Fit a quiet ascending chime between the hits and the customer's reply.
    if (combo) notes.push(0.23, 0.36);
    for (const [i, delay] of notes.entries()) {
      const chime = i >= 2;
      const pitch = chime ? 390 * 2 ** ((Math.min(combo, 8) + (i - 2) * 4) / 12) : freq;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const at = audio.currentTime + delay;
      osc.frequency.setValueAtTime(pitch, at);
      osc.frequency.exponentialRampToValueAtTime(chime ? pitch : freq * 0.45, at + 0.064);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(chime ? 0.029 : pound || key === "strike" ? 0.085 : key === "stir" ? 0.012 : 0.035, at + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.08);
      osc.connect(gain).connect(audio.destination);
      playing.add(osc);
      osc.onended = () => { playing.delete(osc); gain.disconnect(); };
      osc.start(at);
      osc.stop(at + 0.085);
    }
  } catch {
    // A blocked audio device must not interrupt cooking.
  }
}
