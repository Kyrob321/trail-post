// Kyle's Writing Desk: a hidden screen (open the app with ?write) where Kyle writes a note for each trail.
// Drafts live only on the phone they're written on (localStorage 'trailpost-desk'). "Send to Claude" copies
// them as text; Claude runs tools/import_notes.py to publish them into notes.js, which every phone loads.
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'trailpost-desk';
const desk = JSON.parse(localStorage.getItem(KEY) || '{"drafts":{},"sent":{}}');
const saveDesk = () => localStorage.setItem(KEY, JSON.stringify(desk));
const published = () => window.KYLE_NOTES || {};

// what a trail's note is right now: a draft on this phone wins over the published one
function noteFor(id) {
  if (desk.drafts[id] != null) return desk.drafts[id];
  return published()[id] || '';
}
TP.noteFor = id => (noteFor(id) || '').trim();

const PROMPTS = [
  ['Why go', 'Go for the '],
  ['A memory', 'I remember when we '],
  ['Bring', 'Bring '],
  ['Food after', 'After, we should grab food at '],
  ['Tip', 'Tip: '],
  ['For you', 'I picked this one for you because '],
];

let el = null, tab = 'todo', cur = null;
const written = h => !!TP.noteFor(h.id);
const unsent = () => Object.keys(desk.drafts).filter(id => (desk.drafts[id] || '') !== (desk.sent[id] ?? published()[id] ?? ''));

function open() {
  if (!el) {
    el = document.createElement('div'); el.id = 'desk';
    $('#app').appendChild(el);
    el.addEventListener('click', onClick);
    el.addEventListener('input', onInput);
  }
  el.classList.remove('hidden'); TP.setCameraActive && TP.setCameraActive(false);
  cur ? renderWrite() : renderList();
}
function close() {
  if (!TP.st.mode) $('#start').classList.remove('gone');   // opened straight from ?write: back to the start screen
  el.classList.add('hidden'); TP.setCameraActive && TP.setCameraActive(TP.view === 'camera'); TP.changed && TP.changed(); }

function renderList() {
  cur = null;
  const H = window.HIKES, done = H.filter(written).length, pct = done / H.length;
  const list = H.filter(h => tab === 'all' || (tab === 'done' ? written(h) : !written(h)));
  const groups = new Map();
  for (const h of list) { if (!groups.has(h.area)) groups.set(h.area, []); groups.get(h.area).push(h); }
  const n = unsent().length;
  el.innerHTML = `
    <div class="dk-top">
      <button class="dk-x" data-a="close" aria-label="Close">×</button>
      <div class="plank dk-title">The Writing Desk</div>
      <p class="dk-sub">Your notes for Anaya, one trail at a time. They stay on this phone until you send them.</p>
      <div class="dk-prog"><svg viewBox="0 0 300 26" preserveAspectRatio="none"><path d="M4 18 Q75 4 150 14 T296 10" fill="none" stroke="rgba(240,227,196,.35)" stroke-width="2" stroke-dasharray="4 5"/><path d="M4 18 Q75 4 150 14 T296 10" fill="none" stroke="#f2b45f" stroke-width="3" pathLength="100" stroke-dasharray="${(pct * 100).toFixed(1)} 100"/></svg>
        <b>${done}</b> of ${H.length} written${done ? ` · ${H.length - done} to go` : ''}</div>
      <div class="dk-tabs">${[['todo', 'To write'], ['done', 'Written'], ['all', 'All']].map(([k, t]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${t}</button>`).join('')}</div>
    </div>
    <div class="dk-list">${list.length ? [...groups].map(([a, hs]) => `<h3 class="area"><span>${AREAS[a]}</span><em>${hs.length}</em></h3>` + hs.map(h => `
      <button class="dk-row" data-id="${h.id}"><span class="dk-th">${TP.trailArt(h, { plain: true })}</span>
        <span class="dk-n">${esc(h.name)}</span>
        <span class="dk-p">${written(h) ? '“' + esc(TP.noteFor(h.id).slice(0, 70)) + (TP.noteFor(h.id).length > 70 ? '…' : '') + '”' : `${h.rt} mi · ${TP.trailKind(h)}`}</span></button>`).join('')).join('')
      : `<p class="empty">${tab === 'done' ? 'Nothing written yet. Pick a trail from “To write”.' : 'Every trail has a note. That\'s all 105!'}</p>`}</div>
    <div class="dk-send"><button class="plank right" data-a="send">${n ? `Send ${n} note${n > 1 ? 's' : ''} to Claude` : 'Send my notes to Claude'}</button>
      <small>Copies your notes. Paste them into your chat with Claude and they'll go into her app.</small></div>`;
}

function renderWrite() {
  const h = cur, txt = noteFor(h.id);
  el.innerHTML = `
    <div class="dk-wtop"><button class="dk-back" data-a="list">‹ all trails</button><span class="dk-status" id="dkStatus">${txt.trim() ? 'saved on this phone' : ''}</span></div>
    <div class="dk-write">
      <div class="dk-pc"><div class="dk-pic">${TP.trailArt(h)}</div><div class="gr">Greetings from</div><div class="dk-pn">${esc(h.name)}</div>
        <p class="dk-bl">${esc(h.blurb)}</p></div>
      <label class="dk-lab" for="dkTxt">Your note for this trail</label>
      <div class="dk-paper"><textarea id="dkTxt" rows="6" placeholder="Write it like you'd say it to her: why this one, a memory, a tip…">${esc(txt)}</textarea><span class="dk-sig">— Kyle</span></div>
      <div class="dk-count" id="dkCount">${count(txt)}</div>
      <div class="dk-prompts"><span>Stuck? Start with</span>${PROMPTS.map(([l], i) => `<button class="tagc" data-p="${i}">${l}</button>`).join('')}</div>
      <div class="dk-nav"><button class="link" data-a="prev">‹ previous</button><button class="plank right" data-a="next">Next trail to write</button></div>
    </div>`;
}
function count(t) {
  const n = t.trim().split(/\s+/).filter(Boolean).length;
  return !n ? 'A few sentences is perfect.' : n < 12 ? `${n} words · a little more?` : n > 90 ? `${n} words · lovely, maybe trim a touch` : `${n} words · just right`;
}

function onInput(e) {
  if (e.target.id !== 'dkTxt') return;
  desk.drafts[cur.id] = e.target.value; saveDesk();
  $('#dkCount').textContent = count(e.target.value);
  const s = $('#dkStatus'); s.textContent = 'saved on this phone'; s.classList.add('pop'); setTimeout(() => s.classList.remove('pop'), 300);
}
function onClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tab) { tab = b.dataset.tab; return renderList(); }
  if (b.dataset.id) { cur = TP.byId.get(b.dataset.id); renderWrite(); el.scrollTop = 0; return; }
  if (b.dataset.p) {
    const ta = $('#dkTxt'), start = PROMPTS[+b.dataset.p][1];
    ta.value = ta.value.trim() ? ta.value.replace(/\s*$/, ' ') + start : start;
    ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ta.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const a = b.dataset.a;
  if (a === 'close') return close();
  if (a === 'list') { el.scrollTop = 0; return renderList(); }
  if (a === 'next' || a === 'prev') {
    const H = window.HIKES, i = H.indexOf(cur);
    let j = i;
    if (a === 'prev') j = (i - 1 + H.length) % H.length;
    else { for (let k = 1; k <= H.length; k++) { const c = H[(i + k) % H.length]; if (!written(c)) { j = (i + k) % H.length; break; } } if (j === i) j = (i + 1) % H.length; }
    cur = H[j]; renderWrite(); el.scrollTop = 0; return;
  }
  if (a === 'send') return send();
}

async function send() {
  const all = {};
  for (const h of window.HIKES) { const t = TP.noteFor(h.id); if (t) all[h.id] = t; }
  // trails whose note was cleared get an empty value so the published one is removed too
  for (const id of Object.keys(desk.drafts)) if (!desk.drafts[id].trim() && published()[id]) all[id] = '';
  const text = 'TRAIL POST NOTES (paste this to Claude)\n' + JSON.stringify(all);
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {}
  if (!ok && navigator.share) { try { await navigator.share({ text }); ok = true; } catch (e) {} }
  if (!ok) { prompt('Copy this and paste it to Claude:', text); ok = true; }
  for (const id of Object.keys(all)) desk.sent[id] = all[id];
  saveDesk(); TP.toast && TP.toast('Copied. Paste it into your chat with Claude.', 3400); renderList();
}

TP.openDesk = open;
if (new URLSearchParams(location.search).has('write')) {
  const go = () => { $('#start') && $('#start').classList.add('gone'); open(); };
  document.readyState === 'complete' ? go() : addEventListener('load', go);
}
})();
