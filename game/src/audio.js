// audio.js — every sound is a few Web Audio oscillators. No files,
// no network; the vale hums on its own. N mutes everything.

let ctx = null;
let master = null;
let muted = false;
let engine = null;
let engineGain = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol || 0.16, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function sfxStep(run) {
  tone(run ? 150 : 120, 0.07, "triangle", 0.045, 80);
}

export function sfxCoin() {
  tone(1180, 0.09, "square", 0.05);
  tone(1560, 0.14, "square", 0.05, null, 0.06);
}

export function sfxShell() {
  tone(880, 0.12, "sine", 0.12, 1320);
  tone(1760, 0.16, "sine", 0.06, null, 0.05);
}

export function sfxTalk() {
  tone(520, 0.08, "triangle", 0.1, 640);
}

export function sfxQuest() {
  [523, 659, 784].forEach((f, i) => tone(f, 0.22, "triangle", 0.13, null, i * 0.11));
}

export function sfxFanfare() {
  [523, 659, 784, 1046, 784, 1046].forEach((f, i) =>
    tone(f, 0.34, "triangle", 0.14, null, i * 0.16));
}

export function sfxMount() {
  tone(90, 0.3, "sawtooth", 0.1, 190);
  tone(180, 0.24, "square", 0.04, 320, 0.05);
}

export function sfxBump() {
  tone(90, 0.1, "triangle", 0.1, 55);
}

export function sfxBell() {
  tone(1318, 0.5, "sine", 0.09);
  tone(1975, 0.4, "sine", 0.04, null, 0.02);
}

// A soft two-note gull cry now and then near the sea.
export function sfxGull() {
  tone(1400, 0.16, "sine", 0.035, 980);
  tone(1320, 0.2, "sine", 0.03, 900, 0.2);
}

export function engineStart() {
  if (!ctx || engine) return;
  engine = ctx.createOscillator();
  engineGain = ctx.createGain();
  engine.type = "sawtooth";
  engine.frequency.value = 62;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  engineGain.gain.value = 0.0;
  engine.connect(filter);
  filter.connect(engineGain);
  engineGain.connect(master);
  engine.start();
}

export function engineUpdate(speedRatio) {
  if (!ctx || !engine) return;
  const target = muted ? 0 : 0.028 + Math.abs(speedRatio) * 0.05;
  engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  engine.frequency.setTargetAtTime(58 + Math.abs(speedRatio) * 130, ctx.currentTime, 0.08);
}

export function engineStop() {
  if (!engine) return;
  try {
    engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    const osc = engine;
    setTimeout(() => { try { osc.stop(); } catch (e) { /* already stopped */ } }, 220);
  } catch (e) { /* audio already gone */ }
  engine = null;
  engineGain = null;
}
