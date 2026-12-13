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

// Called only from direct button gestures. Speech always has priority.
export function kitchenSound(key: string) {
  if (speechActive() || !window.AudioContext) return;
  try {
    const audio = ctx ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume().catch(() => {});
    const pound = key === "pound";
    const freq = pound ? 190 : key === "chili" ? 820 : key === "peanut" ? 580 : 390;
    for (const delay of pound ? [0.105, 0.33] : [0]) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const at = audio.currentTime + delay;
      osc.frequency.setValueAtTime(freq, at);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, at + 0.064);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(pound ? 0.085 : 0.035, at + 0.005);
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
