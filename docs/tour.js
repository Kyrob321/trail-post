// A step-by-step walkthrough of the whole app. Runs once after the start screen,
// and any time from the "?" at the top of the camera or the Train tab's plan settings.
// Keep these steps current whenever a feature changes.
(() => {
'use strict';
const $ = s => document.querySelector(s);
const { store } = TP;
const drawerOpen = () => $('#drawer').classList.contains('open');
const closeDrawer = () => { if (drawerOpen()) $('#drawerX').click(); };
const firstVisible = sel => [...document.querySelectorAll(sel)].find(el => { const r = el.getBoundingClientRect(); return r.width && r.height && r.top > 60 && r.bottom < innerHeight - 90; });

const STEPS = [
  { view: 'camera', title: 'Welcome to your Trail Post',
    text: 'This is a trail finder you hold up to the world. Take a minute to see what everything does (the camera holds still until you\'re done). You can replay this tour any time from the <b>?</b> at the top.' },
  { view: 'camera', target: () => firstVisible('#signs .sign'), title: 'Every sign is a real trail',
    text: 'Hold your phone up like you\'re taking a photo of the hills. Each wooden sign is a trail, pinned where it really is. The number is how many miles away it is, and the post points down to the spot.' },
  { view: 'camera', target: () => firstVisible('#signs .sign'), title: 'Tap a sign for its postcard',
    text: 'The postcard shows the round trip, the climb and the distance, plus <b>Directions</b>, <b>Someday</b> (save it for later) and <b>Walked it</b> (stamp it as done).' },
  { view: 'camera', target: () => $('#edges'), pad: 2, title: 'Trails off to the side',
    text: 'Signs along the bottom are trails just out of view. The small number with the degree sign is how far to turn to face them.' },
  { view: 'camera', target: () => $('#compass'), title: 'Which way you\'re facing',
    text: 'This shows your direction. If the signs don\'t line up with the real hills, tap here and line up a mountain you can see, like Mt Hood, to fine-tune the compass.' },
  { view: 'filters', target: () => $('#drawer .preset'), title: 'Filters & Kyle\'s favorites',
    text: 'The <b>Filters</b> button opens this side menu: waterfalls, views, difficulty, distance, drive time and more. One tap on <b>Kyle\'s favorites</b> sets the filters to the kind of hike Kyle loves. At the very bottom, <b>Little touches</b> turns the sounds and buzzes on or off.' },
  { view: 'picks', target: () => $('#nav [data-v=picks]'), title: 'Kyle\'s Picks',
    text: 'Every trail that matches Kyle\'s recipe, as postcards. Tap <b>Use in the camera</b> to see only these when you look around.' },
  { view: 'trails', target: () => $('#v-trails .tools'), title: 'Every trail, with all the details',
    text: 'Search or sort the full list of trails around Portland. Tap any trail for its own drawn postcard, the shape of the climb, how long it takes, the season and parking, plus the button that points the camera right at it.' },
  { view: 'train', target: () => $('#nav [data-v=train]'), title: 'Train for your HYROX race',
    text: 'Your race training lives here. The plan climbs a mountain week by week, and race day is the summit.' },
  { view: 'train', target: () => $('#trainBody .tsetup #tDate') || $('#trainBody .sessions'), title: 'Your plan',
    text: () => store.train.raceDate
      ? 'Each sign is one of this week\'s sessions, to do in any order. Tap one for the steps and the timer, then rate how it felt. <b>Easy</b> means next week steps up; <b>Hard</b> means it holds steady.'
      : 'First, pick your race date and division and tap <b>Build my plan</b>. Then each week shows four sessions to do in any order. Rate each one when you finish, and the plan adjusts to you.' },
  { view: 'train', target: () => $('#trainBody .ssign.kyle') || $('#trainBody #tPartner'), skipIfMissing: true, title: TP.PERSONAL ? 'Kyle days' : 'Partner days',
    text: () => `${TP.PERSONAL ? 'Signs with Kyle\'s name' : 'The red signs'} are the sessions you do with your partner, race style: run side by side, then share each station. They're on ${['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'][store.train.kyleDay]}. Change the day in <b>plan settings</b>.` },
  { view: 'train', target: () => $('#trainTabs'), title: 'Timer, race sims & stamps',
    text: '<b>Timer</b>: tap the big button after each run or station to record your split. Rests beep 3-2-1. <b>Race sims</b>: your saved practice races, so you can watch your times drop. <b>Stamps</b>: your trail passport. Every trail you walk gets its own postmark, and saved “someday” trails get pinned up as postcards. A walked trail with a real climb also counts as that week\'s hill hike.' },
  { view: 'camera', title: 'You\'re all set ♥',
    text: 'Go find a trail. Merry Christmas!' },
];

let i = 0, el = null;
function start() {
  i = 0; TP.touring = true;
  TP.setCameraActive(false);   // freeze the camera so taps stay quick
  if (!el) {
    el = document.createElement('div'); el.id = 'tour';
    el.innerHTML = '<i class="tdim"></i><i class="tdim"></i><i class="tdim"></i><i class="tdim"></i><div class="tspot"></div><div class="tcard"><div class="tstep"></div><h3></h3><p></p><div class="tbtns"><button class="tskip">Skip tour</button><button class="tback">Back</button><button class="tnext plank right">Next</button></div></div>';
    $('#app').appendChild(el);
    el.addEventListener('click', e => {
      if (e.target.closest('.tnext')) go(i + 1);
      else if (e.target.closest('.tback')) go(i - 1);
      else if (e.target.closest('.tskip')) end();
    });
  }
  el.classList.remove('hidden');
  TP.closeCard && TP.closeCard();
  go(0);
}
function end() {
  el.classList.add('hidden'); closeDrawer();
  store.toured = true; TP.touring = false; TP.save();
  TP.show('camera');
  TP.surprise && setTimeout(TP.surprise, 400);
}
function go(n) {
  if (n >= STEPS.length) return end();
  if (n < 0) return;
  const dir = n >= i ? 1 : -1;
  i = n;
  const s = STEPS[i];
  // open/close the drawer without its slide, so the spotlight measures it in place
  const dr = $('#drawer'); dr.style.transition = 'none';
  if (s.view === 'filters') TP.show('filters');
  else { closeDrawer(); if (TP.view !== s.view) TP.show(s.view); }
  dr.getBoundingClientRect(); dr.style.transition = '';
  if (s.view === 'train' || s.view === 'trails' || s.view === 'picks') { const v = $('#v-' + s.view); if (v) v.scrollTop = 0; }
  const tgt = s.target && s.target();
  if (s.skipIfMissing && !tgt) return go(i + dir);
  el.querySelector('.tstep').innerHTML = STEPS.map((_, k) => `<i class="${k === i ? 'on' : k < i ? 'd' : ''}"></i>`).join('');
  el.querySelector('h3').textContent = s.title;
  el.querySelector('p').innerHTML = typeof s.text === 'function' ? s.text() : s.text;
  el.querySelector('.tback').style.visibility = i ? 'visible' : 'hidden';
  el.querySelector('.tnext').textContent = i === STEPS.length - 1 ? 'Let\'s go' : 'Next';
  // wait a frame so the view (or drawer) has laid out before measuring the target
  const at = i;
  // place now, then again once any slide-in (the filter drawer) has settled
  [40, 450, 900].forEach(ms => setTimeout(() => at === i && place(s.target && s.target(), s.pad ?? 6), ms));
}
function place(tgt, pad) {
  const spot = el.querySelector('.tspot'), card = el.querySelector('.tcard');
  const dims = el.querySelectorAll('.tdim'), a0 = $('#app').getBoundingClientRect();
  const dim = (k, l, t, w, h) => Object.assign(dims[k].style, { left: l + 'px', top: t + 'px', width: Math.max(0, w) + 'px', height: Math.max(0, h) + 'px' });
  if (!tgt) { spot.className = 'tspot none'; dim(0, 0, 0, a0.width, a0.height); [1, 2, 3].forEach(k => dim(k, 0, 0, 0, 0)); card.className = 'tcard mid'; card.style.top = card.style.bottom = ''; return; }
  tgt.scrollIntoView && tgt.closest('.view, #drawerBody') && tgt.scrollIntoView({ block: 'center' });
  const r = tgt.getBoundingClientRect(), a = $('#app').getBoundingClientRect();
  spot.className = 'tspot';
  const L = Math.max(0, r.left - a.left - pad), T0 = Math.max(0, r.top - a.top - pad), R = Math.min(a.width, r.right - a.left + pad), B = Math.min(a.height, r.bottom - a.top + pad);
  Object.assign(spot.style, { left: L + 'px', top: T0 + 'px', width: R - L + 'px', height: B - T0 + 'px' });
  dim(0, 0, 0, a.width, T0); dim(1, 0, B, a.width, a.height - B); dim(2, 0, T0, L, B - T0); dim(3, R, T0, a.width - R, B - T0);
  const below = r.top + r.height / 2 < a.top + a.height / 2;
  card.className = 'tcard';
  card.style.top = below ? (r.bottom - a.top + pad + 14) + 'px' : 'auto';
  card.style.bottom = below ? 'auto' : (a.bottom - r.top + pad + 14) + 'px';
}
addEventListener('resize', () => el && !el.classList.contains('hidden') && go(i));

TP.startTour = start;
// first time through the start screen: run the tour once
const auto = () => { if (!store.toured && !new URLSearchParams(location.search).has('notour')) setTimeout(start, 700); };
TP.onBegin = auto;
if ($('#start').classList.contains('gone')) auto();
})();
