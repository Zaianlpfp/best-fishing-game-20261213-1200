// audio.js — every sound is synthesised with WebAudio: waves, splashes,
// the bite bell, reel clicks, the catch jingle. No files, no network.

let ctx = null;
let master = null;

export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startWaves();
  } catch { ctx = null; }
}

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function startWaves() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function splashNoise(dur, vol, freq) {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start();
}

export const sfx = {
  cast() { tone(320, 0.35, 'sine', 0.08, 900); },
  splash(big = false) { splashNoise(big ? 0.5 : 0.28, big ? 0.35 : 0.18, big ? 700 : 1100); },
  nibble() { tone(660, 0.09, 'triangle', 0.1); },
  bite() { tone(1175, 0.16, 'triangle', 0.28); tone(1568, 0.22, 'triangle', 0.24, null, 0.09); },
  hook() { tone(520, 0.14, 'square', 0.1, 880); splashNoise(0.3, 0.22, 900); },
  reelClick() { tone(1900, 0.03, 'square', 0.045); },
  surge() { tone(196, 0.4, 'sawtooth', 0.1, 147); },
  snap() { tone(1400, 0.12, 'square', 0.16, 300); },
  escape() { tone(440, 0.5, 'sine', 0.14, 220); },
  coin() { tone(1319, 0.12, 'triangle', 0.18); tone(1760, 0.2, 'triangle', 0.18, null, 0.08); },
  catchJingle(rarity) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f, 0.34, 'triangle', 0.2, null, i * 0.11));
    if (rarity >= 4) [1319, 1568].forEach((f, i) => tone(f, 0.5, 'triangle', 0.2, null, 0.46 + i * 0.13));
  },
};
