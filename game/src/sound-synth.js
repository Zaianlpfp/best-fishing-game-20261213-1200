// sound-synth.js — every sound made from oscillators, no audio files.
// Ice creaks, the jig plips through the hole, the reel clicks under load,
// and a landed fish gets a small bright arpeggio.

let ctx = null;
function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  plip()    { tone(720, 0.16, 'sine', 0.10, 240); },
  nibble()  { tone(980, 0.07, 'triangle', 0.06); },
  strike()  { tone(1320, 0.12, 'square', 0.07); tone(1760, 0.16, 'square', 0.06, null, 0.07); },
  hook()    { tone(520, 0.14, 'triangle', 0.14, 880); },
  reel()    { tone(1900, 0.03, 'square', 0.025); },
  surge()   { tone(180, 0.4, 'sawtooth', 0.05, 90); },
  snap()    { tone(2400, 0.2, 'square', 0.10, 300); },
  splash()  { tone(420, 0.3, 'sine', 0.12, 140); tone(640, 0.22, 'sine', 0.07, 200, 0.05); },
  coin()    { tone(1560, 0.1, 'triangle', 0.09); tone(2090, 0.16, 'triangle', 0.09, null, 0.08); },
  landed()  { [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.09)); },
  creak()   { tone(96, 0.5, 'sawtooth', 0.03, 64); },
};
