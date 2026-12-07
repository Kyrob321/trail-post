// Bottom nav, filter drawer, and the Trails / Kyle's Picks / detail pages. The Train tab lives in train.js.
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const { store } = TP;
const HIKES = window.HIKES, AREAS = window.AREAS;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const AREA_SHORT = ['CLOSE TO HOME', 'COLUMBIA GORGE', 'MT HOOD', 'COAST RANGE', 'SOUTH & VALLEY', 'WASHINGTON'];
const TAGS = { view: 'Views', water: 'Falls & rivers', lake: 'Lakes', summit: 'Summits', forest: 'Forest', coast: 'Coast', flowers: 'Wildflowers' };
const rotFor = id => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0; return ((h % 9) - 4) * 0.9; };
const mi = n => (n % 1 ? n.toFixed(1) : String(n));

// ---------- navigation ----------
function show(v) {
  if (v === 'filters') return openDrawer();
  if (v === 'log') v = 'train';
  TP.view = v;
  TP.setCameraActive(v === 'camera');
  $$('#nav .nb').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  for (const id of ['trails', 'picks', 'train']) $('#v-' + id).classList.toggle('hidden', v !== id);
  $('#detail').classList.add('hidden');
  $('#app').dataset.view = v;
  if (v === 'trails') renderTrails();
  if (v === 'picks') renderPicks();
  if (v === 'train' && TP.renderTrain) TP.renderTrain();
}
$$('#nav .nb').forEach(b => b.onclick = () => { if (TP.view !== b.dataset.v) TP.haptic(6); show(b.dataset.v); });
$('#tourBtn').onclick = () => TP.startTour && TP.startTour();
TP.show = show;

function badge() { const n = TP.activeCount(); $('#fBadge').textContent = n || ''; }

// ---------- filter drawer ----------
function openDrawer() { TP.setCameraActive(false); renderDrawer(); $('#drawer').classList.add('open'); $('#scrim').classList.remove('hidden'); }
function closeDrawer() { TP.setCameraActive(TP.view === 'camera' && $('#detail').classList.contains('hidden')); $('#drawer').classList.remove('open'); $('#scrim').classList.add('hidden'); }
$('#scrim').onclick = closeDrawer; $('#drawerX').onclick = closeDrawer; $('#fShow').onclick = closeDrawer;
$('#fReset').onclick = () => { store.filters = Object.assign({}, TP.DEF, { cats: [], diffs: [], steeps: [], areas: [] }); TP.changed(); };

function renderDrawer() {
  const f = store.filters;
  const multi = (g, val, label) => `<button class="tagc${f[g].includes(val) ? ' on' : ''}" data-g="${g}" data-val="${val}">${label}</button>`;
  const one = (k, val, label) => `<button class="tagc${f[k] === val ? ' on' : ''}" data-k="${k}" data-val="${val}">${label}</button>`;
  const tog = (k, label, sub) => `<button class="tog${f[k] ? ' on' : ''}" data-t="${k}"><span class="box"></span><span>${label}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
  $('#drawerBody').innerHTML = `
    <section class="kyle"><h4>Built-in filters</h4>
      <button class="preset${TP.kyleOn() ? ' on' : ''}" data-preset="kyle"><span class="box"></span><span><b>♥ Kyle's favorites</b><small>${TP.recipe(TP.KYLE).join(' · ')}</small></span></button></section>
    <section><h4>What's out there</h4><div class="chips">${Object.entries(TAGS).map(([k, l]) => multi('cats', k, l)).join('')}</div>
      <p class="sub">Pick any. Nothing picked means everything.</p></section>
    <section><h4>How hard</h4><div class="chips">${['Easy', 'Moderate', 'Hard'].map(d => multi('diffs', d, d)).join('')}</div></section>
    <section><h4>How steep</h4><div class="chips">${[['Gentle', 'Gentle'], ['Rolling', 'Rolling'], ['Steep', 'Steep']].map(([v, l]) => multi('steeps', v, l)).join('')}</div>
      <p class="sub">Climb per mile: gentle under 120 ft, rolling 120–250, steep 250+.</p></section>
    <section><h4>Round trip</h4><div class="chips">${[[3, 'Under 3 mi'], [6, 'Under 6'], [10, 'Under 10'], [16, 'Any length']].map(([v, l]) => one('maxRt', v, l)).join('')}</div></section>
    <section><h4>Climbing</h4><div class="chips">${[[500, 'Under 500 ft'], [1500, 'Under 1,500'], [3000, 'Under 3,000'], [5000, 'Any']].map(([v, l]) => one('maxGain', v, l)).join('')}</div></section>
    <section><h4>How far away</h4><div class="chips">${[[10, '10 mi'], [25, '25 mi'], [40, '40 mi'], [60, '60 mi'], [100, '100 mi'], [9999, 'Anywhere']].map(([v, l]) => one('maxDist', v, l)).join('')}</div></section>
    <section><h4>Where</h4><div class="chips">${AREAS.map((a, i) => multi('areas', i, a)).join('')}</div></section>
    <section><h4>Extras</h4>
      ${tog('inSeason', 'Good this time of year', 'skips trails that are usually snowed in')}
      ${tog('noPass', 'No parking pass needed')}
      ${tog('hideWalked', "Hide ones we've walked")}
    </section>
    <section><h4>Little touches</h4>
      <button class="tog${store.sfx ? ' on' : ''}" data-app="sfx"><span class="box"></span><span>Sounds<small>stamps, postcards, signs (they follow your silent switch)</small></span></button>
      <button class="tog${store.buzz ? ' on' : ''}" data-app="buzz"><span class="box"></span><span>Little buzzes<small>a tap you can feel when you stamp or save a trail</small></span></button>
    </section>`;
  const n = HIKES.filter(h => TP.passes(h)).length;
  $('#fShow').textContent = `Show ${n} trail${n === 1 ? '' : 's'}`;
}
$('#drawerBody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const f = store.filters;
  if (b.dataset.preset) { if (TP.kyleOn()) store.filters = Object.assign({}, TP.DEF, { cats: [], diffs: [], steeps: [], areas: [] }); else TP.applyKyle(); }
  else if (b.dataset.g) {
    const g = b.dataset.g, v = g === 'areas' ? +b.dataset.val : b.dataset.val;
    f[g] = f[g].includes(v) ? f[g].filter(x => x !== v) : [...f[g], v];
  } else if (b.dataset.k) f[b.dataset.k] = +b.dataset.val;
  else if (b.dataset.t) f[b.dataset.t] = !f[b.dataset.t];
  else if (b.dataset.app) { store[b.dataset.app] = !store[b.dataset.app]; if (store[b.dataset.app]) TP.feel(b.dataset.app === 'sfx' ? 'knock' : null, 12); }
  TP.changed();
});

// ---------- Trails ----------
let sort = 'near', query = '';
const SORTS = [['near', 'Nearest'], ['short', 'Shortest'], ['easy', 'Easiest'], ['az', 'A–Z']];
const score = h => h.rt + h.gain / 600;
const SORTFN = { near: (a, b) => a.mi - b.mi, short: (a, b) => a.rt - b.rt, easy: (a, b) => score(a) - score(b), az: (a, b) => a.name.localeCompare(b.name) };
function renderSorts() {
  $('#sorts').innerHTML = SORTS.map(([k, l]) => `<button class="sortc${k === sort ? ' on' : ''}" data-s="${k}">${l}</button>`).join('');
}
$('#sorts').onclick = e => { const b = e.target.closest('button'); if (b) { sort = b.dataset.s; renderTrails(); } };
$('#search').oninput = e => { query = e.target.value.trim().toLowerCase(); renderTrails(); };

function row(h) {
  const w = store.walked[h.id], s = store.someday[h.id];
  return `<button class="trow" data-id="${h.id}">
    <span class="tth" data-art="${h.id}">${w ? '<b class="tw">✓</b>' : s ? '<b class="ts">★</b>' : ''}</span>
    <span class="tn">${esc(h.name)}${TP.isPick(h) ? '<b class="kp">♥</b>' : ''}</span>
    <span class="tm">${mi(h.rt)} mi · ${h.gain.toLocaleString()} ft · ${TP.diff(h)}${h.pass ? ' · pass' : ''}</span>
    <span class="ta">${TP.away(h)}<small>mi ${TP.dirName(h.brg)}</small></span>
  </button>`;
}
function renderTrails() {
  renderSorts();
  const list = HIKES.filter(h => TP.passes(h))
    .filter(h => !query || `${h.name} ${h.blurb} ${AREAS[h.area]} ${h.tags.join(' ')}`.toLowerCase().includes(query))
    .sort(SORTFN[sort]);
  const n = TP.activeCount();
  $('#trailsSub').innerHTML = `${list.length} of ${HIKES.length} trails` + (n ? ` · <button class="lnk" id="tf">${n} filter${n > 1 ? 's' : ''} on</button>` : '');
  if ($('#tf')) $('#tf').onclick = openDrawer;
  let html = '';
  if (!list.length) html = `<p class="empty">No trails match. Try loosening the filters.</p>`;
  else if (sort === 'az') html = list.map(row).join('');
  else {
    // group by area, areas ordered by their first (best) trail
    const groups = new Map();
    for (const h of list) { if (!groups.has(h.area)) groups.set(h.area, []); groups.get(h.area).push(h); }
    for (const [a, hs] of groups) html += `<h3 class="area"><span>${AREAS[a]}</span><em>${hs.length}</em></h3>` + hs.map(row).join('');
  }
  $('#trailList').innerHTML = html;
  lazyArt($('#trailList'));
}
// draw list thumbnails only as they scroll into view
const artIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const t = e.target; t.insertAdjacentHTML('afterbegin', TP.trailArt(TP.byId.get(t.dataset.art), { plain: true })); delete t.dataset.art; artIO.unobserve(t); } }), { rootMargin: '300px' }) : null;
function lazyArt(root) { root.querySelectorAll('[data-art]').forEach(t => artIO ? artIO.observe(t) : (t.insertAdjacentHTML('afterbegin', TP.trailArt(TP.byId.get(t.dataset.art), { plain: true })), delete t.dataset.art)); }
$('#trailList').onclick = e => { const r = e.target.closest('.trow'); if (r) openDetail(TP.byId.get(r.dataset.id)); };

// ---------- Kyle's Picks ----------
function renderPicks() {
  const list = HIKES.filter(TP.isPick).sort((a, b) => a.mi - b.mi);
  const on = TP.kyleOn();
  $('#pickSub').textContent = `${list.length} trail${list.length === 1 ? '' : 's'} match Kyle's taste`;
  $('#pickList').innerHTML = `
    <div class="recipe">
      <span class="rl">Kyle likes hikes that are</span>
      <div class="chips">${TP.recipe(TP.KYLE).map(t => `<span class="tagc on">${esc(t)}</span>`).join('')}</div>
      <button id="useKyle" class="plank right${on ? ' isOn' : ''}">${on ? 'On in the camera ✓' : 'Use in the camera'}</button>
    </div>` + (list.length ? list.map((h, i) => `
    <button class="pcard" data-id="${h.id}" style="--r:${i % 2 ? 1.2 : -1.1}deg">
      <span class="pg">Greetings from</span>
      <span class="pn">${esc(h.name)}</span>
      <span class="pfit">${TP.diff(h).toLowerCase()} · ${TP.ftPerMi(h)} ft of climb per mile · ${h.tags.map(t => TP.TAGS[t].toLowerCase()).join(', ')}</span>
      <span class="pm">${mi(h.rt)} mi round trip · ${h.gain.toLocaleString()} ft · ${TP.away(h)} mi ${TP.dirName(h.brg)}${store.walked[h.id] ? ' · <b>walked ✓</b>' : ''}</span>
    </button>`).join('') : `<p class="empty">No trails match Kyle's favorites yet.</p>`);
  $('#useKyle').onclick = e => { e.stopPropagation(); TP.applyKyle(); TP.changed(); show('camera'); };
}
$('#pickList').onclick = e => { const c = e.target.closest('.pcard'); if (c) openDetail(TP.byId.get(c.dataset.id)); };


// ---------- trail detail ----------
let detailH = null;
function openDetail(h) {
  detailH = h;
  const p = TP.isPick(h), w = store.walked[h.id], s = store.someday[h.id];
  const stat = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  $('#detail').innerHTML = `
    <button class="back" id="dBack">‹ back</button>
    <div class="dcard" style="--r:${rotFor(h.id) / 3}deg">
      <div class="dpic">${TP.trailArt(h)}</div>
      <div class="gr">Greetings from</div>
      <div class="big dbig">${esc(h.name)}</div>
      <div class="pmark${w ? ' walked' : ''}"><span>${w ? 'WALKED<br>' + esc(w) : s ? 'SAVED FOR<br>SOMEDAY' : esc(AREA_SHORT[h.area] || '')}</span></div>
    </div>
    <div class="dbody">
      <p class="blurb">${esc(h.blurb)}</p>
      ${TP.noteFor && TP.noteFor(h.id) ? `<div class="kcard"><span class="kh">A note from Kyle</span><p>${esc(TP.noteFor(h.id)).replace(/\n/g, '<br>')}</p><i>— Kyle</i></div>` : ''}
      ${p ? `<div class="knote"><span>♥ One of Kyle's favorites</span>${TP.recipe(TP.KYLE).join(', ').toLowerCase()}: just how he likes them</div>` : ''}
      <div class="head3">
        <div><b>${mi(h.rt)}</b><span>miles round trip</span></div>
        <div><b>${h.gain.toLocaleString()}</b><span>feet of climb</span></div>
        <div><b>${TP.trailTime(h)}</b><span>on the trail</span></div>
      </div>
      <figure class="profile">${TP.trailProfile(h)}<figcaption>Rough shape of the climb · ${TP.diff(h).toLowerCase()}, ${TP.steep(h).toLowerCase()} (${TP.ftPerMi(h)} ft per mile)</figcaption></figure>
      <h4 class="gk">Good to know</h4>
      <dl class="know">
        ${stat('Getting there', `${TP.drive(h)} drive · ${TP.away(h)} mi ${TP.dirName(h.brg)}`)}
        ${stat('Best season', TP.season(h))}
        ${stat('Parking', h.pass ? esc(h.pass) : 'No pass needed that we know of')}
        ${stat('Highest point', h.elev.toLocaleString() + ' ft')}
      </dl>
      <div class="chips">${h.tags.map(t => `<span class="tagc on static">${TAGS[t]}</span>`).join('')}</div>
      <button id="dLook" class="plank right look">Point me there</button>
      <div class="acts">
        <a href="https://maps.apple.com/?q=${encodeURIComponent(h.name)}&ll=${h.lat},${h.lon}" target="_blank" rel="noopener">Directions</a>
        <button id="dSome" class="${s ? 'on' : ''}">${s ? '★' : '☆'} Someday</button>
        <button id="dWalk" class="${w ? 'on' : ''}">✓ Walked it</button>
      </div>
      <p class="fine2">Distances and climbs are typical for the usual route. Check trail conditions and closures before you go.</p>
    </div>`;
  TP.setCameraActive(false);
  if ($('#detail').classList.contains('hidden')) TP.sfx('rustle');
  $('#detail').classList.remove('hidden'); $('#detail').scrollTop = 0;
  // shrink the name until every word fits (measured once it's on screen)
  const big = $('#detail .dbig'); let fs = 40; big.style.fontSize = fs + 'px';
  const tooWide = () => [...big.textContent.split(/\s+/)].some(w => { const m = document.createElement('span'); m.textContent = w; m.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:inherit;letter-spacing:inherit'; big.appendChild(m); const o = m.offsetWidth > big.clientWidth; m.remove(); return o; });
  while (fs > 22 && (tooWide() || big.offsetHeight > fs * 3.1)) { fs -= 2; big.style.fontSize = fs + 'px'; }
  $('#dBack').onclick = () => { $('#detail').classList.add('hidden'); TP.setCameraActive(TP.view === 'camera'); };
  $('#dLook').onclick = () => { show('camera'); TP.lock(h); };
  $('#dSome').onclick = () => { if (store.someday[h.id]) { delete store.someday[h.id]; TP.haptic(8); } else { store.someday[h.id] = Date.now(); TP.feel('pin', 10); } TP.changed(); };
  $('#dWalk').onclick = () => {
    if (store.walked[h.id]) delete store.walked[h.id];
    else { store.walked[h.id] = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase(); TP.onHikeWalked && TP.onHikeWalked(h); TP.justStamped = h.id; }
    if (!store.walked[h.id]) TP.haptic(8);
    TP.changed();
  };
  // the postmark lands on the postcard right after "Walked it"
  if (TP.justStamped === h.id) { TP.justStamped = null; TP.slam($('#detail .pmark')); }
}
TP.openDetail = openDetail;

// re-render whatever is open when anything changes
TP.onChange(() => {
  badge();
  if ($('#drawer').classList.contains('open')) renderDrawer();
  if (TP.view === 'trails') renderTrails();
  if (TP.view === 'picks') renderPicks();
  if (TP.view === 'train' && TP.renderTrain) TP.renderTrain();
  if (detailH && !$('#detail').classList.contains('hidden')) { const y = $('#detail').scrollTop; openDetail(detailH); $('#detail').scrollTop = y; }
});
badge();
const q = new URLSearchParams(location.search);
if (q.has('tab')) show(q.get('tab'));
})();
