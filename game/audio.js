// audio.js — tiny synthesized table sounds. No audio files: every
// blip is an oscillator, so the game ships silent-weight and offline.

let ctx = null;

function ensureCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  draw()    { tone(620, 0.09, 'triangle', 0.05, 880); },
  play()    { tone(330, 0.14, 'triangle', 0.1, 520); tone(660, 0.1, 'sine', 0.06, null, 0.05); },
  summon()  { tone(196, 0.22, 'sawtooth', 0.05, 392); tone(523, 0.16, 'triangle', 0.08, null, 0.07); },
  attack()  { tone(880, 0.12, 'square', 0.045, 220); },
  hit()     { tone(140, 0.16, 'sawtooth', 0.1, 70); },
  death()   { tone(392, 0.3, 'triangle', 0.09, 98); },
  heal()    { tone(523, 0.18, 'sine', 0.08); tone(784, 0.22, 'sine', 0.08, null, 0.1); },
  error()   { tone(160, 0.14, 'square', 0.05, 120); },
  turn()    { tone(440, 0.12, 'triangle', 0.07, 587); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, null, i * 0.13)); },
  defeat()  { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.16)); },
};
