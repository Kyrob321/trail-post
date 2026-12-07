// The very first open: the app arrives as a piece of mail. Tap the envelope, it turns over, the flap lifts,
// and a postcard slides out, then the start screen. Shown once (store.unwrapped). Skipped with ?demo/?write.
(() => {
'use strict';
const $ = s => document.querySelector(s);
const { store } = TP;
const q = new URLSearchParams(location.search);
if (store.unwrapped || q.has('demo') || q.has('write') || q.has('nounwrap')) return;

const pick = id => TP.byId.get(id) || window.HIKES[0];
const stampArt = h => TP.trailArt(h, { plain: true });
const el = document.createElement('div'); el.id = 'unwrap';
el.innerHTML = `
  <div class="uw-stage">
    <div class="uw-env">
      <div class="uw-front">
        <div class="uw-air"></div>
        <div class="uw-stamps">
          <span class="uw-stamp" style="--r:3deg">${stampArt(pick('multnomah'))}</span>
          <span class="uw-stamp" style="--r:-4deg">${stampArt(pick('trillium'))}</span>
          <svg class="uw-pm" viewBox="0 0 120 70"><circle cx="34" cy="35" r="28" fill="none" stroke="#2a3a6a" stroke-width="2"/><circle cx="34" cy="35" r="21" fill="none" stroke="#2a3a6a" stroke-width="1"/>
            <text x="34" y="31" text-anchor="middle" font-size="7.5" fill="#2a3a6a" font-family="Rockwell,Georgia,serif" font-weight="700">PORTLAND</text><text x="34" y="41" text-anchor="middle" font-size="7" fill="#2a3a6a" font-family="Rockwell,Georgia,serif">DEC 25</text><text x="34" y="50" text-anchor="middle" font-size="6" fill="#2a3a6a" font-family="Rockwell,Georgia,serif">2026</text>
            <path d="M66 20 q9 -5 18 0 t18 0 t18 0 M66 30 q9 -5 18 0 t18 0 t18 0 M66 40 q9 -5 18 0 t18 0 t18 0 M66 50 q9 -5 18 0 t18 0 t18 0" fill="none" stroke="#2a3a6a" stroke-width="1.6"/></svg>
        </div>
        <div class="uw-to"><span class="uw-lbl">To</span><b>Anaya</b><span>wherever the trail goes</span><span>Portland, Oregon</span></div>
        <div class="uw-via">PAR AVION · BY TRAIL</div>
      </div>
      <div class="uw-back"><div class="uw-flap"><i class="uw-seal"></i></div><div class="uw-card"><span class="uw-pic">${TP.trailArt(pick('council'))}</span><span class="uw-gr">Greetings from your</span><span class="uw-big">Trail Post</span></div></div>
    </div>
    <p class="uw-hint">Something came in the mail. <b>Tap to open.</b></p>
  </div>`;
$('#app').appendChild(el);

let stage = 0;
el.addEventListener('click', () => {
  if (stage === 0) { stage = 1; TP.feel && TP.feel('rustle', 10); el.classList.add('turn'); setTimeout(() => { el.classList.add('open'); TP.sfx && TP.sfx('rustle'); }, 700); setTimeout(() => el.classList.add('out'), 1300); setTimeout(() => { el.querySelector('.uw-hint').innerHTML = '<b>Tap to begin</b>'; stage = 2; }, 2100); }
  else if (stage === 2) { stage = 3; TP.feel && TP.feel('stamp', 16); store.unwrapped = true; TP.save(); el.classList.add('done'); setTimeout(() => el.remove(), 650); }
});
})();
