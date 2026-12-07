// Kyle's Writing Desk: a hidden screen (open the app with ?write) where Kyle writes a note for each trail.
// Drafts live only on the phone they're written on (localStorage 'trailpost-desk'). "Publish" commits them
// straight to docs/notes.json in the GitHub repo with Kyle's own key (kept only on his phone), and every
// phone fetches notes.json fresh when the app opens. No server and no Claude involved.
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'trailpost-desk';
const desk = JSON.parse(localStorage.getItem(KEY) || '{"drafts":{},"sent":{}}');
const saveDesk = () => localStorage.setItem(KEY, JSON.stringify(desk));
const REPO = 'Kyrob321/trail-post', FILE = 'docs/notes.json', NKEY = 'trailpost-notes';
// published notes: last copy we saw (works offline), then a fresh copy from the site
window.KYLE_NOTES = JSON.parse(localStorage.getItem(NKEY) || '{}');
fetch('notes.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(n => {
  if (!n || typeof n !== 'object') return;
  const changed = JSON.stringify(n) !== JSON.stringify(window.KYLE_NOTES);
  window.KYLE_NOTES = n; localStorage.setItem(NKEY, JSON.stringify(n));
  if (changed) { TP.changed && TP.changed(); if (el && !el.classList.contains('hidden') && !cur) renderList(); }
}).catch(() => {});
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
const unsent = () => Object.keys(desk.drafts).filter(id => (desk.drafts[id] || '').trim() !== (published()[id] || ''));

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
      <p class="dk-sub">Your notes for Anaya, one trail at a time. They stay on this phone until you publish them.</p>
      <div class="dk-prog"><svg viewBox="0 0 300 26" preserveAspectRatio="none"><path d="M4 18 Q75 4 150 14 T296 10" fill="none" stroke="rgba(240,227,196,.35)" stroke-width="2" stroke-dasharray="4 5"/><path d="M4 18 Q75 4 150 14 T296 10" fill="none" stroke="#f2b45f" stroke-width="3" pathLength="100" stroke-dasharray="${(pct * 100).toFixed(1)} 100"/></svg>
        <b>${done}</b> of ${H.length} written${done ? ` · ${H.length - done} to go` : ''}</div>
      <div class="dk-tabs">${[['todo', 'To write'], ['done', 'Written'], ['all', 'All']].map(([k, t]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${t}</button>`).join('')}</div>
    </div>
    <div class="dk-list">${list.length ? [...groups].map(([a, hs]) => `<h3 class="area"><span>${AREAS[a]}</span><em>${hs.length}</em></h3>` + hs.map(h => `
      <button class="dk-row" data-id="${h.id}"><span class="dk-th">${TP.trailArt(h, { plain: true })}</span>
        <span class="dk-n">${esc(h.name)}</span>
        <span class="dk-p">${written(h) ? '“' + esc(TP.noteFor(h.id).slice(0, 70)) + (TP.noteFor(h.id).length > 70 ? '…' : '') + '”' : `${h.rt} mi · ${TP.trailKind(h)}`}</span></button>`).join('')).join('')
      : `<p class="empty">${tab === 'done' ? 'Nothing written yet. Pick a trail from “To write”.' : 'Every trail has a note. That\'s all 105!'}</p>`}</div>
    <div class="dk-send">${desk.token ? `<button class="plank right" data-a="send">${n ? `Publish ${n} note${n > 1 ? 's' : ''} to her app` : 'Everything is published ✓'}</button>
      <small>Goes straight to her app. She'll see new notes the next time she opens it.</small>`
      : `<button class="plank right" data-a="setup">Set up publishing</button><small>A one-time step so your notes can reach her app.</small>`}
      ${desk.token ? '<button class="link dk-forget" data-a="forget">forget my key on this phone</button>' : ''}</div>`;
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
  if (a === 'send') return unsent().length ? publish(b) : null;
  if (a === 'setup') { renderSetup(); el.scrollTop = 0; return; }
  if (a === 'savekey') { const k = $('#dkKey').value.trim(); if (!/^(github_pat_|ghp_)/.test(k)) return TP.toast && TP.toast('That doesn’t look like a GitHub key. It starts with github_pat_.', 3600); desk.token = k; saveDesk(); return renderList(); }
  if (a === 'forget') { if (confirm('Forget the publishing key on this phone? Your drafts stay.')) { delete desk.token; saveDesk(); renderList(); } return; }
}

// ---------- publishing straight to the repo ----------
function renderSetup() {
  el.innerHTML = `
    <div class="dk-wtop"><button class="dk-back" data-a="list">‹ back</button><span></span></div>
    <div class="dk-write dk-setup">
      <h3>Set up publishing</h3>
      <p>Your notes are saved in her app's code on GitHub. To let this desk save them there, make a key that can only touch this one app. You only do this once.</p>
      <ol>
        <li>On GitHub, open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Settings → Developer settings → Fine-grained tokens → Generate new token</a>.</li>
        <li>Name it <b>Trail Post notes</b>. Set the expiration past when you'll finish writing (a year is fine).</li>
        <li>Repository access: <b>Only select repositories</b> → <b>trail-post</b>.</li>
        <li>Permissions → Repository permissions → <b>Contents: Read and write</b>. Leave everything else alone.</li>
        <li>Generate it, copy it, and paste it below.</li>
      </ol>
      <input id="dkKey" type="password" autocomplete="off" placeholder="paste your key (starts with github_pat_)">
      <button class="plank right" data-a="savekey">Save key</button>
      <p class="dk-fine">The key stays on this phone only. It's never put in the app's code, and anyone else's copy of the app can't publish.</p>
    </div>`;
}
const b64 = s => btoa(unescape(encodeURIComponent(s)));
const unb64 = s => decodeURIComponent(escape(atob(s.replace(/\n/g, ''))));
async function gh(path, opts = {}) {
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, { ...opts, headers: { Authorization: `Bearer ${desk.token}`, Accept: 'application/vnd.github+json', ...(opts.headers || {}) } });
  if (!r.ok) { const e = new Error(r.status); e.status = r.status; throw e; }
  return r.json();
}
async function publish(btn) {
  btn.disabled = true; btn.textContent = 'Publishing…';
  try {
    // start from what's live now, so nothing published earlier is lost
    const cur = await gh(`${FILE}?ref=main&t=${Date.now()}`);
    const live = JSON.parse(unb64(cur.content) || '{}');
    for (const [id, t] of Object.entries(desk.drafts)) { const v = (t || '').trim(); if (v) live[id] = v; else delete live[id]; }
    const body = JSON.stringify(live, null, 2) + '\n';
    const n = Object.keys(desk.drafts).length;
    await gh(FILE, { method: 'PUT', body: JSON.stringify({ message: `Kyle's notes: ${n} trail${n === 1 ? '' : 's'} updated from the Writing Desk`, content: b64(body), sha: cur.sha, branch: 'main' }) });
    window.KYLE_NOTES = live; localStorage.setItem(NKEY, JSON.stringify(live));
    desk.drafts = {}; desk.sent = {}; saveDesk();
    TP.toast && TP.toast('Published ✓ Her app picks them up in a minute or two.', 3600);
  } catch (e) {
    const msg = e.status === 401 ? 'That key was turned down. It may have expired. Tap “forget my key” and set it up again.'
      : e.status === 403 || e.status === 404 ? 'The key can’t write to trail-post. Check it has Contents: Read and write on that repository.'
      : e.status === 409 ? 'Something changed at the same moment. Tap publish again.'
      : 'Couldn’t reach GitHub. Your notes are safe on this phone. Try again with a connection.';
    TP.toast && TP.toast(msg, 5200);
  }
  renderList();
}

TP.openDesk = open;
if (new URLSearchParams(location.search).has('write')) {
  const go = () => { $('#start') && $('#start').classList.add('gone'); open(); };
  document.readyState === 'complete' ? go() : addEventListener('load', go);
}
})();
