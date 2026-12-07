(() => {
'use strict';
const $ = s => document.querySelector(s);
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const wrap = d => ((d % 360) + 540) % 360 - 180;          // -> [-180,180)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const HOME = { lat: 45.4462, lon: -122.6393, elev: 100, name: 'Milwaukie' };
const COMPASS = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
const dirName = b => COMPASS[Math.round(((b % 360) + 360) % 360 / 22.5) % 16];

// ---------- saved state ----------
const store = TP.store, save = TP.save;
const navH = () => ($('#nav') ? $('#nav').offsetHeight : 0);

// ---------- view state ----------
const st = {
  mode: null,                 // 'live' | 'demo'
  heading: 78, pitch: 0,      // smoothed, degrees (heading = true bearing of camera)
  tH: 78, tP: 0,              // targets from sensors / drag
  lat: HOME.lat, lon: HOME.lon, elev: HOME.elev, gps: false,
  fovLong: 67,                // camera field of view across the long side of the sensor
  decl: 15,                   // magnetic declination, Portland ≈ 15° E
  W: 0, H: 0, f: 600, dpr: 1,
  locked: null, lanes: new Map(), gotSensor: false,
};

const hikes = window.HIKES, peaks = window.PEAKS;

// ---------- geometry ----------
function geo(p) {
  const φ1 = st.lat * D2R, φ2 = p.lat * D2R, dλ = (p.lon - st.lon) * D2R;
  const y = Math.sin(dλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(dλ);
  p.brg = (Math.atan2(y, x) * R2D + 360) % 360;
  const a = Math.sin((φ2 - φ1) / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) ** 2;
  p.dm = 2 * 6371000 * Math.asin(Math.sqrt(a));
  p.mi = p.dm / 1609.34;
  // angle above the flat horizon: height difference minus earth curvature (with normal refraction)
  p.alt = (Math.atan2((p.elev - st.elev) * 0.3048, Math.max(p.dm, 1)) - p.dm / (2 * 6371000) * 0.87) * R2D;
}
function geoAll() { hikes.forEach(geo); peaks.forEach(geo); measureSigns(); }

// screen position for a direction; null if behind the camera
function proj(brg, alt) {
  const d = wrap(brg - st.heading);
  if (Math.abs(d) > 75) return null;
  return { x: st.W / 2 + st.f * Math.tan(d * D2R), y: st.H / 2 - st.f * Math.tan((alt - st.pitch) * D2R), d };
}

// ---------- canvas sizing & camera focal length ----------
const cam = $('#cam'), scene = $('#scene'), ov = $('#ov');
const sctx = scene.getContext('2d'), octx = ov.getContext('2d');
function resize() {
  st.W = innerWidth; st.H = innerHeight; st.dpr = Math.min(devicePixelRatio || 1, 2.5);
  for (const c of [scene, ov]) { c.width = st.W * st.dpr; c.height = st.H * st.dpr; }
  let longPx = st.H;
  if (st.mode === 'live' && cam.videoWidth) {
    const sc = Math.max(st.W / cam.videoWidth, st.H / cam.videoHeight);
    longPx = Math.max(cam.videoWidth, cam.videoHeight) * sc;
  }
  st.f = (longPx / 2) / Math.tan(st.fovLong / 2 * D2R);
  st.halfFov = Math.atan(st.W / 2 / st.f) * R2D;
  st.sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0;
  st.dirty = true;   // redraw once even if paused
}
addEventListener('resize', resize);
cam.addEventListener('loadedmetadata', resize);

// ---------- sensors ----------
// Direction the back camera points, from W3C device orientation angles (Z-X'-Y'')
function camDir(a, b, g) {
  a *= D2R; b *= D2R; g *= D2R;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  const vx = -ca * sg - sa * sb * cg, vy = -sa * sg + ca * sb * cg, vz = -cb * cg;
  return [(Math.atan2(vx, vy) * R2D + 360) % 360, Math.asin(clamp(vz, -1, 1)) * R2D];
}
let iosOffset = null;
function onOrient(e, absolute) {
  if (st.mode !== 'live' || e.alpha == null) return;
  let a = e.alpha;
  if (e.webkitCompassHeading != null && e.webkitCompassHeading >= 0) {
    // iOS: alpha has an arbitrary zero; webkitCompassHeading pins it to magnetic north
    const k = 360 - e.webkitCompassHeading - e.alpha;
    iosOffset = iosOffset == null ? k : iosOffset + wrap(k - iosOffset) * 0.04;
    a = e.alpha + iosOffset;
  } else if (!absolute) return;
  const [h, p] = camDir(a, e.beta, e.gamma);
  st.tH = h + st.decl + store.calib; st.tP = p; st.gotSensor = true;
}
addEventListener('deviceorientation', e => onOrient(e, e.absolute === true));
addEventListener('deviceorientationabsolute', e => onOrient(e, true));

function startGPS() {
  if (!navigator.geolocation) return;
  navigator.geolocation.watchPosition(pos => {
    const c = pos.coords;
    st.lat = c.latitude; st.lon = c.longitude; st.gps = true;
    if (c.altitude != null) st.elev = c.altitude / 0.3048;
    geoAll(); updateWhere();
  }, () => updateWhere(), { enableHighAccuracy: true, maximumAge: 30000, timeout: 20000 });
}
function updateWhere() {
  $('#where').textContent = st.gps ? `from where you're standing` : `from ${HOME.name} · ${st.mode === 'demo' ? 'drag to look around' : 'waiting for location'}`;
}

const passes = h => TP.passes(h);

// ---------- signs (DOM, pooled) ----------
const signsEl = $('#signs'), edgesEl = $('#edges');
const signEl = new Map();
function makeSign(h) {
  const el = document.createElement('div');
  el.className = 'sign plank';
  el.onclick = e => { e.stopPropagation(); TP.feel('knock', 8); lock(h); };
  signsEl.appendChild(el); signEl.set(h.id, el);
  return el;
}
function signHTML(h) {
  const mark = (store.walked[h.id] ? '<span class="ck">✓</span>' : store.someday[h.id] ? '<span class="st">☆</span>' : '')
    + (TP.isPick(h) ? '<span class="kp">♥</span>' : '');
  return `${h.name}<span class="n">${h.mi < 10 ? h.mi.toFixed(1) : Math.round(h.mi)}</span>${mark}`;
}
function measureSigns() {
  for (const h of hikes) {
    const el = signEl.get(h.id) || makeSign(h);
    el.innerHTML = signHTML(h);
    el.classList.toggle('walked', !!store.walked[h.id]);
    // depth: farther trails get smaller, softer signs
    el.classList.toggle('mid', h.mi >= 15 && h.mi < 40); el.classList.toggle('far', h.mi >= 40);
    el.style.display = 'block'; h.w = el.offsetWidth; h.sh = el.offsetHeight; el.style.display = '';
  }
}
const morePool = [];
function moreEl(i) {
  if (!morePool[i]) {
    const el = document.createElement('div'); el.className = 'more';
    el.onclick = e => { e.stopPropagation(); showList(el._list, el._title); };
    signsEl.appendChild(el); morePool[i] = el;
  }
  return morePool[i];
}

// ---------- layout: pins on the ground, signs stacked in sky lanes ----------
const LANE = 32, GAP = 8;
function layout() {
  const { W, H } = st;
  const hz = H / 2 + st.f * Math.tan(st.pitch * D2R);           // horizon line on screen
  const top = (st.sat || 0) + 128;
  const uiTop = $('#card').classList.contains('hidden') ? st.H - navH() - 16 : $('#card').getBoundingClientRect().top - 40;
  const base = clamp(hz - 62, top, uiTop - LANE);                // top edge of the lowest lane
  const nL = Math.min(5, Math.max(1, Math.floor((base - top) / LANE) + 1));   // five rows at most: the rest fold into "+N more"

  // 1. everything that passes filters and is in front of the camera
  const vis = [], left = [], right = [];
  for (const h of hikes) {
    const locked = st.locked === h;
    if (!passes(h) && !locked) continue;
    const d = wrap(h.brg - st.heading);
    if (Math.abs(d) > st.halfFov + 1) { (d < 0 ? left : right).push({ h, d }); continue; }
    const p = proj(h.brg, h.alt);
    vis.push({ h, x: p.x, y: Math.min(p.y, uiTop - 6), d });
  }

  // 2. clusters: hikes whose pins nearly overlap share one post
  vis.sort((a, b) => a.x - b.x);
  const clusters = [];
  for (const v of vis) {
    const c = clusters[clusters.length - 1];
    if (c && v.x - c.maxX < 14 && v.x - c.minX < 22 && Math.abs(v.y - c.y) < 18) { c.items.push(v); c.maxX = v.x; c.x = (c.x * (c.items.length - 1) + v.x) / c.items.length; }
    else clusters.push({ items: [v], x: v.x, y: v.y, minX: v.x, maxX: v.x, over: [] });
    v.c = clusters[clusters.length - 1];
  }

  // 3. lanes: locked first, then signs keep last frame's lane (no jitter), then nearest to centre
  const prev = st.lanes, occ = Array.from({ length: nL }, () => []);
  const order = vis.slice().sort((a, b) => pri(a) - pri(b));
  function pri(v) {
    if (v.h === st.locked) return -1e9;
    const L = prev.get(v.h.id);
    return L != null ? L * 1e4 + Math.abs(v.d) : 1e7 + Math.abs(v.d) * 40 + v.h.mi * 4;
  }
  const next = new Map();
  for (const v of order) {
    const w = v.h.w, x0 = clamp(v.c.x - w / 2, 6, W - 6 - w);
    const tryL = [prev.get(v.h.id), ...Array.from({ length: nL }, (_, i) => i)];
    v.lane = -1;
    for (const L of tryL) {
      if (L == null || L >= nL) continue;
      if (occ[L].every(([a, b]) => x0 + w + GAP < a || x0 - GAP > b)) { occ[L].push([x0, x0 + w]); v.lane = L; v.lx = x0; break; }
    }
    if (v.lane < 0) v.c.over.push(v.h); else next.set(v.h.id, v.lane);
  }
  st.lanes = next;

  // 4. draw posts + pins
  const ctx = octx; ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  // landmark peaks, faint italic, help her confirm the compass is right
  ctx.font = 'italic 12px "American Typewriter", serif'; ctx.textAlign = 'center';
  for (const p of peaks) {
    const q = proj(p.brg, p.alt); if (!q || q.x < -40 || q.x > W + 40) continue;
    ctx.fillStyle = 'rgba(42,28,18,.55)'; ctx.fillText(p.name, q.x + 1, q.y - 11);
    ctx.fillStyle = 'rgba(240,227,196,.95)'; ctx.fillText(p.name, q.x, q.y - 12);
  }
  for (const c of clusters) {
    const placed = c.items.filter(v => v.lane >= 0);
    if (placed.length) {
      const topLane = Math.max(...placed.map(v => v.lane));
      const yTop = base - topLane * LANE + 14;
      // the post: wood with a cream edge, from highest sign to the pin
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(28,18,10,.55)'; ctx.lineWidth = 4.5; line(ctx, c.x, yTop, c.x, c.y);
      ctx.strokeStyle = '#7a5332'; ctx.lineWidth = 2.5; line(ctx, c.x, yTop, c.x, c.y);
      // signs pushed sideways by the screen edge get a short arm back to the post
      for (const v of placed) {
        const sx = clamp(c.x, v.lx + 6, v.lx + v.h.w - 6);
        if (Math.abs(sx - c.x) > 1) { const y = base - v.lane * LANE + 14; ctx.strokeStyle = '#7a5332'; ctx.lineWidth = 2; line(ctx, sx, y, c.x, y); }
      }
    }
    // pin: a trail blaze diamond; count badge when several trails share it
    const lockedHere = c.items.some(v => v.h === st.locked);
    const allWalked = c.items.every(v => store.walked[v.h.id]);
    blaze(ctx, c.x, c.y, lockedHere ? 9 : 6.5, lockedHere ? '#f2b45f' : allWalked ? '#2f4a3a' : '#c5652d');
    if (c.items.length > 1) {
      ctx.font = '10px "Arial Rounded MT Bold", sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#f0e3c4'; ctx.beginPath(); ctx.arc(c.x + 10, c.y + 9, 7, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a1c12'; ctx.fillText(c.items.length, c.x + 10, c.y + 12.5);
    }
  }

  // 5. place DOM signs
  const shown = new Set();
  for (const v of vis) {
    if (v.lane < 0) continue;
    const el = signEl.get(v.h.id); shown.add(v.h.id);
    el.style.transform = `translate(${v.lx}px,${base - v.lane * LANE}px)`;
    if (!el.classList.contains('on')) { el.classList.add('on', 'swing'); clearTimeout(el._sw); el._sw = setTimeout(() => el.classList.remove('swing'), 650); }
    el.classList.toggle('locked', v.h === st.locked);
  }
  for (const [id, el] of signEl) if (!shown.has(id)) el.classList.remove('on');
  // one tag for everything that didn't fit, under the pins it belongs to
  let mi = 0;
  const over = clusters.filter(c => c.over.length);
  if (over.length) {
    const el = moreEl(mi++), n = over.reduce((a, c) => a + c.over.length, 0);
    const cx = over.reduce((a, c) => a + c.x * c.over.length, 0) / n;
    const cy = Math.max(...over.map(c => c.y));
    el.textContent = `+${n} more this way`;
    el._list = vis.map(v => v.h); el._title = `${vis.length} trails this way`;
    el.style.transform = `translate(${clamp(cx - 55, 4, W - 124)}px,${cy + 18}px)`; el.classList.add('on');
  }
  for (; mi < morePool.length; mi++) morePool[mi].classList.remove('on');

  // guide back to the picked trail when it's out of frame
  let hint = '';
  if (st.locked) {
    const d = wrap(st.locked.brg - st.heading);
    if (Math.abs(d) > st.halfFov) hint = d < 0 ? `← turn left ${Math.round(-d)}° to ${st.locked.name}` : `turn right ${Math.round(d)}° to ${st.locked.name} →`;
  }
  const hEl = $('#hint'); if (hEl.textContent !== hint) hEl.textContent = hint;

  // 6. junction boards for trails off to the sides
  edges(left, right, hz, uiTop);
}
function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function blaze(ctx, x, y, r, col) {
  ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#f0e3c4'; ctx.stroke();
}

let edgeKey = '';
function edges(left, right, hz, uiTop) {
  const pick = arr => {
    arr.sort((a, b) => Math.abs(a.d) - Math.abs(b.d));
    const out = arr.slice(0, 3);
    if (st.locked && arr.some(v => v.h === st.locked) && !out.some(v => v.h === st.locked)) out[out.length - 1] = arr.find(v => v.h === st.locked);
    return out;
  };
  const L = pick(left), R = pick(right);
  const cardOpen = !$('#card').classList.contains('hidden');
  const bottom = st.H - navH() - 22, topY = Math.max(hz + 28, bottom - 3 * 36);
  const key = [cardOpen, Math.round(topY / 4), ...L.map(v => v.h.id + Math.round(v.d / 5)), '|', ...R.map(v => v.h.id + Math.round(v.d / 5)), st.locked && st.locked.id].join();
  if (key === edgeKey) return; edgeKey = key;
  edgesEl.innerHTML = '';
  if (cardOpen) return;
  const add = (v, side, i) => {
    const el = document.createElement('div');
    el.className = `edge plank ${side === 'l' ? 'left l' : 'right r'}` + (v.h === st.locked ? ' locked' : '');
    const turn = Math.round(Math.abs(v.d));
    el.innerHTML = `<span class="nm">${v.h.name}</span><span class="n">${Math.round(v.h.mi)}</span><span class="deg">${turn}°</span>`;
    el.style.top = (bottom - (i + 1) * 36) + 'px';
    if (bottom - (i + 1) * 36 < topY - 36) el.style.opacity = 0;
    el.onclick = () => { TP.feel('knock', 8); lock(v.h); };
    edgesEl.appendChild(el);
  };
  L.forEach((v, i) => add(v, 'l', i)); R.forEach((v, i) => add(v, 'r', i));
}

// ---------- postcard ----------
function lock(h) {
  st.locked = h; $('#sheet').classList.add('hidden');
  $('#cBig').textContent = h.name;
  fitBig();
  $('#cMi').textContent = `${h.rt} mi`;
  $('#cGain').textContent = `${h.gain.toLocaleString()} ft`;
  $('#cAway').textContent = `${h.mi < 10 ? h.mi.toFixed(1) : Math.round(h.mi)} mi ${dirName(h.brg)}`;
  $('#cDir').href = `https://maps.apple.com/?daddr=${h.lat},${h.lon}&q=${encodeURIComponent(h.name)}`;
  paintCardState();
  const card = $('#card');
  if (card.classList.contains('hidden')) { TP.sfx('rustle'); card.classList.remove('deal'); void card.offsetWidth; card.classList.add('deal'); }
  card.classList.remove('hidden');
  edgeKey = '';
}
function paintCardState() {
  const h = st.locked; if (!h) return;
  const w = !!store.walked[h.id], s = !!store.someday[h.id];
  $('#cStamp').classList.toggle('walked', w);
  if ($('#cStamp').dataset.id !== h.id) { $('#cStampArt').innerHTML = TP.trailArt(h, { plain: true }); $('#cStamp').dataset.id = h.id; }
  $('#cStampTxt').textContent = w ? `WALKED ${store.walked[h.id]}` : s ? 'SOMEDAY' : 'NOT YET';
  $('#cWalk').classList.toggle('on', w); $('#cSome').classList.toggle('on', s);
  $('#cSome').textContent = s ? '★ Someday' : '☆ Someday';
}
// the rubber-stamp moment: thump, buzz, and the stamp lands with a little bounce
function slam(el) { TP.feel('stamp', 22); el.classList.remove('slam'); void el.offsetWidth; el.classList.add('slam'); setTimeout(() => el.classList.remove('slam'), 900); }
TP.slam = slam;
function fitBig() {
  const el = $('#cBig'); let fs = 42; el.style.fontSize = fs + 'px';
  const box = el.parentElement;
  while (fs > 18 && (el.scrollWidth > box.clientWidth - 12 || el.offsetHeight > 82)) { fs -= 2; el.style.fontSize = fs + 'px'; }
}
$('#cClose').onclick = () => { st.locked = null; $('#card').classList.add('hidden'); edgeKey = ''; };
$('#cWalk').onclick = () => {
  const h = st.locked; if (!h) return;
  if (store.walked[h.id]) delete store.walked[h.id];
  else { store.walked[h.id] = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase(); TP.onHikeWalked && TP.onHikeWalked(h); slam($('#cStamp')); }
  if (!store.walked[h.id]) TP.haptic(8);
  TP.changed(); paintCardState();
};
$('#cSome').onclick = () => {
  const h = st.locked; if (!h) return;
  if (store.someday[h.id]) { delete store.someday[h.id]; TP.haptic(8); } else { store.someday[h.id] = Date.now(); TP.feel('pin', 10); }
  TP.changed(); paintCardState();
};

// ---------- list sheet (crowded spots, calibration) ----------
function showList(list, title) {
  $('#sheetT').textContent = title;
  const body = $('#sheetBody'); body.innerHTML = '';
  list.slice().sort((a, b) => a.mi - b.mi).forEach(h => {
    const r = document.createElement('div'); r.className = 'row';
    r.innerHTML = `<span>${store.walked[h.id] ? '✓ ' : ''}${h.name}</span><b>${Math.round(h.mi)} mi</b>`;
    r.onclick = () => lock(h); body.appendChild(r);
  });
  $('#sheet').classList.remove('hidden');
}
$('#sheetX').onclick = () => $('#sheet').classList.add('hidden');

// tap the compass chip: line up the compass on a mountain she can actually see
$('#compass').onclick = () => {
  $('#sheetT').textContent = 'Line up the compass';
  const body = $('#sheetBody');
  body.innerHTML = `<div class="calib"><p>Phones' compasses drift. Put a mountain you can see in the middle of the screen, then tap its name.</p></div>`;
  const vis = peaks.filter(p => p.alt > -0.5).sort((a, b) => Math.abs(wrap(a.brg - st.heading)) - Math.abs(wrap(b.brg - st.heading)));
  vis.forEach(p => {
    const r = document.createElement('div'); r.className = 'row';
    r.innerHTML = `<span>${p.name}</span><b>${Math.round(p.brg)}° ${dirName(p.brg)}</b>`;
    r.onclick = () => {
      const fix = wrap(p.brg - st.heading);
      store.calib = wrap(store.calib + fix); save();
      st.tH += fix; st.heading += fix;
      $('#sheet').classList.add('hidden'); toast(`Compass nudged ${fix > 0 ? '+' : ''}${fix.toFixed(0)}°`);
    };
    body.firstChild.appendChild(r);
  });
  const r = document.createElement('div'); r.className = 'row';
  r.innerHTML = '<span>Reset to the phone\'s compass</span>';
  r.onclick = () => { st.tH -= store.calib; st.heading -= store.calib; store.calib = 0; save(); $('#sheet').classList.add('hidden'); };
  body.firstChild.appendChild(r);
  $('#sheet').classList.remove('hidden');
};

let toastT;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), ms); }

// ---------- practice mode: drag to look around ----------
let drag = null;
$('#app').addEventListener('pointerdown', e => {
  if (st.mode !== 'demo' || TP.touring || e.target.closest('button,.sign,.edge,.card,.sheet,.more,a,#tour,#surprise')) return;
  drag = { x: e.clientX, y: e.clientY, h: st.tH, p: st.tP };
});
addEventListener('pointermove', e => {
  if (!drag) return;
  st.tH = (drag.h - (e.clientX - drag.x) / st.f * R2D + 360) % 360;
  st.tP = clamp(drag.p + (e.clientY - drag.y) / st.f * R2D, -25, 35);
});
addEventListener('pointerup', () => drag = null);
// hold every sign still while a finger is on one, so the tap lands on what she touched
st.holdUntil = 0;
addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('.sign,.edge,.more')) st.holdUntil = Infinity; }, true);
const release = () => { if (st.holdUntil === Infinity) st.holdUntil = performance.now() + 400; };
addEventListener('pointerup', release, true); addEventListener('pointercancel', release, true);
addEventListener('keydown', e => {
  if (st.mode !== 'demo') return;
  if (e.key === 'ArrowLeft') st.tH -= 5; if (e.key === 'ArrowRight') st.tH += 5;
  if (e.key === 'ArrowUp') st.tP += 2; if (e.key === 'ArrowDown') st.tP -= 2;
});

// ---------- main loop ----------
// pause the camera and all drawing while a menu or tab covers it, so taps stay quick
st.camOn = true;
// during the tour the camera freezes on its last picture (tracks stay on so it isn't black)
function setCameraActive(on) {
  if (TP.touring) on = false;
  if (st.camOn === on) return;
  st.camOn = on;
  const tracks = cam.srcObject ? cam.srcObject.getVideoTracks() : [];
  tracks.forEach(t => t.enabled = on || !!TP.touring);
  if (cam.srcObject) on ? cam.play().catch(() => {}) : cam.pause();
}
function frame() {
  if (!st.camOn && !st.dirty) { requestAnimationFrame(frame); return; }
  st.dirty = false;
  const k = st.mode === 'live' ? 0.22 : 0.3;
  st.heading = (st.heading + wrap(st.tH - st.heading) * k + 360) % 360;
  st.pitch += (st.tP - st.pitch) * k;
  {
    if (st.mode === 'demo') { sctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); Scene.draw(sctx, st, peaks); }
    if (performance.now() >= st.holdUntil) layout();
  }
  $('#compass').textContent = `${dirName(st.heading)} · ${String(Math.round(st.heading) % 360).padStart(3, '0')}°`;
  requestAnimationFrame(frame);
}

// ---------- start ----------
async function begin(mode) {
  st.mode = mode;
  $('#app').classList.toggle('live', mode === 'live');
  $('#start').classList.add('gone');
  resize(); geoAll(); updateWhere();
  requestAnimationFrame(frame);
  TP.onBegin && TP.onBegin(mode);
}
$('#goDemo').onclick = () => begin('demo');
$('#goLive').onclick = async () => {
  // iOS wants motion permission asked first, straight from the tap
  try {
    if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) {
      const r = await DeviceOrientationEvent.requestPermission();
      if (r !== 'granted') throw new Error('motion');
    }
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
    cam.srcObject = stream; await cam.play();
    startGPS();
    await begin('live');
    setTimeout(() => { if (!st.gotSensor) { toast("No compass found on this device. Switching to look-around mode."); st.mode = 'demo'; $('#app').classList.remove('live'); resize(); updateWhere(); } }, 2500);
  } catch (err) {
    toast(err.message === 'motion' ? 'Needs motion access to know where you\'re pointing. Showing the look-around view.' : 'Couldn\'t open the camera. Showing the look-around view.', 3800);
    begin('demo');
  }
};
$('#cMore').onclick = () => st.locked && TP.openDetail(st.locked);
$('#cBig').onclick = () => st.locked && TP.openDetail(st.locked);
// shared with the tabs
TP.view = 'camera';
Object.assign(TP, { st, toast, lock, geoAll, dirName, wrap, setCameraActive,
  closeCard: () => { st.locked = null; $('#card').classList.add('hidden'); edgeKey = ''; } });
TP.onChange(() => { measureSigns(); paintCardState(); edgeKey = ''; });
resize(); geoAll();
// dev shortcut: ?demo skips the start screen, ?h=78 sets the heading
const q = new URLSearchParams(location.search);
if (q.has('h')) st.tH = st.heading = +q.get('h');
if (q.has('demo')) begin('demo');
})();
