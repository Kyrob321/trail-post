// Practice scene: a drawn 360° view from Milwaukie used when there's no camera
// (desktop, or "just look around"). Uses the same projection as the real camera
// overlay, so the volcanoes sit where the real ones do.
window.Scene = (() => {
  const D2R = Math.PI / 180;
  const wrap = d => ((d % 360) + 540) % 360 - 180;
  // cheap repeatable "noise" around the compass
  const n = (b, seed) => {
    let v = 0, amp = 1, fr = 1;
    for (let i = 0; i < 4; i++) { v += amp * Math.sin((b * fr + seed * 37 + i * 61) * D2R * 3.1); amp *= .5; fr *= 2.13; }
    return v / 1.9;
  };
  const bump = (b, center, width) => { const d = Math.abs(wrap(b - center)); return d > width ? 0 : .5 + .5 * Math.cos(Math.PI * d / width); };

  // foreground trees, fixed around the circle
  const trees = [];
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) trees.push({ b: rnd() * 360, h: 2.5 + rnd() * 7, w: .7 + rnd() * 1.2, base: -0.6 - rnd() * 1.6 });

  function draw(ctx, st, peaks) {
    const { W, H, f, heading, pitch } = st;
    const yOf = alt => H / 2 - f * Math.tan((alt - pitch) * D2R);
    const hz = yOf(0);
    // sky
    const g = ctx.createLinearGradient(0, yOf(30), 0, hz);
    g.addColorStop(0, '#7d8ea0'); g.addColorStop(.6, '#b5bec2'); g.addColorStop(.9, '#ddd1bf'); g.addColorStop(1, '#e8d5bc');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // soft cloud bands that move with the view
    ctx.fillStyle = 'rgba(205,210,214,.45)';
    for (let i = 0; i < 6; i++) {
      const cb = i * 63 + 20, d = wrap(cb - heading);
      if (Math.abs(d) > 70) continue;
      const x = W / 2 + f * Math.tan(d * D2R), y = yOf(6 + (i % 3) * 5);
      ctx.beginPath(); ctx.ellipse(x, y, 140, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
    const step = 3, cols = Math.ceil(W / step) + 1;
    const bearings = new Float32Array(cols);
    for (let i = 0; i < cols; i++) bearings[i] = heading + Math.atan((i * step - W / 2) / f) / D2R;

    const layer = (fn, color) => {
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let i = 0; i < cols; i++) ctx.lineTo(i * step, yOf(fn(bearings[i])));
      ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    };
    // volcano cones (true angular height & position)
    let snowTop = 0;
    const cone = b => {
      let m = 0; snowTop = 99;
      for (const p of peaks) {
        if (p.alt == null || p.alt < .3) continue;
        const half = Math.atan(16000 / p.dm) / D2R, d = Math.abs(wrap(b - p.brg));
        const c = d < half ? p.alt * (1 - Math.pow(d / half, .85)) : 0;
        if (c > m) { m = c; snowTop = p.alt * .62; }
      }
      return m;
    };
    const cascades = b => bump(b, 90, 80) * (.35 + .18 * n(b, 1));
    layer(b => Math.max(cascades(b), cone(b)), '#9aa5b0');
    // snow caps: clip to the cones, paint everything above the snow line
    ctx.save(); ctx.beginPath(); ctx.moveTo(0, H);
    for (let i = 0; i < cols; i++) ctx.lineTo(i * step, yOf(cone(bearings[i]) || -5));
    ctx.lineTo(W, H); ctx.closePath(); ctx.clip();
    ctx.beginPath(); ctx.moveTo(0, 0);
    for (let i = 0; i < cols; i++) { cone(bearings[i]); ctx.lineTo(i * step, yOf(snowTop)); }
    ctx.lineTo(W, 0); ctx.closePath(); ctx.fillStyle = '#f2f0ec'; ctx.fill();
    ctx.restore();
    // far ridges
    layer(b => .25 + .2 * n(b, 2) + bump(b, 265, 45) * .35, '#8f9aa2');
    layer(b => .12 + .22 * n(b, 3) + bump(b, 75, 25) * .5, '#76828a');
    // haze
    const hg = ctx.createLinearGradient(0, yOf(1.2), 0, hz + 6);
    hg.addColorStop(0, 'rgba(233,221,202,0)'); hg.addColorStop(1, 'rgba(233,221,202,.5)');
    ctx.fillStyle = hg; ctx.fillRect(0, yOf(1.2), W, hz + 6 - yOf(1.2));
    // West Hills (Tualatin Mountains) close by to the NW, Mt Sylvania SW
    layer(b => -.15 + .15 * n(b, 4) + bump(b, 330, 45) * 1.9 + bump(b, 285, 18) * .9, '#4c5a55');
    // ground
    layer(b => -.55 + .12 * n(b, 5), '#27322c');
    // trees
    ctx.fillStyle = '#27322c';
    for (const t of trees) {
      const d = wrap(t.b - heading); if (Math.abs(d) > 60) continue;
      const x = W / 2 + f * Math.tan(d * D2R), hw = f * Math.tan(t.w * D2R) / 2;
      ctx.beginPath(); ctx.moveTo(x - hw, yOf(t.base)); ctx.lineTo(x, yOf(t.h)); ctx.lineTo(x + hw, yOf(t.base)); ctx.fill();
    }
    ctx.fillStyle = '#1c241f';
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let i = 0; i < cols; i++) ctx.lineTo(i * step, yOf(-1.8 + .2 * n(bearings[i], 6)));
    ctx.lineTo(W, H); ctx.fill();
  }
  return { draw };
})();
