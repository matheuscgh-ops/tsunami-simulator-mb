// --- drawing
const cv = $('cv'), c = cv.getContext('2d'); let W = 0, Hh = 0;
const niceStep = s => { const p = 10 ** Math.floor(Math.log10(s)), m = s / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
function interp(arr, off, q) { let i = 0; while (i < n - 2 && km[i + 1] < q) i++; const t = Math.min(1, Math.max(0, (q - km[i]) / (km[i + 1] - km[i]))); return arr[off + i] * (1 - t) + arr[off + i + 1] * t; }
function draw() {
  if (!W) return; const v = cam || (cam = target()), hi = v.hi;
  const X = q => (q - v.a) / (v.b - v.a) * W, topPad = 58, qc = (v.a + v.b) / 2; { const to = curvOn() && !HUM.on ? RK : 0; crv = Math.abs(to - crv) < RK * .01 || still ? to : crv + (to - crv) * .16; if (crv !== to) dirty = true; }
  const Y = (m, q) => topPad + (hi - m + (q == null ? 0 : crv * (q - qc) ** 2)) / (hi - v.lo) * (Hh - topPad), arc = m => { c.beginPath(); for (let p = 0; p <= W; p += 6) c.lineTo(p, Y(m, v.a + p / W * (v.b - v.a))); c.lineTo(W, Y(m, v.b)); c.stroke(); };
  if (GL) c.clearRect(0, 0, W, Hh); else { const g = c.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, '#c4e6ea'); g.addColorStop(1, '#f6e3c5'); c.fillStyle = g; c.fillRect(0, 0, W, Hh); }
  Object.assign(scene, { v, hi, topPad });
  let i0 = 0; while (i0 < n - 1 && km[i0 + 1] < v.a) i0++; let i1 = i0; while (i1 < n - 1 && km[i1] < v.b) i1++;
  // elevation rules
  c.font = '500 13px Barlow,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'bottom'; const st = niceStep((hi - v.lo) / 5);
  c.lineWidth = 1; const rules = []; for (let m = Math.ceil(v.lo / st) * st; m < hi; m += st) rules.push(m || 0);
  c.strokeStyle = 'rgba(10,52,64,.16)'; for (const m of rules) arc(m);
  const off = Math.min(Math.round(S.k), N) * n;
  // water
  if (frames && !GL) {
    const wg = c.createLinearGradient(0, Y(Math.max(60, hi * .6)), 0, Hh); wg.addColorStop(0, '#2fb4c8'); wg.addColorStop(1, '#07506a');
    let i = i0; while (i <= i1) { while (i <= i1 && frames[off + i] <= .15) i++; if (i > i1) break; const s = i; while (i <= i1 && frames[off + i] > .15) i++; const e = i - 1;
      c.beginPath(); c.moveTo(X(km[s]), Y(z[s], km[s])); for (let j = s; j <= e; j++) c.lineTo(X(km[j]), Y(z[j] + frames[off + j], km[j])); c.lineTo(X(km[e]) + (e === i1 ? 4 : 0), Y(z[e] + frames[off + e], km[e])); c.lineTo(X(km[e]) + 4, Hh + 4); c.lineTo(X(km[s]), Hh + 4); c.fillStyle = wg; c.fill();
      c.beginPath(); for (let j = s; j <= e; j++) c.lineTo(X(km[j]), Y(z[j] + frames[off + j], km[j])); c.strokeStyle = '#f3ffff'; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke(); }
  }
  // soil, then forest skin (the shader draws these when WebGL is on)
  if (!GL) {
  c.beginPath(); c.moveTo(X(km[i0]), Hh + 4); for (let i = i0; i <= i1; i++) c.lineTo(X(km[i]), Y(z[i], km[i])); c.lineTo(X(km[i1]), Hh + 4); const sg = c.createLinearGradient(0, topPad, 0, Hh); sg.addColorStop(0, '#a4502f'); sg.addColorStop(1, '#4b1f17'); c.fillStyle = sg; c.fill();
  c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); for (let i = i0; i <= i1 && x[i] < 0; i++) c.lineTo(X(km[i]), Y(z[i], km[i]) + 2); c.strokeStyle = '#1f6b43'; c.stroke();
  c.beginPath(); for (let i = i0; i <= i1; i++) if (x[i] >= -600) c.lineTo(X(km[i]), Y(z[i], km[i]) + 2); c.strokeStyle = '#d9a866'; c.stroke();
  }
  // fallback drawing of towns, in real metres (the shader does this when WebGL is on)
  if (!GL) for (const [ta, tb, core, H, h, , wd] of site.towns) { const st = Math.max(.042, 2 * (v.b - v.a) / W); c.fillStyle = '#0a3440'; for (let q = Math.max(ta, v.a); q < Math.min(tb, v.b); q += st) { const m = interp(z, 0, q), k = (h + (H - h) * Math.exp(-(((q - core) / wd) ** 2))) * (.2 + .8 * Math.abs(Math.sin(q * 917)) ** 3); c.fillRect(X(q), Y(m + k, q), Math.max(1, .034 / (v.b - v.a) * W), Y(m, q) - Y(m + k, q) + 1); } }
  // highest level reached so far on land
  const ran = res && !HUM.on ? res.runK[Math.min(N, Math.floor(S.k))] : 0; if (ran > .5) { const y = Y(ran, v.b); if (Y(ran) > topPad - 4) { c.setLineDash([6, 5]); c.strokeStyle = '#b3261e'; c.lineWidth = 1.5; arc(ran); c.setLineDash([]); c.fillStyle = '#b3261e'; c.font = '600 14px Barlow,sans-serif'; c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillText(`chegou a ${nf(ran, ran < 10 ? 1 : 0)} m de altitude`, crv > RK * .3 ? W / 2 + c.measureText(`chegou a ${nf(ran)} m de altitude`).width / 2 : W - 60, crv > RK * .3 ? Y(ran, qc) - 6 : Y(ran) - 3); } }
  // rule labels
  c.font = '500 13px Barlow,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'bottom';
  for (const m of rules) { const y = Y(m, v.a); if (y < topPad + 6 || y > Hh + 12) continue; const t = nf(m, st < 1 ? 1 : 0) + ' m', dark = Math.min(...[0, 20, 45].map(p => interp(z, 0, v.a + p / W * (v.b - v.a)))) > m; c.lineWidth = 3; c.strokeStyle = dark ? 'rgba(40,16,10,.6)' : 'rgba(235,247,250,.75)'; c.strokeText(t, 6, y - 2); c.fillStyle = dark ? '#fdeee0' : '#0a3440'; c.fillText(t, 6, y - 2); }
  // place labels on two lines above the picture
  c.font = '600 14px Barlow,sans-serif'; c.textBaseline = 'alphabetic'; const used = [[], []];
  for (const [q, t] of [...MARKS].sort((a, b) => a[2] - b[2])) { if (q < v.a || q > v.b) continue; const w = c.measureText(t).width, px = X(q), l = Math.min(W - w - 6, Math.max(6, px - w / 2));
    const row = used.findIndex(u => u.every(([a, b]) => l > b + 8 || l + w < a - 8)); if (row < 0) continue; used[row].push([l, l + w]);
    const ty = 20 + row * 20; c.fillStyle = '#0a3440'; c.fillText(t, l, ty); c.strokeStyle = 'rgba(10,52,64,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px, ty + 5); c.lineTo(px, Y(interp(z, 0, q), q) - ((site.towns.find(o => q > o[0] && q < o[1])?.[3] ?? site.tree) / (hi - v.lo) * (Hh - topPad) + 3)); c.stroke(); }
  if (S.mode === 'quake' && S.q.dist < v.b) { const px = X(S.q.dist), y = Y(0, S.q.dist); c.strokeStyle = '#b3261e'; c.lineWidth = 1.5; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(px, y - 64); c.lineTo(px, Hh); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#b3261e'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? 4 : 10; c.lineTo(px + R * Math.cos(a), y - 74 + R * Math.sin(a)); } c.fill();
    c.font = '600 14px Barlow,sans-serif'; c.textBaseline = 'alphabetic'; const flip = px + 190 > W; c.textAlign = flip ? 'right' : 'left'; const lx = px + (flip ? -14 : 14); c.fillText('Epicentro', lx, y - 69); c.fillStyle = '#fff'; c.fillText(`hipocentro ${S.q.depth} km abaixo`, lx, Hh - 34); c.textAlign = 'left'; }
  if (!HUM.on) { const sk = niceStep((v.b - v.a) / 5), len = sk / (v.b - v.a) * W, y = Hh - 12, x1 = W - 12; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x1 - len, y - 5); c.lineTo(x1 - len, y); c.lineTo(x1, y); c.lineTo(x1, y - 5); c.stroke();
    c.font = '600 13px Barlow,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineWidth = 3; c.strokeStyle = 'rgba(20,20,20,.55)'; const t = sk < 1 ? nf(sk * 1000) + ' m' : nf(sk) + ' km'; c.strokeText(t, x1 - len / 2, y - 6); c.fillStyle = '#fff'; c.fillText(t, x1 - len / 2, y - 6); c.textAlign = 'left'; }
  if (HUM.on) { drawCoast(X, Y, v, (Hh - topPad) / (hi - v.lo)); if (HUM.veh === 'train') drawTrain(X, Y, v); else if (HUM.veh === 'foot') drawSpans(X, Y, v, (Hh - topPad) / (hi - v.lo)); weatherSide(X, Y, v); sheltersSide(X, Y, v, (Hh - topPad) / (hi - v.lo)); drawPerson(X, Y, (Hh - topPad) / (hi - v.lo)); drawWreck(X, Y, (Hh - topPad) / (hi - v.lo)); hud(); }
  if (hover != null && frames) { const q = v.a + hover / W * (v.b - v.a), gz = interp(z, 0, q), d = interp(frames, off, q); c.strokeStyle = '#0a3440'; c.lineWidth = 1; c.beginPath(); c.moveTo(hover, 0); c.lineTo(hover, Hh); c.stroke();
    const t = [`${nf(Math.abs(q), 1)} km ${q < 0 ? 'terra adentro' : 'mar adentro'}`, `chão a ${nf(gz)} m`, `água: ${d > .15 ? nf(d, d < 10 ? 1 : 0) + ' m de fundo' : 'nenhuma'}`]; c.font = '500 14px Barlow,sans-serif'; const w = Math.max(...t.map(s => c.measureText(s).width)) + 18, l = hover + w + 12 > W ? hover - w - 8 : hover + 8, ty = Hh - 84;
    c.fillStyle = '#fff'; c.fillRect(Math.max(4, l), ty, w, 70); c.fillStyle = '#0a3440'; t.forEach((s, i) => c.fillText(s, Math.max(4, l) + 9, ty + 21 + i * 20)); }
}
const mp = $('map'), mc = mp.getContext('2d');
function drawMap() {
  const w = mp.clientWidth, h = mp.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w || !cam) return; if (mp.width !== Math.round(w * d)) { mp.width = Math.round(w * d); mp.height = Math.round(h * d); }
  mc.setTransform(d, 0, 0, d, 0, 0); const a = km[0], X = q => (q - a) / full() * w, mx = VIEWS[3].hi, Y = m => m >= 0 ? h * .72 - m / mx * h * .66 : h * .72 - m / 2700 * h * .24; mc.fillStyle = '#a9d3de'; mc.fillRect(0, 0, w, h);
  if (frames) { const o = Math.floor(S.k) * n; mc.fillStyle = '#1f8ea6'; mc.beginPath(); mc.moveTo(0, h); for (let i = 0; i < n; i++) mc.lineTo(X(km[i]), Y(Math.max(z[i], z[i] + (frames[o + i] > .15 ? frames[o + i] : 0)))); mc.lineTo(w, h); mc.fill(); }
  mc.fillStyle = '#7a3a28'; mc.beginPath(); mc.moveTo(0, h); for (let i = 0; i < n; i++) mc.lineTo(X(km[i]), Y(z[i])); mc.lineTo(w, h); mc.fill();
  const l = X(cam.a), r = X(cam.b), ww = Math.max(6, r - l), cl = clampN((l + r) / 2 - ww / 2, 1, w - ww - 1); mc.fillStyle = 'rgba(10,30,38,.45)'; mc.fillRect(0, 0, cl, h); mc.fillRect(cl + ww, 0, w, h); mc.strokeStyle = '#fff'; mc.lineWidth = 2; mc.strokeRect(cl, 1, ww, h - 2);
}
const mapGo = e => { if (HUM.on) setHuman(false); const b = mp.getBoundingClientRect(), q = km[0] + (e.clientX - b.left) / b.width * full(); S.follow = false; let i = 0; while (i < n - 2 && km[i + 1] < q) i++; const f = S.free || toFree(cam), h = freeBoxOf(f), lvl = Math.max(0, z[i]); setFree({ cx: q, cy: lvl < h.lo + (h.hi - h.lo) * .1 || lvl > h.hi - (h.hi - h.lo) * .2 ? lvl + (h.hi - h.lo) * .1 : f.cy }); };
const freeBoxOf = f => { const half = (Hh - PAD) * f.w * 1000 / W / f.ex / 2; return { lo: f.cy - half, hi: f.cy + half }; };
mp.onpointerdown = e => { mp.setPointerCapture(e.pointerId); mapGo(e); }; mp.onpointermove = e => { if (mp.hasPointerCapture(e.pointerId)) mapGo(e); }; mp.onpointerup = () => findArrival();
$('Zw').oninput = e => { const f = S.free || toFree(cam), w = full() / (full() / MINW) ** (e.target.value / 1000); zoomAt(w / f.w); };
$('Ze').oninput = e => { S.follow = S.follow; setFree({ ex: 6000 ** (e.target.value / 1000) }); };
$('Zw').onchange = $('Ze').onchange = () => findArrival();
$('zi').onclick = () => { zoomAt(.6); findArrival(); }; $('zo').onclick = () => { zoomAt(1 / .6); findArrival(); };
$('crv').onclick = () => { S.curv = !curvOn(); dirty = true; syncZoom(); if (S.free) return; findArrival(); };
$('fol').onclick = () => { S.follow = !S.follow; setFree({}); findArrival(); };
