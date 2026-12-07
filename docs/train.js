// HYROX training: adaptive plan, workout timer, race sims, and the hike stamps.
// Lives in the Train tab. Saves into TP.store.train.
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const { store } = TP;
const DAY = 864e5;
store.train = Object.assign({ raceDate: null, division: 'mixed', days: 4, start: null, log: {}, sims: [], timer: null, partner: true, kyleDay: 1, kyleStations: false, sound: true }, store.train || {});
// Personal touches (Kyle's name, the surprise card) are off for now. Flip to true to bring them back.
const PERSONAL = false;
const KYLE = PERSONAL ? 'Kyle' : 'your partner';   // in a sentence
const KLABEL = PERSONAL ? 'Kyle' : 'Partner';      // at the start of a label
const KDAYNAME = PERSONAL ? 'Kyle' : 'partner';    // "Today's a … day"
const KHIS = PERSONAL ? 'his' : 'their';
TP.PERSONAL = PERSONAL;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const kDay = () => DAYS[T.kyleDay];
const isKyleDay = () => T.partner && new Date().getDay() === T.kyleDay;
const T = store.train;

// ---------- race facts ----------
// Station loads from 2025/26 season summaries; the app tells her to confirm in the official rulebook.
const DIVS = {
  mixed:    { name: 'Mixed Doubles',   push: '152 kg', pull: '103 kg', carry: '2 × 24 kg', bag: '20 kg', ball: 'check rulebook' },
  wdoubles: { name: "Women's Doubles", push: '102 kg', pull: '78 kg',  carry: '2 × 16 kg', bag: '10 kg', ball: '4 kg' },
  wopen:    { name: "Women's Open",    push: '102 kg', pull: '78 kg',  carry: '2 × 16 kg', bag: '10 kg', ball: '4 kg' },
  wpro:     { name: "Women's Pro",     push: '152 kg', pull: '103 kg', carry: '2 × 24 kg', bag: '20 kg', ball: '6 kg' },
};
const STATIONS = [
  { k: 'ski',   name: 'SkiErg',             dist: 1000, unit: 'm',    swap: 'every 250 m', sub: 'No SkiErg? Row the distance, then 3 × 15 straight-arm cable pulldowns.' },
  { k: 'push',  name: 'Sled Push',          dist: 50,   unit: 'm',    w: 'push',  swap: 'every length', sub: 'No sled? Push a powered-off treadmill, or heavy leg press 4 × 10 + 20 m walking lunges.' },
  { k: 'pull',  name: 'Sled Pull',          dist: 50,   unit: 'm',    w: 'pull',  swap: 'every length', sub: 'No sled? Heavy seated cable row 4 × 10, then 2 min walking backwards up a steep treadmill.' },
  { k: 'bbj',   name: 'Burpee Broad Jumps', dist: 80,   unit: 'm',    swap: 'every 20 m', sub: 'Works in any gym: burpee, then jump forward and land soft.' },
  { k: 'row',   name: 'Row',                dist: 1000, unit: 'm',    swap: 'every 250 m', sub: '' },
  { k: 'carry', name: 'Farmers Carry',      dist: 200,  unit: 'm',    w: 'carry', swap: 'every 50 m', sub: 'Dumbbells or kettlebells at race weight.' },
  { k: 'lunge', name: 'Sandbag Lunges',     dist: 100,  unit: 'm',    w: 'bag',   swap: 'every 25 m', sub: 'No sandbag? Hug a weight plate, or hold a barbell on your back.' },
  { k: 'wall',  name: 'Wall Balls',         dist: 100,  unit: 'reps', w: 'ball',  swap: 'every 10 reps', sub: 'Medicine ball to a target on the wall; squat all the way down every rep.' },
];
const wt = s => s.w ? DIVS[T.division][s.w] : '';
const amt = (s, frac) => {
  const v = s.dist * frac;
  if (s.unit === 'reps') return `${Math.max(5, Math.round(v / 5) * 5)} reps`;
  return `${v >= 100 ? Math.round(v / 50) * 50 : Math.max(5, Math.round(v / 5) * 5)} m`;
};

// ---------- dates ----------
const noon = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x; };
const monday = d => { const x = noon(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const iso = d => { const x = noon(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const parse = s => noon(new Date(s + 'T12:00:00'));
const fmt = (d, o = { month: 'short', day: 'numeric' }) => d.toLocaleDateString('en-US', o);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mmss = sec => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };

// ---------- the plan ----------
function shape() {
  if (!T.raceDate) return null;
  const start = parse(T.start), race = parse(T.raceDate);
  const total = Math.max(1, Math.round((monday(race) - start) / (7 * DAY)) + 1);
  const now = clamp(Math.round((monday(new Date()) - start) / (7 * DAY)), 0, total - 1);
  return { start, race, total, now };
}
function phase(w, total) {
  if (w === total - 1) return 'Race week';
  if (total >= 6 && w >= total - 3) return 'Sharpen';
  return w < Math.round((total - 3) * 0.45) ? 'Base' : 'Build';
}
const isDeload = (w, total) => ['Base', 'Build'].includes(phase(w, total)) && w % 4 === 3;
const KINDS = { 3: ['combo', 'run', 'hike'], 4: ['run', 'stations', 'combo', 'hike'], 5: ['run', 'stations', 'combo', 'hike', 'easy'] };

// how last week went decides this week's step (the "adaptive" part)
function weekResult(w) {
  const keys = KINDS[T.days], log = T.log[w] || {};
  const done = keys.filter(k => log[k] && log[k].done);
  const efforts = done.map(k => log[k].effort || 2);
  const avg = efforts.length ? efforts.reduce((a, b) => a + b, 0) / efforts.length : 0;
  return { n: keys.length, done: done.length, avg };
}
function level(w, total) {
  let L = 2, why = 'First week. Find your rhythm and note how each session feels.';
  for (let i = 0; i < w; i++) {
    if (isDeload(i, total)) { why = 'Coming off an easier week, so you should feel fresh.'; continue; }
    const r = weekResult(i);
    if (r.done / r.n < 0.5) why = 'Last week was light, so this week repeats that level.';
    else if (r.avg >= 2.5) why = 'Last week felt hard, so this week holds steady.';
    else if (r.avg <= 1.4 && r.done === r.n) { L += 2; why = 'Last week felt easy, so this week steps up a little more.'; }
    else { L += 1; why = 'Good work last week. One step up.'; }
  }
  L = clamp(L, 1, 12);
  if (isDeload(w, total)) return { L: Math.max(1, L - 2), why: 'Lighter week, so your body can catch up and get stronger.' };
  return { L, why };
}

function runPace() {
  const runs = T.sims.flatMap(s => s.splits.filter(x => x.kind === 'run').map(x => x.sec));
  if (!runs.length) return null;
  const recent = runs.slice(-8);
  return recent.reduce((a, b) => a + b, 0) / recent.length;
}

function sessionsFor(w) {
  const sh = shape(), { total } = sh, ph = phase(w, total), { L } = level(w, total), de = isDeload(w, total);
  const pace = runPace(), paceLine = pace ? `Goal pace: about ${mmss(pace)} per km (from your race sims).` : 'Goal pace: what you could hold for all 8 km. Your first race sim will set this.';
  const out = [];
  for (const kind of KINDS[T.days]) {
    if (kind === 'run') {
      if (ph === 'Race week') out.push({ key: kind, icon: 'run', title: 'Shakeout run', sub: '20 min easy', lines: ['20 minutes easy, then 4 × 20 s quick strides.', 'Stay fresh. The work is done.'] });
      else if (ph === 'Base') out.push({ key: kind, icon: 'run', title: 'Tempo run', sub: `${10 + L * 2} min steady`, lines: [`10 min easy warm-up.`, `${10 + L * 2} min steady: comfortably hard, talking in short sentences.`, `10 min easy, then 4 × 20 s strides.`, paceLine],
        timer: [{ label: 'Warm-up jog', kind: 'rest', target: 600 }, { label: `Steady run · ${10 + L * 2} min`, kind: 'run', target: (10 + L * 2) * 60 }, { label: 'Cool-down jog', kind: 'rest', target: 600 }] });
      else {
        const reps = ph === 'Sharpen' ? 5 : clamp(3 + Math.floor(L / 2), 3, de ? 4 : 8);
        out.push({ key: kind, icon: 'run', title: '1 km repeats', sub: `${reps} × 1 km`, lines: ['10 min easy warm-up.', `${reps} × 1 km at goal race pace, 90 s easy jog between.`, '10 min easy cool-down.', paceLine],
          timer: Array.from({ length: reps }, (_, i) => [{ label: `1 km · rep ${i + 1}`, kind: 'run' }, ...(i < reps - 1 ? [{ label: 'Easy jog', kind: 'rest', target: 90 }] : [])]).flat() });
      }
    }
    if (kind === 'stations') {
      const pairs = [[0, 7], [1, 6], [2, 5], [4, 3]], pair = pairs[w % 4].map(i => STATIONS[i]);
      const frac = clamp(0.35 + L * 0.05, 0.35, 0.8) * (de ? 0.7 : 1), rounds = ph === 'Base' ? 3 : 4;
      const strength = { Base: 'Strength: back squat 4 × 6, Romanian deadlift 3 × 8, push press 3 × 8.', Build: 'Strength: front squat 4 × 5, deadlift 3 × 5, pull-ups 3 × as many as you can.',
        Sharpen: 'Strength: 3 × 5 squats, lighter and fast.', 'Race week': 'Skip heavy lifting. 10 min mobility instead.' }[ph];
      if (ph === 'Race week') { out.push({ key: kind, icon: 'station', title: 'Light stations', sub: 'stay sharp', lines: ['2 rounds: 250 m row + 15 wall balls, easy pace.', strength] }); continue; }
      if (T.partner && T.kyleStations) {
        const f2 = Math.min(0.9, frac + 0.15);
        out.push({ key: kind, icon: 'station', title: `${pair[0].name} + ${pair[1].name}`, sub: `with ${KYLE} · ${rounds} rounds each`, kyle: true,
          lines: [`I go, you go: you work while ${KYLE} catches ${KHIS} breath, then swap. That rest is built in, so push the pace.`,
            ...pair.map(s => `${rounds} rounds each: ${amt(s, f2)} ${s.name}${wt(s) ? ` (race weight ${wt(s)})` : ''}.${s.sub ? ' ' + s.sub : ''}`),
            'Rest 90 s after you have both done a round.', strength],
          timer: Array.from({ length: rounds }, (_, i) => [
            ...pair.flatMap(s => [{ label: `You · ${s.name} · ${amt(s, f2)}`, kind: 'station' }, { label: `${KLABEL} · ${s.name} · ${amt(s, f2)}`, kind: 'rest' }]),
            ...(i < rounds - 1 ? [{ label: 'Rest', kind: 'rest', target: 90 }] : [])]).flat() });
        continue;
      }
      out.push({ key: kind, icon: 'station', title: `${pair[0].name} + ${pair[1].name}`, sub: `${rounds} rounds + strength`,
        lines: [...pair.map(s => `${rounds} rounds: ${amt(s, frac)} ${s.name}${wt(s) ? ` (race weight ${wt(s)})` : ''}.${s.sub ? ' ' + s.sub : ''}`), 'Rest 90 s between rounds.', strength],
        timer: Array.from({ length: rounds }, (_, i) => [
          { label: `${pair[0].name} · ${amt(pair[0], frac)}`, kind: 'station' }, { label: `${pair[1].name} · ${amt(pair[1], frac)}`, kind: 'station' },
          ...(i < rounds - 1 ? [{ label: 'Rest', kind: 'rest', target: 90 }] : [])]).flat() });
    }
    if (kind === 'combo') {
      if (ph === 'Race week') { out.push({ key: kind, icon: 'flag', title: 'Race day', sub: fmt(sh.race, { weekday: 'short', month: 'short', day: 'numeric' }), lines: [`This is the summit. You and ${KYLE}, every kilometre together.`, 'Run your own race, split each station the way you practised, and enjoy it.'], race: true, kyle: T.partner }); continue; }
      if (ph === 'Sharpen') {
        const full = w === total - 3;
        out.push({ key: kind, icon: 'flag', title: full ? 'Full race simulation' : 'Half race simulation', sub: full ? '8 runs + 8 stations' : '4 runs + 4 stations',
          lines: [full ? 'The whole race: 8 × 1 km runs, each followed by a station, in race order.' : 'Half the race: 4 × 1 km runs, each followed by a station.', 'Use the timer and tap Done after every piece, then save it as a race sim.', T.partner ? `Do this one with ${KYLE} on ${kDay()} and practise your station splits.` : 'Practise your station split with your partner if you can.'],
          timer: simSegments(full ? 'full' : 'half'), sim: full ? 'full' : 'half', kyle: T.partner });
        continue;
      }
      const rounds = ph === 'Base' ? clamp(2 + Math.floor(L / 3), 2, 4) : clamp(3 + Math.floor(L / 3), 3, de ? 3 : 6);
      const st = Array.from({ length: rounds }, (_, i) => STATIONS[(w * 2 + i) % 8]);
      if (T.partner) {
        out.push({ key: kind, icon: 'flag', title: `Run + stations with ${KYLE}`, sub: `${rounds} rounds · race style`, kyle: true,
          lines: [`${rounds} rounds, just like race day: run 1 km side by side with ${KYLE}, then share the full station between you.`,
            ...st.map((s, i) => `Round ${i + 1}: 1 km run together → ${s.unit === 'reps' ? s.dist + ' reps' : s.dist.toLocaleString() + ' m'} ${s.name}${wt(s) ? ` @ ${wt(s)}` : ''}, swap ${s.swap}`),
            'Run together at whoever\'s pace is slower that day. In Doubles you have to cross every line together.',
            'Try different swap patterns and keep the one that feels fastest. That becomes your race plan.'],
          timer: st.flatMap(s => [{ label: `Run 1 km with ${KYLE}`, kind: 'run' }, { label: `${s.name} · ${s.unit === 'reps' ? s.dist + ' reps' : s.dist.toLocaleString() + ' m'} with ${KYLE}`, kind: 'station', w: `swap ${s.swap}` }]) });
        continue;
      }
      out.push({ key: kind, icon: 'flag', title: 'Run + stations', sub: `${rounds} rounds`,
        lines: [`${rounds} rounds of 1 km run, straight into a station at half race volume:`, ...st.map((s, i) => `Round ${i + 1}: 1 km run → ${amt(s, 0.5)} ${s.name}${wt(s) ? ` @ ${wt(s)}` : ''}`),
          'This teaches your legs to run tired, which is the whole game in HYROX.', 'Doubles: in the race you split station work, so here do it all yourself. You\'ll be strong either way.'],
        timer: st.flatMap(s => [{ label: 'Run 1 km', kind: 'run' }, { label: `${s.name} · ${amt(s, 0.5)}`, kind: 'station' }]) });
    }
    if (kind === 'hike') {
      const range = { Base: [500, 1300], Build: [1200, 2800], Sharpen: [600, 1500], 'Race week': [0, 400] }[ph];
      let cands = window.HIKES.filter(h => h.gain >= range[0] && h.gain <= range[1] && TP.inSeasonNow(h) && h.mi <= 60 && (ph === 'Race week' || TP.ftPerMi(h) >= 150)).sort((a, b) => a.mi - b.mi);
      const fresh = cands.filter(h => !store.walked[h.id]); if (fresh.length) cands = fresh;
      const h = cands.length ? cands[(w * 3) % Math.min(cands.length, 8)] : null;
      out.push({ key: kind, icon: 'hike', title: ph === 'Race week' ? 'Easy walk' : 'Hill hike', sub: h ? h.name : 'any steep trail', hikeId: h && h.id,
        lines: [h ? `Suggested: ${h.name}: ${h.rt} mi round trip, ${h.gain.toLocaleString()} ft of climbing, ${TP.away(h)} mi away.` : 'Pick any steep trail from the Trails tab.',
          ph === 'Race week' ? 'Short and easy. Just loosen up.' : 'Hills build the same legs as sled pushes and lunges. Go steady and push the climbs.',
          'Rainy day? 45–60 min walking on a steep treadmill (12–15% incline) counts too.',
          'Marking any trail with 300+ ft of climbing “Walked it” checks this off.'] });
    }
    if (kind === 'easy') out.push({ key: kind, icon: 'run', title: 'Easy run', sub: `${25 + L * 2} min`, lines: [`${25 + L * 2} minutes easy, at a pace where you could chat the whole time.`] });
  }
  return out;
}
function simSegments(kind) {
  const list = kind === 'full' ? STATIONS : [STATIONS[0], STATIONS[1], STATIONS[4], STATIONS[7]];
  return list.flatMap((s, i) => [{ label: `Run ${i + 1} · 1 km`, kind: 'run' }, { label: `${s.name} · ${s.unit === 'reps' ? s.dist + ' reps' : s.dist.toLocaleString() + ' m'}`, kind: 'station', w: wt(s) }]);
}

// ---------- rendering ----------
let sub = 'week';
const SUBS = [['week', 'This week'], ['timer', 'Timer'], ['sims', 'Race sims'], ['stamps', 'Stamps']];
function render() {
  $('#trainTabs').innerHTML = SUBS.map(([k, l]) => `<button class="stab${k === sub ? ' on' : ''}" data-sub="${k}">${l}</button>`).join('');
  const sh = shape();
  $('#trainSub').textContent = sh ? `${Math.max(0, Math.ceil((sh.race - noon(new Date())) / DAY))} days to race day · ${DIVS[T.division].name}` : 'HYROX training';
  const body = $('#trainBody');
  if (sub === 'stamps') { body.innerHTML = stampsHTML(); return; }
  if (sub === 'timer') { body.innerHTML = timerMenuHTML(); return; }
  if (sub === 'sims') { body.innerHTML = simsHTML(); return; }
  body.innerHTML = sh && !editing ? weekHTML(sh) : setupHTML();
  surprise();
}
TP.renderTrain = render;
function surprise() {
  if (!PERSONAL || store.surprised || TP.touring || T.timer || $('#surprise')) return;
  const el = document.createElement('div'); el.id = 'surprise';
  el.innerHTML = `<div class="sp-card">
      ${Array.from({ length: 14 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 5) * 0.35}s;--c:${['#c5652d', '#f2b45f', '#2f4a3a'][i % 3]}"></i>`).join('')}
      <div class="gr">Greetings from Kyle</div>
      <div class="sp-big">Surprise!</div>
      <div class="sp-line">I will do HYROX with you!</div>
      <p>I'm your Doubles partner. ${DAYS[T.kyleDay]}s are our training day. They're already in your plan, and you can change the day in plan settings.</p>
      <div class="sp-sig">— Kyle ♥</div>
      <button class="plank right" id="spGo">Let's do this</button>
    </div>`;
  $('#app').appendChild(el);
  TP.setCameraActive(false);   // hold the camera still behind the card
  el.querySelector('#spGo').onclick = () => { store.surprised = true; TP.save(); el.remove(); TP.show('train'); };
}
TP.surprise = surprise;
TP._train = { shape, level, sessionsFor, weekResult };
$('#trainTabs').onclick = e => { const b = e.target.closest('[data-sub]'); if (b) { sub = b.dataset.sub; editing = false; render(); $('#v-train').scrollTop = 0; } };

let editing = false;
function setupHTML() {
  const minD = iso(new Date(Date.now() + 21 * DAY));
  const d = T.raceDate || '2027-03-20';
  return `<div class="tsetup">
    <h2>Pick your summit</h2>
    <p>When's your March doubles race? The plan climbs week by week from now to race day, and adjusts to how your training actually goes.</p>
    <label class="fl">Race date<input type="date" id="tDate" min="${minD}" value="${d}"></label>
    <div class="fl">Division</div>
    <div class="chips">${Object.entries(DIVS).map(([k, v]) => `<button class="tagc${T.division === k ? ' on' : ''}" data-div="${k}">${v.name}</button>`).join('')}</div>
    <div class="fl">Training days a week</div>
    <div class="chips">${[3, 4, 5].map(n => `<button class="tagc${T.days === n ? ' on' : ''}" data-days="${n}">${n} days</button>`).join('')}</div>
    <div class="kset">
      <button class="tog${T.partner ? ' on' : ''}" id="tPartner"><span class="box"></span><span>Training with ${KYLE}<small>Your race-style run + stations session is done together.</small></span></button>
      ${T.partner ? `<div class="fl">${KLABEL} day</div>
      <div class="chips">${DAYS.map((d, i) => [d, i]).slice(1).concat([[DAYS[0], 0]]).map(([d, i]) => `<button class="tagc day${T.kyleDay === i ? ' on' : ''}" data-kday="${i}">${d.slice(0, 3)}</button>`).join('')}</div>
      <button class="tog${T.kyleStations ? ' on' : ''}" id="tKStations"><span class="box"></span><span>Stations day with ${KYLE} too<small>Turns the stations day into "I go, you go" partner rounds.</small></span></button>` : ''}
    </div>
    <button id="tGo" class="plank right">${T.raceDate ? 'Save changes' : 'Build my plan'}</button>
    ${T.raceDate ? `<button id="tReset" class="link danger">start the plan over</button>` : ''}
    <p class="fine2">Not sure of the date yet? Pick a rough one. You can change it any time.</p>
  </div>`;
}

const ICON = {
  run: '<path d="M14 4a2 2 0 1 0 0 .1M9 21l3-6 3 2v5M12 15l-2-5 4-2 3 3 3 1M7 11l3-1"/>',
  station: '<path d="M4 12h16M6 8v8M3 10v4M18 8v8M21 10v4"/>',
  flag: '<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>',
  hike: '<path d="M2 20l6-9 4 5 3-4 7 8z"/>',
};
function mapSVG(sh) {
  const P = [[30, 152], [300, 140], [80, 112], [272, 100], [150, 70], [214, 50], [180, 20]];
  const segs = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])), len = segs.reduce((a, b) => a + b, 0);
  const at = f => { let d = f * len; for (let i = 0; i < segs.length; i++) { if (d <= segs[i] || i === segs.length - 1) { const t = Math.min(1, d / segs[i]); return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t]; } d -= segs[i]; } };
  let dots = '';
  for (let w = 0; w < sh.total; w++) {
    const [x, y] = at(sh.total === 1 ? 1 : w / (sh.total - 1));
    const r = weekResult(w), past = w < sh.now, cur = w === sh.now;
    const cls = cur ? 'cur' : past ? (r.done / r.n >= 0.5 ? 'ok' : 'miss') : 'fut';
    if (w < sh.total - 1) dots += `<circle class="wk ${cls}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${cur ? 7 : 4.5}"/>`;
  }
  return `<svg class="tmap" viewBox="0 0 340 170">
    <path class="mtn" d="M-10 170 L70 95 L110 75 L135 82 L180 10 L225 50 L250 42 L350 170Z"/>
    <path class="snow" d="M180 12 L196 36 L188 32 L180 42 L171 31 L164 34Z"/>
    <polyline class="trail" points="${P.map(p => p.join(',')).join(' ')}"/>
    ${dots}
    <path class="flagp" d="M180 20 V2 M180 2 h14 l-4 4 4 4 h-14"/>
    <text x="200" y="14" class="flagt">Race day · ${fmt(sh.race)}</text>
    <text x="44" y="166" class="startt">Start · ${fmt(sh.start)}</text>
  </svg>`;
}
function weekHTML(sh) {
  const w = sh.now, ph = phase(w, sh.total), lv = level(w, sh.total), list = sessionsFor(w), log = T.log[w] || {};
  const done = list.filter(s => log[s.key] && log[s.key].done).length;
  const wkStart = new Date(sh.start.getTime() + w * 7 * DAY);
  const EFF = { 1: 'felt easy', 2: 'just right', 3: 'felt hard' };
  list.sort((a, b) => (b.kyle ? 1 : 0) - (a.kyle ? 1 : 0));
  const kyleToday = isKyleDay() && list.some(s => s.kyle && !(log[s.key] && log[s.key].done));
  return `${mapSVG(sh)}
    <div class="wkhead">
      <div class="plank">Week ${w + 1} of ${sh.total} · ${ph}${isDeload(w, sh.total) ? ' (easy week)' : ''}</div>
      <div class="wkdates">${fmt(wkStart)} – ${fmt(new Date(wkStart.getTime() + 6 * DAY))} · ${done} of ${list.length} done</div>
      <p class="why">${esc(lv.why)}</p>
      ${kyleToday ? `<div class="kday">Today's a ${KDAYNAME} day ♥</div>` : ''}
    </div>
    <div class="sessions">${list.map(s => {
      const L = log[s.key];
      return `<button class="ssign${L && L.done ? ' done' : ''}${s.race ? ' race' : ''}${s.kyle ? ' kyle' : ''}" data-s="${s.key}">
        ${s.kyle && !s.race ? `<span class="ktag">${kDay()}s with ${KYLE}</span>` : ''}
        <svg viewBox="0 0 24 24">${ICON[s.icon]}</svg>
        <span class="st1">${esc(s.title)}</span><span class="st2">${esc(s.sub)}</span>
        ${L && L.done ? `<span class="stamp2${justLogged === s.key ? ' slam' : ''}">✓ ${EFF[L.effort] || 'done'}</span>` : ''}
      </button>`;
    }).join('')}</div>
    <p class="any">${list.some(s => s.kyle && !s.race) ? `${KLABEL} sessions are on ${kDay()}s. Do the rest any day you like.` : 'Do them in any order this week.'}</p>
    <button class="link setlink" id="tEdit">plan settings</button><button class="link setlink" id="tTour">how this app works</button>`;
}

// session sheet
function openSession(key) {
  const sh = shape(), w = sh.now, s = sessionsFor(w).find(x => x.key === key), L = (T.log[w] || {})[key];
  const hike = s.hikeId && TP.byId.get(s.hikeId);
  $('#sessSheet').innerHTML = `
    <div class="sheet-h"><span>${esc(s.title)}</span><button class="x" data-close>×</button></div>
    <ol class="steps">${s.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ol>
    ${hike ? `<button class="tagc on" data-hike="${hike.id}">See ${esc(hike.name)} ›</button>` : ''}
    ${s.timer ? `<button class="plank right tbtn" data-timer="${key}">Start the timer</button>` : ''}
    <div class="feel"><div class="fl">${L && L.done ? 'Done! How did it feel?' : 'Finished? How did it feel?'}</div>
      <div class="chips">${[[1, 'Easy'], [2, 'Just right'], [3, 'Hard']].map(([v, l]) => `<button class="tagc${L && L.done && L.effort === v ? ' on' : ''}" data-eff="${v}">${l}</button>`).join('')}</div>
      ${L && L.done ? '<button class="link" data-undo>mark not done</button>' : ''}
      <p class="fine2">Your answers shape next week's plan.</p></div>`;
  $('#sessSheet').dataset.key = key;
  $('#sessSheet').classList.remove('hidden');
}
let justLogged = null;
function logSession(key, effort, extra) {
  const w = shape().now;
  T.log[w] = T.log[w] || {};
  T.log[w][key] = Object.assign({ done: true, effort, date: iso(new Date()) }, extra || {});
  // stamp the session; two soft bells when it finishes the week
  const all = sessionsFor(w), allDone = all.every(s => T.log[w][s.key] && T.log[w][s.key].done);
  TP.feel('stamp', 22); if (allDone) setTimeout(() => TP.sfx('chime'), 260);
  justLogged = key;
  TP.changed();
}
$('#sessSheet').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const key = $('#sessSheet').dataset.key;
  if (b.dataset.close !== undefined) $('#sessSheet').classList.add('hidden');
  else if (b.dataset.eff) { logSession(key, +b.dataset.eff); $('#sessSheet').classList.add('hidden'); }
  else if (b.dataset.undo !== undefined) { delete (T.log[shape().now] || {})[key]; TP.changed(); $('#sessSheet').classList.add('hidden'); }
  else if (b.dataset.hike) TP.openDetail(TP.byId.get(b.dataset.hike));
  else if (b.dataset.timer) { const s = sessionsFor(shape().now).find(x => x.key === key); $('#sessSheet').classList.add('hidden'); startTimer(s.timer, { title: s.title, session: key, sim: s.sim }); }
});

// a walked trail counts as this week's hike
TP.onHikeWalked = h => {
  const sh = shape(); if (!sh || !KINDS[T.days].includes('hike') || h.gain < 300) return;
  const L = (T.log[sh.now] || {}).hike;
  if (L && L.done) return;
  logSession('hike', 2, { hikeId: h.id });
  TP.toast && TP.toast(`Counted as this week's hike ✓`);
};

$('#trainBody').addEventListener('click', e => {
  const b = e.target.closest('button,[data-id]'); if (!b) return;
  if (b.dataset.s) return openSession(b.dataset.s);
  if (b.id === 'tEdit') { editing = true; return render(); }
  if (b.id === 'tTour') return TP.startTour();
  if (b.id === 'tPartner') { T.partner = !T.partner; TP.save(); return render(); }
  if (b.id === 'tKStations') { T.kyleStations = !T.kyleStations; TP.save(); return render(); }
  if (b.dataset.kday) { T.kyleDay = +b.dataset.kday; TP.save(); return render(); }
  if (b.dataset.div) { T.division = b.dataset.div; TP.save(); return render(); }
  if (b.dataset.days) { T.days = +b.dataset.days; TP.save(); return render(); }
  if (b.id === 'tGo') {
    const v = $('#tDate').value; if (!v) return;
    T.raceDate = v; if (!T.start) T.start = iso(monday(new Date()));
    editing = false; TP.changed(); return;
  }
  if (b.id === 'tReset') { if (confirm('Start the plan over? This clears checked-off sessions (race sims and stamps stay).')) { T.log = {}; T.start = iso(monday(new Date())); editing = false; TP.changed(); } return; }
  if (b.dataset.tsess) { const s = sessionsFor(shape().now).find(x => x.key === b.dataset.tsess); return startTimer(s.timer, { title: s.title, session: s.key, sim: s.sim }); }
  if (b.dataset.tsim) return startTimer(simSegments(b.dataset.tsim), { title: b.dataset.tsim === 'full' ? 'Full race simulation' : 'Half race simulation', sim: b.dataset.tsim });
  if (b.dataset.tcombo) { const n = +b.dataset.tcombo; return startTimer(Array.from({ length: n }, (_, i) => [{ label: 'Run 1 km', kind: 'run' }, { label: `${STATIONS[i % 8].name} · ${amt(STATIONS[i % 8], 0.5)}`, kind: 'station', w: wt(STATIONS[i % 8]) }]).flat(), { title: `Run + stations · ${n} rounds` }); }
  if (b.dataset.simx) { const s = T.sims[+b.dataset.simx]; s.open = !s.open; return render(); }
  if (b.dataset.simdel) { if (confirm('Delete this race sim?')) { T.sims.splice(+b.dataset.simdel, 1); TP.changed(); } return; }
  if (b.dataset.id) TP.openDetail(TP.byId.get(b.dataset.id));
});

// ---------- timer ----------
function timerMenuHTML() {
  const sh = shape(), list = sh ? sessionsFor(sh.now).filter(s => s.timer) : [];
  return `<div class="tmenu">
    ${list.length ? `<h3 class="area"><span>This week's sessions</span></h3>${list.map(s => `<button class="trow" data-tsess="${s.key}"><i class="ticon"><svg viewBox="0 0 24 24">${ICON[s.icon]}</svg></i><span class="tn">${esc(s.title)}</span><span class="tm">${s.timer.length} pieces · tap Done after each</span><span class="ta">›</span></button>`).join('')}` : ''}
    <h3 class="area"><span>Race simulations</span></h3>
    <button class="trow" data-tsim="full"><i class="ticon"><svg viewBox="0 0 24 24">${ICON.flag}</svg></i><span class="tn">Full race sim</span><span class="tm">8 × 1 km + all 8 stations</span><span class="ta">›</span></button>
    <button class="trow" data-tsim="half"><i class="ticon"><svg viewBox="0 0 24 24">${ICON.flag}</svg></i><span class="tn">Half race sim</span><span class="tm">4 × 1 km + SkiErg, Sled Push, Row, Wall Balls</span><span class="ta">›</span></button>
    <h3 class="area"><span>Run + stations</span></h3>
    <div class="chips pad">${[2, 3, 4, 6].map(n => `<button class="tagc" data-tcombo="${n}">${n} rounds</button>`).join('')}</div>
    <p class="fine2 pad">The timer keeps your screen awake. Tap the big button as you finish each piece to record your split. Rests count down with three beeps, then a double beep to go.</p>
  </div>`;
}

let wake = null, tick = null, actx = null;
// sound: needs a tap to unlock, so it's set up when the timer starts
function audioOn() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // play even with the iPhone's silent switch on
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch (_) {}
}
function beep(freq = 880, ms = 140, n = 1) {
  if (T.sound && actx) for (let i = 0; i < n; i++) {
    const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + i * (ms + 90) / 1000;
    o.type = 'triangle'; o.frequency.value = freq; o.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000);
    o.start(t0); o.stop(t0 + ms / 1000 + 0.05);
  }
}
const buzz = p => { try { T.sound && navigator.vibrate && navigator.vibrate(p); } catch (_) {} };
async function keepAwake(on) {
  try { if (on && 'wakeLock' in navigator && !wake) wake = await navigator.wakeLock.request('screen'); if (!on && wake) { await wake.release(); wake = null; } } catch (_) {}
}
function startTimer(segments, meta) {
  audioOn();
  T.timer = { segments, meta, idx: 0, t0: Date.now(), segT0: Date.now(), paused: null, pausedTotal: 0, splits: [] };
  TP.save(); showTimer();
}
const now = () => { const t = T.timer; return (t.paused || Date.now()) - t.pausedTotal; };
function showTimer() {
  const t = T.timer; if (!t) return;
  TP.setCameraActive(false);
  $('#timer').classList.remove('hidden'); keepAwake(true);
  paintTimer(); clearInterval(tick); tick = setInterval(paintTimer, 250);
}
function paintTimer() {
  const t = T.timer, el = $('#timer'); if (!t) return;
  if (t.idx >= t.segments.length) return paintDone();
  const seg = t.segments[t.idx], next = t.segments[t.idx + 1];
  const total = (now() - t.t0) / 1000, segS = (now() - t.segT0) / 1000;
  const over = seg.target && segS >= seg.target;
  // countdown beeps: 3, 2, 1, then a long double beep (and a buzz where the phone supports it)
  if (seg.target && !t.paused) {
    const left = Math.ceil(seg.target - segS), key = t.idx + ':' + left;
    if (left <= 3 && left >= 1 && t.beeped !== key) { t.beeped = key; beep(660, 110); }
    if (left <= 0 && t.beeped !== t.idx + ':go') { t.beeped = t.idx + ':go'; beep(990, 260, 2); buzz([250, 100, 250]); }
  }
  if (!el.dataset.idx || +el.dataset.idx !== t.idx || el.dataset.mode !== 'run') {
    el.dataset.idx = t.idx; el.dataset.mode = 'run';
    el.innerHTML = `
      <div class="tt-top"><span>${esc(t.meta.title)}</span><span>${t.idx + 1} / ${t.segments.length}</span></div>
      <div class="tt-total" id="ttTotal"></div>
      <div class="tt-seg plank ${seg.kind}">${esc(seg.label)}${seg.w ? `<small>${esc(seg.w)}</small>` : ''}</div>
      <div class="tt-segt" id="ttSeg"></div>
      <div class="tt-next">${next ? 'Next: ' + esc(next.label) : 'Last one!'}</div>
      <div class="tt-prog">${t.segments.map((x, i) => `<i class="${x.kind}${i < t.idx ? ' d' : i === t.idx ? ' c' : ''}"></i>`).join('')}</div>
      <button class="tt-done" id="ttDone">${seg.kind === 'rest' ? 'Go ›' : 'Done ✓'}</button>
      <div class="tt-row"><button id="ttPause">${t.paused ? 'Resume' : 'Pause'}</button><button id="ttSound">${T.sound ? 'Sound on' : 'Sound off'}</button><button id="ttEnd">End</button></div>`;
  }
  $('#ttTotal').textContent = mmss(total);
  $('#ttSeg').textContent = seg.target ? (over ? `${mmss(segS)} · time's up` : `${mmss(seg.target - segS)} left`) : mmss(segS);
  $('#ttSeg').classList.toggle('over', !!over);
}
function paintDone() {
  const t = T.timer, el = $('#timer'); el.dataset.mode = 'done'; el.dataset.idx = '';
  clearInterval(tick); keepAwake(false);
  const total = t.splits.reduce((a, s) => a + s.sec, 0);
  el.innerHTML = `
    <div class="tt-top"><span>${esc(t.meta.title)}</span><span>finished</span></div>
    <div class="tt-total">${mmss(total)}</div>
    <div class="tt-splits">${t.splits.filter(s => s.kind !== 'rest').map(s => `<div><span>${esc(s.label)}</span><b>${mmss(s.sec)}</b></div>`).join('')}</div>
    ${t.meta.sim ? `<button class="tt-done small" id="ttSave">Save as race sim</button>` : ''}
    ${t.meta.session ? `<div class="tt-feel">How did it feel?<div>${[[1, 'Easy'], [2, 'Just right'], [3, 'Hard']].map(([v, l]) => `<button data-feel="${v}">${l}</button>`).join('')}</div></div>` : ''}
    <div class="tt-row"><button id="ttClose">Close</button></div>`;
}
$('#timer').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !T.timer) return;
  const t = T.timer;
  if (b.id === 'ttDone') {
    const seg = t.segments[t.idx], n = now();
    if (n - t.segT0 < 1500) return; // ignore an accidental double tap
    t.splits.push({ label: seg.label, kind: seg.kind, sec: (n - t.segT0) / 1000 });
    t.idx++; t.segT0 = n; TP.save(); audioOn(); beep(t.idx >= t.segments.length ? 1170 : 780, 90); buzz(40); paintTimer();
  } else if (b.id === 'ttPause') {
    if (t.paused) { t.pausedTotal += Date.now() - t.paused; t.paused = null; } else t.paused = Date.now();
    TP.save(); $('#timer').dataset.idx = ''; paintTimer();
  } else if (b.id === 'ttSound') {
    T.sound = !T.sound; TP.save(); audioOn(); b.textContent = T.sound ? 'Sound on' : 'Sound off'; beep(880, 90);
  } else if (b.id === 'ttEnd') {
    if (t.splits.length && confirm('End now? Your splits so far are kept.')) { t.segments = t.segments.slice(0, t.idx); paintDone(); }
    else if (!t.splits.length) closeTimer();
  } else if (b.id === 'ttSave') {
    T.sims.push({ date: iso(new Date()), kind: t.meta.sim, splits: t.splits.filter(s => s.kind !== 'rest'), total: t.splits.reduce((a, s) => a + s.sec, 0) });
    b.textContent = 'Saved ✓'; b.disabled = true; TP.save();
  } else if (b.dataset.feel) {
    logSession(t.meta.session, +b.dataset.feel);
    b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  } else if (b.id === 'ttClose') closeTimer();
});
function closeTimer() {
  clearInterval(tick); keepAwake(false); T.timer = null; TP.save();
  $('#timer').classList.add('hidden'); render();
  TP.setCameraActive(TP.view === 'camera');
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && T.timer && T.timer.idx < T.timer.segments.length) { wake = null; keepAwake(true); } });

// ---------- race sims ----------
function simsHTML() {
  if (!T.sims.length) return `<div class="tmenu"><p class="empty">No race sims yet. Run one with the timer and save it. Your splits show up here so you can watch them drop.</p>
    <button class="trow" data-tsim="half"><i class="ticon"><svg viewBox="0 0 24 24">${ICON.flag}</svg></i><span class="tn">Start a half race sim</span><span class="tm">4 × 1 km + 4 stations</span><span class="ta">›</span></button>
    <button class="trow" data-tsim="full"><i class="ticon"><svg viewBox="0 0 24 24">${ICON.flag}</svg></i><span class="tn">Start a full race sim</span><span class="tm">8 × 1 km + 8 stations</span><span class="ta">›</span></button></div>`;
  const best = {};
  T.sims.forEach(s => { if (!best[s.kind] || s.total < best[s.kind].total) best[s.kind] = s; });
  const pace = runPace();
  let html = `<div class="simstats">
    ${best.full ? `<div><dt>Best full sim</dt><dd>${mmss(best.full.total)}</dd></div>` : ''}
    ${best.half ? `<div><dt>Best half sim</dt><dd>${mmss(best.half.total)}</dd></div>` : ''}
    ${pace ? `<div><dt>Avg 1 km run</dt><dd>${mmss(pace)}</dd></div>` : ''}</div>`;
  html += T.sims.map((s, i) => ({ s, i })).reverse().map(({ s, i }) => {
    const b = best[s.kind], isBest = b === s;
    return `<div class="simcard">
      <button class="simh" data-simx="${i}"><span><b>${s.kind === 'full' ? 'Full' : 'Half'} sim</b> · ${fmt(parse(s.date))}${isBest ? ' <em>best</em>' : ''}</span><span class="simt">${mmss(s.total)}</span></button>
      ${s.open ? `<div class="tt-splits light">${s.splits.map((x, j) => {
        const bx = b && b.splits[j], d = bx && !isBest ? x.sec - bx.sec : 0;
        return `<div><span>${esc(x.label)}</span><b>${mmss(x.sec)}${d ? ` <i class="${d < 0 ? 'up' : 'down'}">${d < 0 ? '−' : '+'}${mmss(Math.abs(d))}</i>` : ''}</b></div>`;
      }).join('')}</div><button class="link danger" data-simdel="${i}">delete</button>` : ''}
    </div>`;
  }).join('');
  return `<div class="tmenu">${html}</div>`;
}

// ---------- stamps: a trail passport with a slot for every trail ----------
const INK = ['#2f4a3a', '#7a2f1c', '#22427a', '#5a3a22', '#6b4f2a', '#3d5a6a'];
const rotOf = id => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0; return ((h % 9) - 4) * 2.2; };
// a round postmark: the trail's scene in the middle, its name around the ring, the date underneath
function postmark(h, date) {
  const ink = INK[h.area % INK.length], cid = 'pm' + h.id.replace(/[^a-z0-9]/gi, '');
  const art = TP.trailArt(h, { plain: true }).replace('<svg class="tscene"', '<svg x="22" y="22" width="56" height="56"');
  const name = h.name.replace(/ (via|at|loop|trail)\b.*$/i, '').toUpperCase(), fs = Math.min(8.4, 112 / (name.length * .92));
  return `<svg viewBox="0 0 100 100" class="pmk"><defs><clipPath id="${cid}c"><circle cx="50" cy="50" r="27"/></clipPath>
      <path id="${cid}t" d="M50 50 m-38 0 a38 38 0 1 1 76 0"/><path id="${cid}b" d="M50 50 m-40.5 0 a40.5 40.5 0 0 0 81 0"/></defs>
    <circle cx="50" cy="50" r="47" fill="#fbf7ec"/>
    <g clip-path="url(#${cid}c)">${art}</g>
    <circle cx="50" cy="50" r="27.5" fill="none" stroke="${ink}" stroke-width="1.4"/>
    <circle cx="50" cy="50" r="46" fill="none" stroke="${ink}" stroke-width="2.4"/><circle cx="50" cy="50" r="31" fill="none" stroke="${ink}" stroke-width=".8"/>
    <text fill="${ink}" font-size="${fs}" letter-spacing="1" style="font-family:var(--slab);font-weight:700"><textPath href="#${cid}t" startOffset="50%" text-anchor="middle">${esc(name)}</textPath></text>
    <text fill="${ink}" font-size="7" letter-spacing="1" style="font-family:var(--slab);font-weight:700"><textPath href="#${cid}b" startOffset="50%" text-anchor="middle">★ ${esc(date || '')} ★</textPath></text>
  </svg>`;
}
// how high all that climbing is, in things she knows
function climbLike(ft) {
  if (!ft) return 'Every stamp adds to the climb.';
  const hood = 11249;
  if (ft >= hood) return `That's ${(ft / hood).toFixed(1)} × Mt Hood, bottom to top.`;
  if (ft >= 4000) return `That's ${Math.round(ft / hood * 100)}% of the way up Mt Hood.`;
  const refs = [[1454, 'the Empire State Building', 'Empire State Buildings'], [1073, 'Council Crest', 'Council Crests'], [620, 'Multnomah Falls', 'Multnomah Falls']];
  const ref = refs.find(([h]) => ft >= h);
  if (!ref) return `That's ${Math.round(ft / 620 * 100)}% of the way up Multnomah Falls.`;
  const x = ft / ref[0];
  return x < 1.15 ? `That's as high as ${ref[1]}.` : `That's ${x.toFixed(1)} ${ref[2]} stacked up.`;
}
function stampsHTML() {
  const H = window.HIKES;
  const walked = H.filter(h => store.walked[h.id]);
  const someday = Object.keys(store.someday).map(id => TP.byId.get(id)).filter(h => h && !store.walked[h.id]);
  const miles = walked.reduce((a, h) => a + h.rt, 0), feet = walked.reduce((a, h) => a + h.gain, 0);
  let html = `<div class="pp-cover">
      <div class="pp-t">Trail Passport</div>
      <div class="pp-nums"><div><b>${walked.length}</b><span>of ${H.length} stamped</span></div><div><b>${miles < 10 ? miles.toFixed(1) : Math.round(miles)}</b><span>miles walked</span></div><div><b>${feet.toLocaleString()}</b><span>feet climbed</span></div></div>
      <p class="pp-like">${climbLike(feet)}</p>
    </div>`;
  if (someday.length) html += `<h3 class="area"><span>Someday</span><em>${someday.length}</em></h3>
    <div class="pp-some">${someday.map((h, i) => `<button class="pp-pc" data-id="${h.id}" style="--r:${i % 2 ? 1.6 : -1.4}deg"><span class="pp-pic">${TP.trailArt(h, { plain: true })}</span><span class="pp-n">${esc(h.name)}</span></button>`).join('')}</div>`;
  else html += `<p class="pp-hint">Tap ☆ Someday on any trail and its postcard gets pinned up here.</p>`;
  AREAS.forEach((a, ai) => {
    const hs = H.filter(h => h.area === ai); if (!hs.length) return;
    const n = hs.filter(h => store.walked[h.id]).length;
    html += `<h3 class="area pp-area"><span>${a}</span><em>${n} of ${hs.length}</em></h3><div class="pp-grid">${hs.map(h => store.walked[h.id]
      ? `<button class="pp-slot on" data-id="${h.id}" style="--r:${rotOf(h.id)}deg">${postmark(h, store.walked[h.id])}</button>`
      : `<button class="pp-slot" data-id="${h.id}"><span>${esc(h.name)}</span></button>`).join('')}</div>`;
  });
  return html;
}

if (TP.view === 'train') render();
// resume a timer that was running when the app was closed
if (T.timer) setTimeout(() => { TP.show && TP.show('train'); showTimer(); }, 0);
})();
