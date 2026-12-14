// The ambience and object sounds start on an explicit gesture.
let context: AudioContext | undefined,
  master: GainNode,
  wind: BiquadFilterNode,
  rain: GainNode,
  noise: AudioBuffer;
let timers: number[] = [];
let enabled = false,
  speaking = false,
  dripTimer = 0;
function gain() {
  if (context)
    master.gain.setTargetAtTime(
      enabled ? (speaking ? 0.19 : 0.52) : 0,
      context.currentTime,
      0.16,
    );
}
export function duck(playing: boolean) {
  speaking = playing;
  gain();
}
function scheduleDrip() {
  clearTimeout(dripTimer);
  if (!enabled || document.hidden) return;
  dripTimer = window.setTimeout(
    () => {
      const ac = context;
      if (!ac || !enabled || document.hidden) return;
      const drop = ac.createOscillator(),
        env = ac.createGain(),
        pan = ac.createStereoPanner();
      pan.pan.value = Math.random() * 1.52 - 0.76;
      const t = ac.currentTime,
        f = 520 + Math.random() * 640;
      drop.frequency.setValueAtTime(f, t);
      drop.frequency.exponentialRampToValueAtTime(f * 1.45, t + 0.045);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(0.009 + Math.random() * 0.01, t + 0.003);
      env.gain.exponentialRampToValueAtTime(0.00001, t + 0.18);
      drop.connect(env).connect(pan).connect(master);
      drop.start(t);
      drop.stop(t + 0.19);
      scheduleDrip();
    },
    1350 + Math.random() * 4100,
  );
}
function create() {
  const ac = (context = new AudioContext());
  master = ac.createGain();
  master.gain.value = 0;
  master.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate * 5, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const air = ac.createBufferSource();
  air.buffer = noise;
  air.loop = true;
  wind = ac.createBiquadFilter();
  wind.type = "lowpass";
  wind.frequency.value = 350;
  wind.Q.value = 0.12;
  const lfo = ac.createOscillator(),
    strength = ac.createGain();
  lfo.frequency.value = 0.109;
  strength.gain.value = 97;
  lfo.connect(strength).connect(wind.frequency);
  lfo.start();
  const level = ac.createGain();
  level.gain.value = 0.24;
  air.connect(wind).connect(level).connect(master);
  const patter = ac.createBiquadFilter();
  patter.type = "bandpass";
  patter.frequency.value = 2260;
  patter.Q.value = 0.7;
  rain = ac.createGain();
  rain.gain.value = 0.042;
  air.connect(patter).connect(rain).connect(master);
  air.start();
}
export function toggle(on: boolean) {
  if (on && window.AudioContext) {
    if (!context) create();
    context?.resume().catch(() => {});
  }
  enabled = on && !!context;
  gain();
  scheduleDrip();
}
export function ring(letter = false, pitch = 1) {
  const ac = context;
  if (!enabled || !ac || ac.state !== "running") return;
  const t = ac.currentTime;
  if (letter) {
    const paper = ac.createBufferSource(),
      v = ac.createGain(),
      cut = ac.createBiquadFilter();
    cut.type = "bandpass";
    cut.frequency.value = 1740;
    paper.buffer = noise;
    paper.connect(cut).connect(v).connect(master);
    v.gain.setValueAtTime(0.001, t);
    v.gain.linearRampToValueAtTime(0.16, t + 0.18);
    v.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    paper.start(t);
    paper.stop(t + 0.72);
    return;
  }
  [592, 1179, 1610, 2510].forEach((freq, i) => {
    const tone = ac.createOscillator(),
      v = ac.createGain();
    tone.frequency.value = freq * pitch;
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(0.078 / (i + 1), t + 0.007);
    v.gain.exponentialRampToValueAtTime(0.00005, t + 1.72 - i * 0.38);
    tone.connect(v).connect(master);
    tone.start(t);
    tone.stop(t + 1.8);
  });
}
export function sceneSound(scene: number, on: boolean) {
  timers.forEach(clearTimeout);
  timers = [];
  if (!context || !on) return;
  rain.gain.setTargetAtTime(
    [0.044, 0.062, 0.018, 0.028, 0.033][scene],
    context.currentTime,
    0.75,
  );
  wind.frequency.setTargetAtTime(
    [420, 650, 235, 316, 385][scene],
    context.currentTime,
    0.7,
  );
  if (scene === 1)
    timers = [440, 1140, 1930].map((delay) =>
      window.setTimeout(() => {
        if (!document.hidden) ring();
      }, delay),
    );
}
export function hush(hidden: boolean) {
  if (hidden) clearTimeout(dripTimer);
  else scheduleDrip();
  if (hidden) context?.suspend();
  else context?.resume().catch(() => {});
}
