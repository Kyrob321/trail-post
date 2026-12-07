// Hand-built scenes for every trail: a small screen-print style picture drawn from what the trail is
// (waterfall, river, lake, forest, coast, meadow, summit) and seeded by its id, so each trail always gets
// the same picture and no two look quite alike. Also the climb profile and time-on-trail estimate.
(() => {
'use strict';
const seedOf = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = seed => () => (seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x6D2B79F5 >>> 0, (seed >>> 8) / 16777216);

// time of day: sky top, sky bottom, sun, far, mid, near, ground
const SKIES = [
  { t: '#9db4c0', b: '#efe4cc', sun: '#fbf3df', far: '#a7b2b6', mid: '#6f8a7c', near: '#3f5a4a', gr: '#2f4a3a' },   // morning
  { t: '#e39a6a', b: '#f6d9a8', sun: '#fff1cf', far: '#c99a86', mid: '#7f6a5e', near: '#4e4a3e', gr: '#33382c' },   // golden hour
  { t: '#7f93a8', b: '#d8cdbd', sun: '#f2e6cf', far: '#98a0a8', mid: '#5f7468', near: '#34493c', gr: '#26382d' },   // soft overcast
  { t: '#c9806a', b: '#f0c895', sun: '#ffe4b8', far: '#a98a8c', mid: '#6b5f62', near: '#3e3d3a', gr: '#2b2d27' },   // dusk
];
const WATER = '#9fc2c9', WATER_D = '#6f9aa3', FOAM = '#f6f1e3', CREAM = '#f0e3c4', RUST = '#c5652d', GOLD = '#f2b45f';

function kind(h) {
  if (/fall/i.test(h.name) && h.tags.includes('water')) return 'falls';
  if (h.tags.includes('coast')) return 'coast';
  if (h.tags.includes('lake')) return 'lake';
  if (h.tags.includes('flowers')) return 'meadow';
  if (h.tags.includes('water')) return 'river';
  if (h.tags.includes('summit') || h.tags.includes('view')) return 'summit';
  return 'forest';
}

// a ridge line across the picture
function ridge(r, W, base, amp, rough) {
  const a = r() * 6, b = r() * 6, f1 = .8 + r() * 1.4, f2 = 2 + r() * 3;
  let d = `M0 ${W}`;
  for (let x = 0; x <= W; x += 8) {
    const y = base - amp * (.55 * Math.sin(x / W * Math.PI * f1 + a) + rough * .45 * Math.sin(x / W * Math.PI * f2 + b));
    d += ` L${x} ${y.toFixed(1)}`;
  }
  return d + ` L${W} 400 L0 400Z`;
}
const fir = (x, y, h, c) => { x = +x; y = +y; const w = h * .28, f = n => n.toFixed(1);
  // a fir with two tiers of branches, not a plain triangle
  return `<path d="M${f(x)} ${f(y - h)} L${f(x - w * .62)} ${f(y - h * .45)} L${f(x - w * .3)} ${f(y - h * .47)} L${f(x - w)} ${f(y)} L${f(x + w)} ${f(y)} L${f(x + w * .3)} ${f(y - h * .47)} L${f(x + w * .62)} ${f(y - h * .45)}Z" fill="${c}"/>`; };
const firs = (r, n, x0, x1, y, hMin, hMax, c) => { let s = ''; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + r() * .8) / n; s += fir(x, y + r() * 4, hMin + r() * (hMax - hMin), c); } return s; };

function scene(h, opts = {}) {
  const W = 320, H = 200, r = rng(seedOf(h.id)), k = kind(h);
  const sky = SKIES[Math.floor(r() * SKIES.length)];
  const id = 'a' + seedOf(h.id).toString(36);
  let s = `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky.t}"/><stop offset="1" stop-color="${sky.b}"/></linearGradient>
    <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${WATER}"/><stop offset="1" stop-color="${WATER_D}"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#${id}s)"/>`;
  // sun + a couple of long cloud strokes
  const sx = 40 + r() * 240, sy = 34 + r() * 40;
  s += `<circle cx="${sx}" cy="${sy}" r="${14 + r() * 8}" fill="${sky.sun}" opacity=".9"/>`;
  for (let i = 0; i < 2; i++) s += `<rect x="${r() * 220}" y="${22 + r() * 50}" width="${60 + r() * 70}" height="3.5" rx="2" fill="${sky.sun}" opacity=".45"/>`;
  const head = s; s = ''; const flip = r() < .5;
  // big snowy volcano on the horizon for Mt Hood country, summits and some views
  const cascade = h.area === 2 || h.area === 5 || (k === 'summit' && r() < .6) || (k === 'lake' && r() < .7);
  let peakX = 0, peakY = 0, peakW = 0;
  if (cascade) {
    peakX = 70 + r() * 180; peakY = 50 + r() * 22; peakW = 85 + r() * 40;
    const L = peakX - peakW, R = peakX + peakW, by = 150;
    s += `<path d="M${L} ${by} L${peakX - 6} ${peakY + 3} Q${peakX} ${peakY - 2} ${peakX + 6} ${peakY + 3} L${R} ${by}Z" fill="${sky.far}"/>`;
    const sn = peakY + 26;
    s += `<path d="M${peakX - 6 - (sn - peakY) * (peakW / (by - peakY)) * .95} ${sn} L${peakX - 6} ${peakY + 3} Q${peakX} ${peakY - 2} ${peakX + 6} ${peakY + 3} L${peakX + 6 + (sn - peakY) * (peakW / (by - peakY)) * .95} ${sn} L${peakX + 10} ${sn - 6} L${peakX + 2} ${sn + 2} L${peakX - 8} ${sn - 5}Z" fill="${FOAM}"/>`;
  }
  // layered hills
  s += `<path d="${ridge(r, W, 128 + r() * 10, 16, .6)}" fill="${sky.far}" opacity="${cascade ? .75 : 1}"/>`;
  s += `<rect x="0" y="118" width="${W}" height="40" fill="${sky.b}" opacity=".25"/>`;
  s += `<path d="${ridge(r, W, 148 + r() * 8, 14, .8)}" fill="${sky.mid}"/>`;

  const trail = (pts, c = CREAM) => `<path d="${pts}" fill="none" stroke="${c}" stroke-width="2.2" stroke-dasharray="5 5" stroke-linecap="round" opacity=".9"/>`;
  if (k === 'falls') {
    // basalt gorge: fall position, height, width and tiers all vary by trail
    let fx = 100 + r() * 120, top = 58 + r() * 44, fw = 8 + r() * 26, tiers = r() < .35 ? 2 : 1, ledge = top + (168 - top) * (.45 + r() * .2);
    // signature shapes for the famous ones
    if (/Multnomah/.test(h.name)) { top = 40; fw = 12; tiers = 2; ledge = 132; }
    const triple = /Triple/.test(h.name); if (triple) { fw = 46; tiers = 1; }
    const rock = r() < .5 ? '#3b3e36' : sky.near, moss = sky.gr;
    const lTop = top - 6 - r() * 18, rTop = top - 4 - r() * 22;
    s += `<path d="M0 200 L0 ${lTop + 10} Q${fx * .4} ${lTop - 6} ${fx - fw / 2 - 6} ${top} L${fx - fw / 2 - 2} 176 L0 200Z" fill="${rock}"/>`;
    s += `<path d="M320 200 L320 ${rTop + 8} Q${fx + (320 - fx) * .6} ${rTop - 8} ${fx + fw / 2 + 6} ${top} L${fx + fw / 2 + 2} 176 L320 200Z" fill="${rock}"/>`;
    // moss caps and basalt column lines
    s += `<path d="M0 ${lTop + 10} Q${fx * .4} ${lTop - 6} ${fx - fw / 2 - 6} ${top} L${fx - fw / 2 - 6} ${top + 7} Q${fx * .4} ${lTop + 2} 0 ${lTop + 18}Z" fill="${moss}"/>`;
    s += `<path d="M320 ${rTop + 8} Q${fx + (320 - fx) * .6} ${rTop - 8} ${fx + fw / 2 + 6} ${top} L${fx + fw / 2 + 6} ${top + 7} Q${fx + (320 - fx) * .6} ${rTop} 320 ${rTop + 16}Z" fill="${moss}"/>`;
    for (let c = 0; c < 6; c++) { const x = 10 + r() * (fx - fw / 2 - 30); s += `<rect x="${x.toFixed(0)}" y="${(top + 14 + r() * 20).toFixed(0)}" width="1.2" height="${(30 + r() * 50).toFixed(0)}" fill="#000" opacity=".12"/>`; }
    for (let c = 0; c < 6; c++) { const x = fx + fw / 2 + 18 + r() * (300 - fx - fw / 2 - 20); s += `<rect x="${x.toFixed(0)}" y="${(top + 14 + r() * 20).toFixed(0)}" width="1.2" height="${(30 + r() * 50).toFixed(0)}" fill="#000" opacity=".12"/>`; }
    if (tiers === 2) {
      s += `<path d="M${fx - fw / 2} ${top} L${fx + fw / 2} ${top} L${fx + fw / 2 + 2} ${ledge} L${fx - fw / 2 - 2} ${ledge}Z" fill="${FOAM}"/>`;
      s += `<path d="M${fx - fw / 2 - 10} ${ledge - 1} Q${fx} ${ledge - 4} ${fx + fw / 2 + 10} ${ledge - 1} L${fx + fw / 2 + 8} ${ledge + 7} L${fx - fw / 2 - 8} ${ledge + 7}Z" fill="${rock}"/><ellipse cx="${fx}" cy="${ledge}" rx="${fw / 2 + 4}" ry="2.4" fill="${FOAM}" opacity=".9"/>`;
      s += `<path d="M${fx - fw * .4} ${ledge + 6} L${fx + fw * .4} ${ledge + 6} L${fx + fw * .55} 170 L${fx - fw * .55} 170Z" fill="${FOAM}"/>`;
    } else if (triple) {
      s += `<rect x="${fx - fw / 2}" y="${top}" width="${fw}" height="${170 - top}" fill="${rock}"/>`;
      for (let t = 0; t < 3; t++) s += `<path d="M${fx - 19 + t * 15} ${top} L${fx - 13 + t * 15} ${top} L${fx - 11 + t * 15} 170 L${fx - 21 + t * 15} 170Z" fill="${FOAM}"/>`;
    } else s += `<path d="M${fx - fw / 2} ${top} L${fx + fw / 2} ${top} L${fx + fw / 2 + 4} 170 L${fx - fw / 2 - 4} 170Z" fill="${FOAM}"/>`;
    if (!triple) for (let q = 0; q < Math.max(2, fw / 7); q++) s += `<rect x="${(fx - fw / 2 + 3 + q * 7).toFixed(1)}" y="${top + 4}" width="1.6" height="${(150 - top).toFixed(0)}" fill="${WATER}" opacity=".5"/>`;
    s += `<ellipse cx="${fx}" cy="178" rx="${50 + fw}" ry="12" fill="url(#${id}w)"/><ellipse cx="${fx}" cy="172" rx="${16 + fw * .7}" ry="5" fill="${FOAM}" opacity=".85"/>`;
    s += firs(r, 3, 4, fx - fw / 2 - 30, lTop + 14, 14, 26, moss) + firs(r, 3, fx + fw / 2 + 30, 316, rTop + 12, 14, 26, moss);
    s += `<path d="M0 200 L0 188 Q60 180 ${fx - 50} 192 L${fx + 60} 194 Q260 182 320 188 L320 200Z" fill="${sky.gr}"/>`;
    s += `<path d="M${fx + 70} 200 Q${fx + 40} 192 ${fx + 54} 186" fill="none" stroke="${CREAM}" stroke-width="2.2" stroke-dasharray="5 5" stroke-linecap="round" opacity=".9"/>`;
  } else if (k === 'coast') {
    s += `<rect x="0" y="140" width="${W}" height="60" fill="url(#${id}w)"/>`;
    for (let i = 0; i < 5; i++) s += `<rect x="${r() * 260}" y="${148 + i * 9}" width="${30 + r() * 50}" height="1.6" fill="${FOAM}" opacity=".7"/>`;
    const st = 60 + r() * 200;
    s += `<path d="M${st - 22} 168 L${st - 16} 112 Q${st - 4} 98 ${st + 8} 110 L${st + 18} 168Z" fill="${sky.near}"/>${fir(st - 4, 104, 14, sky.gr)}${fir(st + 4, 106, 11, sky.gr)}`;
    s += `<path d="M${st + 44} 166 L${st + 48} 140 Q${st + 54} 134 ${st + 60} 142 L${st + 62} 166Z" fill="${sky.near}"/>`;
    s += `<path d="M0 200 L0 172 Q100 160 200 178 Q270 188 320 176 L320 200Z" fill="#e6d3ac"/>`;
    s += `<path d="M0 172 Q100 160 200 178 Q270 188 320 176" fill="none" stroke="${FOAM}" stroke-width="2.5"/>`;
    s += trail('M30 200 Q70 186 120 184 Q170 182 210 188');
  } else if (k === 'lake') {
    s += `<rect x="0" y="146" width="${W}" height="54" fill="url(#${id}w)"/>`;
    if (cascade) s += `<path d="M${peakX - peakW * .7} 146 L${peakX} ${146 + (150 - peakY) * .55} L${peakX + peakW * .7} 146Z" fill="${FOAM}" opacity=".35"/>`;
    for (let i = 0; i < 4; i++) s += `<rect x="${30 + r() * 240}" y="${156 + i * 10}" width="${20 + r() * 40}" height="1.4" fill="${FOAM}" opacity=".55"/>`;
    s += firs(r, 7, 0, 110, 150, 14, 30, sky.near) + firs(r, 6, 220, 320, 150, 14, 30, sky.near);
    s += `<path d="M0 200 L0 182 Q60 172 120 186 L120 200Z" fill="${sky.gr}"/>` + firs(r, 3, 0, 90, 188, 30, 48, sky.gr);
  } else if (k === 'river') {
    s += `<path d="M0 200 L0 158 Q160 146 320 160 L320 200Z" fill="${sky.near}"/>`;
    const bx = 120 + r() * 80;
    s += `<path d="M${bx - 8} 152 Q${bx + 40} 166 ${bx - 10} 178 Q${bx - 60} 190 ${bx - 20} 200 L${bx + 70} 200 Q${bx + 10} 190 ${bx + 40} 176 Q${bx + 70} 162 ${bx + 8} 152Z" fill="url(#${id}w)"/>`;
    s += firs(r, 6, 0, bx - 30, 160, 16, 34, sky.gr) + firs(r, 5, bx + 50, 320, 162, 16, 34, sky.gr);
    s += `<path d="M${bx + 40} 168 Q${bx + 10} 176 ${bx + 20} 180" stroke="${FOAM}" stroke-width="1.5" fill="none" opacity=".7"/>`;
  } else if (k === 'meadow') {
    s += `<path d="M0 200 L0 160 Q80 148 170 158 Q250 166 320 154 L320 200Z" fill="#8a9a5b"/>`;
    s += `<path d="M0 200 L0 178 Q120 168 320 182 L320 200Z" fill="#6f8048"/>`;
    const cols = ['#8f7bc4', '#f2b45f', '#f6f1e3', '#c5652d', '#7d6bb0'];
    for (let i = 0; i < 70; i++) { const y = 160 + r() * 40; s += `<circle cx="${(r() * W).toFixed(1)}" cy="${y.toFixed(1)}" r="${(.8 + (y - 160) / 22).toFixed(1)}" fill="${cols[Math.floor(r() * cols.length)]}"/>`; }
    s += firs(r, 3, 230, 320, 160, 22, 40, sky.near) + fir(30, 164, 26, sky.near);
    s += trail('M150 200 Q170 184 160 174 Q150 166 190 160');
  } else if (k === 'summit') {
    const rx = 150 + r() * 90;
    s += `<path d="M0 200 L0 176 Q${rx - 80} 160 ${rx - 20} 148 L${rx} 144 L${rx + 30} 152 Q${rx + 80} 168 320 172 L320 200Z" fill="${sky.near}"/>`;
    s += firs(r, 5, 0, rx - 70, 182, 16, 30, sky.gr);
    // little hiker at the top, arms up
    s += `<g transform="translate(${rx + 4} 144)" fill="${sky.gr}"><circle cx="0" cy="-15" r="2.4"/><path d="M-1.6 -12 L1.6 -12 L2 -3 L3 4 L1.4 4 L0 -3 L-1.4 4 L-3 4 L-2 -3Z"/><path d="M-1.6 -11 L-6 -18 M1.6 -11 L6 -18" stroke="${sky.gr}" stroke-width="1.4"/></g>`;
    s += `<path d="M0 200 L0 190 Q140 180 320 192 L320 200Z" fill="${sky.gr}"/>`;
    s += trail(`M40 200 Q${rx - 60} 186 ${rx - 40} 166 Q${rx - 20} 154 ${rx} 146`);
  } else {
    s += `<path d="M0 200 L0 158 Q160 150 320 160 L320 200Z" fill="${sky.near}"/>`;
    s += firs(r, 9, -10, 330, 166, 26, 50, sky.near);
    s += firs(r, 6, -10, 330, 196, 46, 80, sky.gr);
    s += trail('M110 200 Q150 186 138 176 Q128 168 160 160');
  }
  s = head + (flip ? `<g transform="translate(${W} 0) scale(-1 1)">${s}</g>` : s);
  // print grain: tiny speckles keep it from looking flat-digital
  if (!opts.plain) { for (let i = 0; i < 26; i++) s += `<rect x="${(r() * W).toFixed(0)}" y="${(r() * H).toFixed(0)}" width="1" height="1" fill="#fff" opacity=".25"/>`; }
  return `<svg class="tscene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`;
}

// ---------- climb profile ----------
// A rough out-and-back shape built from the round trip and the climb (not GPS data): summits rise to the
// middle, flat walks stay flat. Labelled as rough on the page.
function profile(h) {
  const W = 320, H = 96, padL = 8, padR = 8, top = 14, bot = 72;
  const k = kind(h), flat = h.gain < 150, half = h.rt / 2;
  const hiAt = flat ? .5 : (k === 'summit' || k === 'falls' || k === 'lake' ? .5 : .5);
  const r = rng(seedOf(h.id) ^ 99);
  const ph = [r() * 6, r() * 6];
  const yN = t => {   // 0..1 height along the walk
    const u = t <= hiAt ? t / hiAt : (1 - t) / (1 - hiAt);
    const climb = flat ? .5 + .15 * Math.sin(t * 9 + ph[0]) : Math.pow(u, 1.25) * .92 + .04;
    return Math.max(0, Math.min(1, climb + .035 * Math.sin(t * 23 + ph[1]) * (flat ? 1 : u)));
  };
  const scale = flat ? .35 : Math.min(1, .45 + h.gain / 2600);
  let d = '', area = '';
  for (let i = 0; i <= 80; i++) {
    const t = i / 80, x = padL + t * (W - padL - padR), y = bot - yN(t) * (bot - top) * scale;
    d += (i ? ' L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
  }
  area = d + ` L${W - padR} ${bot} L${padL} ${bot}Z`;
  const hx = padL + hiAt * (W - padL - padR), hy = bot - yN(hiAt) * (bot - top) * scale;
  let ticks = '';
  const n = Math.max(1, Math.round(h.rt)), step = h.rt > 8 ? 2 : 1;
  for (let m = 0; m <= h.rt + .01; m += step) {
    const x = padL + (m / h.rt) * (W - padL - padR);
    ticks += `<line x1="${x}" y1="${bot}" x2="${x}" y2="${bot + 4}" stroke="#2a1c12" stroke-width="1"/><text x="${x}" y="${bot + 14}" text-anchor="middle">${m}</text>`;
  }
  return `<svg class="tprof" viewBox="0 0 ${W} ${H}" aria-label="Rough climb profile">
    <path d="${area}" fill="#2f4a3a" opacity=".14"/>
    <path d="${d}" fill="none" stroke="#2f4a3a" stroke-width="2"/>
    <path d="${d}" fill="none" stroke="#f3ead3" stroke-width="1" stroke-dasharray="3 5" transform="translate(0 -3)" opacity=".0"/>
    <line x1="${padL}" y1="${bot}" x2="${W - padR}" y2="${bot}" stroke="#2a1c12" stroke-width="1.2"/>
    ${ticks}
    <path d="M${hx} ${hy - 7} l6 6 -6 6 -6 -6Z" fill="${RUST}" stroke="#f3ead3" stroke-width="1.5"/>
    <text x="${hx}" y="${hy - 11}" text-anchor="middle" class="hp">${flat ? 'mostly flat' : h.elev.toLocaleString() + ' ft'}</text>
    <text x="${W - padR}" y="${bot + 26}" text-anchor="end" class="ax">miles</text>
  </svg>`;
}

// Time on trail: about 2 mph walking plus an hour for every 2,000 ft of climbing, plus a short stop.
function trailTime(h) {
  const hrs = h.rt / 2 + h.gain / 2000 + (h.rt > 3 ? .25 : 0);
  const q = Math.max(.5, Math.round(hrs * 4) / 4);
  const H = Math.floor(q), M = Math.round((q - H) * 60);
  return H ? `${H} hr${M ? ' ' + M : ''}` : `${M} min`;
}

Object.assign(TP, { trailArt: scene, trailProfile: profile, trailTime, trailKind: kind });
})();
