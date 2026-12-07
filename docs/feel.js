// Little touches: sounds made in code (no audio files) and a tap of haptic feedback.
// Sounds follow the phone's silent switch. Both can be turned off in Filters → Little touches.
(() => {
'use strict';
const { store } = TP;
if (store.sfx == null) store.sfx = true;
if (store.buzz == null) store.buzz = true;

let ctx = null;
function ac() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
// a short burst of filtered noise: paper, ink, wood grain
function noise(c, dur, type, freq, q, gain, at = 0) {
  const n = Math.ceil(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(), t = c.currentTime + at;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(.02, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(c.destination); src.start(t); src.stop(t + dur + .02);
  return f;
}
function tone(c, f0, f1, dur, gain, type = 'sine', at = 0) {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02);
}
const SOUNDS = {
  // rubber stamp hitting paper: a soft low thud and a little ink slap
  stamp(c) { tone(c, 140, 48, .16, .55); noise(c, .09, 'lowpass', 900, .7, .35); noise(c, .05, 'bandpass', 2600, 1.2, .08, .015); },
  // a postcard sliding out: a quick paper swish
  rustle(c) { const f = noise(c, .26, 'bandpass', 2400, .9, .09); f.frequency.exponentialRampToValueAtTime(5200, c.currentTime + .24); },
  // tapping a wooden sign
  knock(c) { tone(c, 520, 470, .07, .22, 'triangle'); tone(c, 1180, 1100, .04, .06, 'sine'); noise(c, .03, 'bandpass', 1800, 2, .05); },
  // a push pin going into cork
  pin(c) { tone(c, 1900, 1500, .03, .1, 'square'); noise(c, .04, 'highpass', 3000, .7, .05, .01); },
  // finishing something big: two soft bells
  chime(c) { tone(c, 784, 780, .5, .14, 'triangle'); tone(c, 1175, 1170, .7, .1, 'triangle', .12); },
};
function play(name) { if (!store.sfx) return; const c = ac(); if (c && SOUNDS[name]) try { SOUNDS[name](c); } catch (e) {} }

// haptics: Android vibrates; iPhone Safari (iOS 18+) gives a tap when a switch control toggles
let sw = null;
function haptic(ms = 12) {
  if (!store.buzz || (navigator.userActivation && !navigator.userActivation.isActive)) return;   // only straight from a real tap
  if (navigator.vibrate) { navigator.vibrate(ms); return; }
  if (!sw) {
    sw = document.createElement('label'); sw.setAttribute('aria-hidden', 'true');
    sw.style.cssText = 'position:fixed;left:-99px;top:-99px;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    sw.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(sw);
  }
  sw.click();
}
TP.feel = (sound, ms) => { if (sound) play(sound); if (ms !== 0) haptic(ms); };
TP.sfx = play; TP.haptic = haptic;
})();
