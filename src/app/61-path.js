// --- the way of whoever runs or rides a bicycle: the ground, and a narrow bridge wherever the ground is under water.
// Cars and trains have their own viaduct (61-rail). A span: a, b: ends of the water in km (a is inland); H: height of the deck; r: length of the ramps in km
const WALKWAY = { up: 4.5, grade: .075, half: () => HUM.bike ? 1.6 : 1.05 };
const ground = q => { const i = cellOf(q); return z0[i] + (z0[i + 1] - z0[i]) * clampN((q - km[i]) / (km[i + 1] - km[i]), 0, 1); }; // before any earthquake moved it
let SPANS = null, spansOf = -1;
function spans() {
  if (coast()) return []; if (SPANS && spansOf === S.site) return SPANS; spansOf = S.site; const raw = [], end = Math.max(km[0], site.to - 1);
  let b = null; for (let q = -.2; q > end; q -= .02) { const w = ground(q) < -.3; if (w && b == null) b = q; if (!w && b != null) { raw.push({ a: q, b, level: 0 }); b = null; } }
  for (const [p, q] of site.lake ? [[site.lake.a, site.lake.b]] : site.lakes) if (p > end) raw.push({ a: p, b: q, level: Math.max(0, ground((p + q) / 2)) });
  raw.sort((p, q) => q.b - p.b); const out = []; for (const s of raw) { const l = out.at(-1); if (l && l.level === s.level && l.a - s.b < .4) l.a = Math.min(l.a, s.a); else if (s.b - s.a > .03) out.push(s); }
  for (const s of out) { s.H = s.level + WALKWAY.up; s.r = WALKWAY.up / WALKWAY.grade / 1000; } return SPANS = out; }
const spanAt = (q, room = 0) => spans().find(s => q > s.a - s.r - room && q < s.b + s.r + room);
// height of the path at q; the ramp starts on the ground and never goes below it
function footZ(q) { const g = landZ(q); let h = g; for (const s of spans()) { const d = Math.max(s.a - q, q - s.b); if (d >= s.r) continue; const e = q < s.a ? s.a - s.r : s.b + s.r; h = Math.max(h, d <= 0 ? s.H : s.H + (lin(e) - s.H) * d / s.r); } return h; }
const wetOver = (k, q) => { const d = depthAt(k, q); return coast() ? overLand(k, q) : d > 0 ? lin(q) + d - footZ(q) : 0; }; // water above your feet, on the ground or on the bridge
// Road bicycle, rider on the drops: 83 kg in all, drag area 0.32 m2, rolling 0.004, 2.5% lost in the chain. On the flat that is 34 km/h with 200 W, 44 with 400 W and 61 with 1,000 W.
// Breath: up to 280 W can be held; above that the rider spends a reserve of 20 kJ, which comes back when easing off.
// Where the mountain is steeper than 8%, the road goes up it in bends, so the ground gained is less than the road covered.
const BIKE = { m: 83, cda: .32, crr: .004, eff: .975, cp: 280, w: 20000, grade: .08, vmax: 25, max: 1000 };
const bikeDrag = v => .6 * BIKE.cda * v * v + BIKE.m * 9.81 * BIKE.crr;
const flatSpeed = w => { let a = 0, b = 30; for (let i = 0; i < 30; i++) { const v = (a + b) / 2; bikeDrag(v) * v < w * BIKE.eff ? a = v : b = v; } return a * 3.6; };
function bikeStep(s, watts, slope, dt) { // s: { v, w, spent } ; returns metres gained along the map
  if (s.w <= 0) s.spent = true; else if (s.w > 3000) s.spent = false; const p = s.spent ? Math.min(watts, BIKE.cp * .9) : watts; s.p = p; s.w = clampN(s.w + (BIKE.cp - p) * (p > BIKE.cp ? 1 : .6) * dt, 0, BIKE.w);
  const g = clampN(slope, -BIKE.grade, BIKE.grade), f = Math.min(p * BIKE.eff / Math.max(s.v, 1.2), 320) - (s.v > .05 || p > 0 ? bikeDrag(s.v) : 0) - BIKE.m * 9.81 * g; s.v = clampN(s.v + f / (BIKE.m * 1.02) * dt, p > 40 ? 1.1 : 0, BIKE.vmax); return s.v * dt * Math.min(1, BIKE.grade / Math.max(1e-6, Math.abs(slope))); }
function bikePlan(k0, watts, q0 = START, v0 = 0, w0 = BIKE.w, b0 = 1) {
  const v = new Float32Array(N + 1), w = new Float32Array(N + 1).fill(w0), s = { v: v0, w: w0, spent: false };
  // under water the wheels and legs push it aside: 500 x area x speed^2. Past the hubs the rider gets off and pushes
  const pl = journey(k0, q0, b0, (s, q, wt, dt) => { const top = capAt(q) / 3.6; if (s.v > top) s.v = Math.max(top, s.v - 6 * dt); const d = bikeStep(s, watts, (footZ(q - .03) - footZ(q + .03)) / 60 / longer(q), dt); if (wt.d > 0) { const r = s.v - wt.u, A = .05 * wt.d + .12 * Math.max(0, wt.d - .25), k = 500 * A / BIKE.m; s.v = clampN(wt.u + r / (1 + k * Math.abs(r) * dt), 0, BIKE.vmax); if (wt.d > .4) s.v = Math.min(s.v, 1.2 * wt.slow * 2); return Math.min(d / dt, s.v); } return d / dt; }, true, s, (k, s) => { v[k] = s.v; w[k] = s.w; });
  return { ...pl, bk: { v, w } };
}
const blocked = q => q <= km[0] + .05 || q < -.2 && !coast() && ground(q) < -.5 && !spanAt(q);
const footPlan = (k0, q0, bk, b0) => HUM.bike ? bikePlan(k0, HUM.watts, q0, bk?.v, bk?.w, b0) : runPlan(k0, HUM.pace, q0, b0);
const stayPlan = () => journey(0, START, 1, () => 0, HUM.bike);
const effort = () => HUM.bike ? HUM.watts : HUM.pace;
// bridges in the side view, with the rider's own deck
function drawSpans(X, Y, v, sc) {
  for (const s of spans()) { const a = Math.max(v.a, s.a - s.r), b = Math.min(v.b, s.b + s.r); if (a >= b) continue; c.fillStyle = '#a9a59b'; for (let p = Math.ceil(a / .025) * .025; p < b; p += .025) { const t = footZ(p), g = lin(p); if (t - g > .6) c.fillRect(X(p) - .22 * sc, Y(t - .4), .44 * sc, Y(g - .5) - Y(t - .4)); }
    const line = (dy, w, col) => { c.strokeStyle = col; c.lineWidth = Math.max(1, w * sc); c.beginPath(); for (let i = 0; i <= 80; i++) { const p = a + (b - a) * i / 80; c.lineTo(X(p), Y(footZ(p) + dy)); } c.stroke(); }; line(-.2, .4, '#8a6b4a'); line(1.1, .07, '#5b6266'); line(.6, .04, '#5b6266'); for (let p = Math.ceil(a / .002) * .002; p < b && sc > 4; p += .002) { c.fillStyle = '#5b6266'; c.fillRect(X(p) - .03 * sc, Y(footZ(p) + 1.1), .06 * sc, 1.1 * sc); } }
}
// the bicycle from the side, travelling to the left. t: phase of the wheels
function drawBike(x, y, H, t, going, alone) { // alone: without the rider
  const u = H / 1.7, P = (a, b) => [x + a * u, y - b * u], ln = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = Math.max(1.2, w * u); c.beginPath(); p.forEach(q => c.lineTo(...P(...q))); c.stroke(); }, wheel = a => { c.strokeStyle = '#15191c'; c.lineWidth = Math.max(1.2, .035 * u); c.beginPath(); c.arc(...P(a, .34), .33 * u, 0, 7); c.stroke(); for (let i = 0; i < 3; i++) { const r = -t * 3 + i * 1.047; ln('#8b9499', .008, [a - Math.cos(r) * .32, .34 - Math.sin(r) * .32], [a + Math.cos(r) * .32, .34 + Math.sin(r) * .32]); } };
  c.lineCap = c.lineJoin = 'round'; wheel(-.5); wheel(.48); const bb = [.05, .27], seat = [.20, .94], head = [-.34, .84], cr = t * 1.4, foot = s => [bb[0] - Math.cos(cr) * .17 * s, bb[1] + Math.sin(cr) * .17 * s];
  const leg = (s, col) => { const f = foot(s), hip = [.17, 1.0], dx = f[0] - hip[0], dy = f[1] + .06 - hip[1], d = Math.hypot(dx, dy), h = Math.sqrt(Math.max(.002, .185 - d * d / 4)); ln(col, .11, hip, [hip[0] + dx / 2 - h * -dy / d, hip[1] + dy / 2 - h * dx / d], [f[0], f[1] + .06]); };
  if (!alone) leg(-1, '#3a2a22'); ln('#d8432b', .045, bb, seat, head, bb, [.48, .34], [.18, .82]); ln('#d8432b', .04, head, [-.5, .34]); ln('#15191c', .05, [.12, .97], [.30, .97]); ln('#15191c', .035, head, [-.38, .95], [-.52, .95], [-.58, .86], [-.50, .78]); if (alone) { c.lineCap = 'butt'; c.lineJoin = 'miter'; return; } leg(1, '#111'); ln('#e4402c', .19, [.16, 1.05], [-.22, 1.38]); ln('#c98a62', .095, [-.22, 1.34], [-.38, 1.10], [-.50, .99]); ln('#15191c', .10, [-.50, .99], [-.55, .96]);
  c.fillStyle = '#c98a62'; c.beginPath(); c.arc(...P(-.38, 1.5), .10 * u, 0, 7); c.fill(); c.fillStyle = '#5fe0f0'; c.beginPath(); c.ellipse(...P(-.36, 1.56), .16 * u, .09 * u, -.25, Math.PI * .95, Math.PI * 2.05); c.fill(); c.lineCap = 'butt'; c.lineJoin = 'miter';
}
// what the rider sees of the bicycle: arms, gloves, drop bar and computer. The picture is made by tools/bike-view.c, in pixels of 1/1206 of a phone's width
const COCKPIT = { w: 1900, h: 1300, barY: 292, screenY: 156, img: null, tinted: null, key: '' };
function cockpit(shade) { // the picture darkened to match the sky; null while it loads
  const C = COCKPIT; if (!C.img) { C.img = new Image(); C.img.onload = () => { C.ok = true; dirty = true; }; C.img.src = 'data:image/webp;base64,{{data/bike-view.webp}}'; } if (!C.ok) return null;
  const key = shade.join(); if (C.key !== key) { const k = C.tinted ??= document.createElement('canvas'), g = (k.width = C.w, k.height = C.h, k.getContext('2d')); g.drawImage(C.img, 0, 0); if (shade[3]) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${key})`; g.fillRect(0, 0, C.w, C.h); } C.key = key; } return C.tinted; }
const COCKPIT_SHADE = { chuvanoite: [4, 7, 14, .70], noite: [4, 9, 20, .66], chuva: [22, 30, 38, .38], baixo: [60, 26, 8, .16], dia: [0, 0, 0, 0] };
let sway = 0;
function handlebar() {
  if (HUM.dir > 0 || swept()) return; const pic = cockpit(COCKPIT_SHADE[skyNow()] || COCKPIT_SHADE.dia); if (!pic) return; const small = W < 760, s = small ? W / 1206 : Math.min(W / 1206, Hh / 1130), run = HUM.runK != null && S.playing, push = run && !still && HUM.watts > 30 ? Math.min(1, .35 + HUM.watts / 700) : 0;
  sway += (push - sway) * .08; const t = performance.now() / 1000 * Math.PI * 1.45, x = W / 2 - HUM.yaw * W * .5 + Math.sin(t) * 5 * s * sway, y = Hh - BI - 58 - (small ? 100 : 12) + Math.sin(t * 2) * 3 * s * sway;
  c.save(); c.translate(x, y); c.rotate(Math.sin(t) * .012 * sway); c.drawImage(pic, -COCKPIT.w / 2 * s, -COCKPIT.barY * s, COCKPIT.w * s, COCKPIT.h * s); c.fillStyle = SKY().night ? '#dff6ff' : '#10181a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = NUM(Math.round(36 * s + 4)); c.fillText(nf(speedNow() * 3.6), 0, (COCKPIT.screenY - COCKPIT.barY) * s); c.restore(); c.textAlign = 'left';
}
