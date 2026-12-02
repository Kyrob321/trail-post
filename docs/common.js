// Shared state and trail helpers used by the camera (app.js) and the tabs (views.js).
window.TP = (() => {
  const KEY = 'anaya-trails';
  const store = Object.assign({ walked: {}, someday: {}, calib: 0 }, JSON.parse(localStorage.getItem(KEY) || '{}'));
  const DEF = { v: 3, cats: [], diffs: [], steeps: [], areas: [], maxRt: 16, maxGain: 5000, maxDist: 9999,
    noPass: false, hideWalked: false, inSeason: false };
  store.filters = Object.assign({}, DEF, store.filters && store.filters.v === 3 ? store.filters : {});
  const save = () => localStorage.setItem(KEY, JSON.stringify(store));

  const byId = new Map(window.HIKES.map(h => [h.id, h]));

  // feet of climbing per mile of the round trip
  const ftPerMi = h => Math.round(h.gain / Math.max(h.rt, 0.1));
  const steep = h => { const g = ftPerMi(h); return g < 120 ? 'Gentle' : g < 250 ? 'Rolling' : 'Steep'; };
  const diff = h => { const s = h.rt + h.gain / 600; return s <= 4 ? 'Easy' : s <= 9 ? 'Moderate' : 'Hard'; };
  // rough snow-free season from elevation; the coast and low trails are year-round
  const season = h => h.tags.includes('coast') || h.elev < 2500 ? 'Year-round' : h.elev < 4000 ? 'May – Nov' : 'Jul – Oct';
  const inSeasonNow = h => {
    const m = new Date().getMonth() + 1, s = season(h);
    return s === 'Year-round' || (s === 'May – Nov' ? m >= 5 && m <= 11 : m >= 7 && m <= 10);
  };
  const drive = h => { const m = 10 + h.mi * 1.3; return m < 58 ? `~${Math.round(m / 5) * 5} min` : `~${(Math.round(m / 30) / 2).toString()} hr`; };
  const away = h => h.mi < 10 ? h.mi.toFixed(1) : String(Math.round(h.mi));

  function passes(h, f = store.filters) {
    if (f.cats.length && !h.tags.some(t => f.cats.includes(t))) return false;
    if (f.diffs.length && !f.diffs.includes(diff(h))) return false;
    if (f.steeps.length && !f.steeps.includes(steep(h))) return false;
    if (f.areas.length && !f.areas.includes(h.area)) return false;
    if (f.maxRt < 16 && h.rt > f.maxRt) return false;
    if (f.maxGain < 5000 && h.gain > f.maxGain) return false;
    if (f.maxDist < 9999 && h.mi > f.maxDist) return false;
    if (f.noPass && h.pass) return false;
    if (f.hideWalked && store.walked[h.id]) return false;
    if (f.inSeason && !inSeasonNow(h)) return false;
    return true;
  }
  function activeCount(f = store.filters) {
    let n = 0;
    for (const k of ['cats', 'diffs', 'steeps', 'areas']) n += f[k].length ? 1 : 0;
    for (const k of ['maxRt', 'maxGain', 'maxDist', 'noPass', 'hideWalked', 'inSeason']) n += f[k] !== DEF[k] ? 1 : 0;
    return n;
  }
  // Kyle's built-in filter set
  const KYLE = Object.assign({}, DEF, window.KYLE_PRESET || {});
  const isPick = h => passes(h, KYLE);
  const sameAs = (a, b) => Object.keys(DEF).every(k => JSON.stringify(Array.isArray(a[k]) ? [...a[k]].sort() : a[k]) === JSON.stringify(Array.isArray(b[k]) ? [...b[k]].sort() : b[k]));
  const kyleOn = () => sameAs(store.filters, KYLE);
  const applyKyle = () => { store.filters = JSON.parse(JSON.stringify(KYLE)); };
  const TAGS = { view: 'Views', water: 'Waterfalls & rivers', lake: 'Lakes', summit: 'Summits', forest: 'Forest', coast: 'Coast', flowers: 'Wildflowers' };
  const AREAS = window.AREAS;
  // plain-words recipe for a filter set, e.g. ["Waterfalls & rivers", "Easy", "Steep"]
  const recipe = f => [
    ...f.cats.map(c => TAGS[c]), ...f.diffs, ...f.steeps.map(s => s === 'Steep' ? 'Steep climbs' : s),
    ...f.areas.map(a => AREAS[a]),
    ...(f.maxRt < 16 ? [`Under ${f.maxRt} mi`] : []), ...(f.maxGain < 5000 ? [`Under ${f.maxGain.toLocaleString()} ft`] : []),
    ...(f.maxDist < 9999 ? [`Within ${f.maxDist} mi`] : []), ...(f.noPass ? ['No pass'] : []), ...(f.inSeason ? ['In season'] : []),
  ];
  const listeners = [];
  const changed = () => { save(); listeners.forEach(fn => fn()); };
  return { store, save, DEF, KYLE, isPick, kyleOn, applyKyle, recipe, TAGS, byId, ftPerMi, steep, diff, season, inSeasonNow, drive, away, passes, activeCount, changed, onChange: fn => listeners.push(fn) };
})();
