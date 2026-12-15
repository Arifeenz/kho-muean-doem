// One audio graph per mounted game. Speech stays on its own media/OS channel.
const clips = {
  music: ["bgm-kampong-pier", .12],
  river: ["amb-riverside", .15],
  birds: ["amb-birds", .12],
  hit: ["sfx-pestle-hit", .65],
  alt: ["sfx-pestle-alt", .65],
  mixing: ["sfx-mixing", .4],
  chili: ["sfx-chili-drop", .4],
  peanut: ["sfx-peanuts", .45],
  plate: ["sfx-serve", .5],
  notebook: ["sfx-notebook", .4],
  writing: ["sfx-writing", .35],
  memory: ["sfx-memory-unlock", .55],
} as const;
type Sound = keyof typeof clips;
type Track = { source: AudioBufferSourceNode; gain: GainNode };
type Mixer = {
  ctx: AudioContext;
  background: GainNode;
  effects: GainNode;
  buffers: Map<Sound, AudioBuffer>;
  requests: Map<Sound, Promise<void>>;
  tracks: Map<Sound, Track>;
  abort: AbortController;
};

let mixer: Mixer | undefined;
let running = false;
let muted = false;
let speaking = false;
let alternate = false;
let birdTimer: ReturnType<typeof setTimeout> | undefined;
let stirTimer: ReturnType<typeof setTimeout> | undefined;

function audible() {
  return running && !muted && typeof document !== "undefined" && !document.hidden;
}

function ramp(param: AudioParam, target: number, seconds: number, now: number) {
  const value = param.value;
  param.cancelScheduledValues(now);
  param.setValueAtTime(value, now);
  param.linearRampToValueAtTime(target, now + seconds);
}

function preload(m: Mixer, name: Sound) {
  const cached = m.requests.get(name);
  if (cached) return cached;
  const request = (async () => {
    try {
      const response = await fetch("/sound/" + clips[name][0] + ".mp3", { signal: m.abort.signal });
      if (!response.ok) return;
      const data = await response.arrayBuffer();
      if (m !== mixer) return;
      const buffer = await m.ctx.decodeAudioData(data);
      if (m === mixer) m.buffers.set(name, buffer);
    } catch {
      // Missing, blocked and unsupported assets use the existing synthesized cues.
    }
  })();
  m.requests.set(name, request);
  return request;
}

function stop(name: Sound, fade = 0) {
  const m = mixer;
  const track = m?.tracks.get(name);
  if (!m || !track) return;
  m.tracks.delete(name);
  const now = m.ctx.currentTime;
  if (fade) ramp(track.gain.gain, 0, fade, now);
  else track.gain.disconnect();
  track.source.stop(now + fade);
}

function play(name: Sound, rate = 1) {
  const m = mixer;
  const buffer = m?.buffers.get(name);
  const bed = name === "music" || name === "river";
  if (!m || !buffer || !audible() || (speaking && !bed)) return false;
  const loop = bed || name === "mixing";
  if (m.tracks.has(name)) {
    if (loop || name === "birds") return true;
    stop(name);
  }
  const source = m.ctx.createBufferSource();
  const gain = m.ctx.createGain();
  source.buffer = buffer;
  source.loop = loop;
  source.playbackRate.value = rate;
  gain.gain.value = bed ? 0 : clips[name][1];
  if (bed) ramp(gain.gain, clips[name][1], 1, m.ctx.currentTime);
  source.connect(gain).connect(bed || name === "birds" ? m.background : m.effects);
  source.onended = () => {
    if (m.tracks.get(name)?.source === source) m.tracks.delete(name);
    source.disconnect();
    gain.disconnect();
    source.onended = null;
  };
  m.tracks.set(name, { source, gain });
  source.start();
  return true;
}

function scheduleBirds() {
  if (birdTimer !== undefined || !audible()) return;
  birdTimer = setTimeout(() => {
    birdTimer = undefined;
    if (!speaking) play("birds");
    scheduleBirds();
  }, 45000 + Math.random() * 45000);
}

function sync() {
  const m = mixer;
  if (!m) return;
  if (!audible()) {
    clearTimeout(birdTimer);
    birdTimer = undefined;
    stopEffects();
    stop("birds");
    stop("river");
    stop("music");
    return;
  }
  if (m.ctx.state !== "running") void m.ctx.resume().catch(() => {});
  for (const name of ["music","river"] as const) {
    void preload(m, name).then(() => {
      if (m === mixer && audible()) play(name);
    });
  }
  scheduleBirds();
}

// Call synchronously from the user's start/open-shop click.
export function startSound(mute: boolean) {
  running = true;
  muted = mute;
  if (!mixer && !muted && typeof window !== "undefined" && window.AudioContext) {
    try {
      const ctx = new window.AudioContext();
      const background = ctx.createGain();
      const effects = ctx.createGain();
      background.gain.value = speaking ? .3 : 1;
      background.connect(ctx.destination);
      effects.connect(ctx.destination);
      mixer = { ctx, background, effects, buffers: new Map(), requests: new Map(),
        tracks: new Map(), abort: new AbortController() };
      for (const name of Object.keys(clips) as Sound[]) void preload(mixer, name);
    } catch { return; }
  }
  sync();
}

export function muteSound(value: boolean) {
  muted = value;
  if (running && !value) startSound(false);
  else sync();
}

export function stopSound() {
  running = false;
  sync();
}

export function disposeSound() {
  stopSound();
  const m = mixer;
  mixer = undefined;
  speaking = false;
  if (!m) return;
  m.abort.abort();
  m.background.disconnect();
  m.effects.disconnect();
  void m.ctx.close().catch(() => {});
}

const timers = new Set<ReturnType<typeof setTimeout>>();
const tones = new Set<OscillatorNode>();

export function stopEffects() {
  for (const timer of timers) clearTimeout(timer);
  timers.clear();
  clearTimeout(stirTimer);
  stirTimer = undefined;
  for (const osc of tones) {
    osc.disconnect();
    osc.stop();
  }
  tones.clear();
  if (!mixer) return;
  for (const name of mixer.tracks.keys()) {
    if (name !== "music" && name !== "river" && name !== "birds") stop(name);
  }
}

export function voicePriority(active: boolean) {
  if (active === speaking) return;
  speaking = active;
  if (active) {
    stopEffects();
    stop("birds");
  }
  if (mixer) ramp(mixer.background.gain, active ? .3 : 1, active ? .06 : .45, mixer.ctx.currentTime);
}

export function syncVisibility() {
  if (document.hidden && mixer) {
    clearTimeout(birdTimer);
    birdTimer = undefined;
    stopEffects();
    stop("birds");
    void mixer.ctx.suspend().catch(() => {});
  } else sync();
}

function later(ms: number, fn: () => void) {
  const id = setTimeout(() => {
    timers.delete(id);
    if (audible() && !speaking) fn();
  }, ms);
  timers.add(id);
}

// Auto mode strikes are timed to the two original 225 ms strokes.
export function autoPound(fallback: () => void) {
  if (!audible() || speaking) return;
  for (const delay of [105, 330]) later(delay, () => {
    if (!playHit()) fallback();
  });
}

export function playHit() {
  if (speaking || !audible()) return false;
  const name = alternate ? "alt" : "hit";
  alternate = !alternate;
  stop("hit");
  stop("alt");
  return play(name, .96 + Math.random() * .08);
}

export function stopMixing() {
  clearTimeout(stirTimer);
  stirTimer = undefined;
  stop("mixing", .1);
}

export function mixingMotion() {
  if (!play("mixing")) return false;
  clearTimeout(stirTimer);
  stirTimer = setTimeout(stopMixing, 75);
  return true;
}

export function playKitchen(name: "plate" | "chili" | "peanut") {
  return play(name);
}

export function playNotebook() { play("notebook"); }
export function playWriting() { play("writing"); }
export function playMemoryUnlock() { play("memory"); }

// Existing synthesis uses the same context and cancellation boundary as samples.
export function tone(hz: number, volume: number, chime = false, delay = 0) {
  if (!mixer || !audible() || speaking) return;
  const { ctx, effects } = mixer;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const at = ctx.currentTime + delay;
  osc.frequency.setValueAtTime(hz, at);
  osc.frequency.exponentialRampToValueAtTime(chime ? hz : hz * .45, at + .064);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + .005);
  gain.gain.exponentialRampToValueAtTime(.0001, at + .08);
  osc.connect(gain).connect(effects);
  tones.add(osc);
  osc.onended = () => {
    tones.delete(osc);
    osc.disconnect();
    gain.disconnect();
  };
  osc.start(at);
  osc.stop(at + .085);
}
