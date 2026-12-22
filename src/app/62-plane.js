// Cessna 150M at 1,600 lb, longitudinal point mass, calibrated on the handbook: 109 kt at sea level, 670 ft/min, 735 ft ground roll, 48 kt stall, 14,000 ft ceiling
const AC = { m: 726, S: 14.8, cd0: .034, k: .0606, clmax: 1.60, vr: 25.7, vne: 72.5 };
const airRho = h => 1.225 * Math.pow(1 - 2.25577e-5 * Math.max(-500, h), 4.2559), KT = .514444, FPM2 = .00508;
const newFlight = x => ({ x, h: 0, v: 0, vs: 0, air: false, stall: 0, thr: 1, cmd: 500, mode: 'vy', gu: 0, gw: 0, ax: 0, th: 0, maxH: 0, over: null, trail: [], t: 0 });
// one small step. gust: { u, w } wind along the flight path (+ = tailwind) and upward, m/s
function flyOnce(f, dt, ground, gust, circle) {
  const rho = airRho(f.h), sig = rho / 1.225, W = AC.m * 9.81, v = Math.max(1, f.v), q = .5 * rho * v * v, n = circle ? 1.155 : 1;
  const T = Math.max(0, 1700 - 8.6 * v - .0457 * v * v) * (1.132 * sig - .132) * Math.max(0, f.thr * 1.06 - .06) - (f.thr < .08 ? 60 : 0), ias = v * Math.sqrt(sig), vstall = Math.sqrt(2 * W * n / (rho * AC.S * AC.clmax));
  f.v = Math.max(0, f.v - (gust.u - f.gu)); f.gu = gust.u; f.gw = gust.w; // a sudden tailwind takes airspeed away
  if (!f.air) {
    const lift = Math.min(1, q * .55 * AC.S / W), D = q * AC.S * .042 + .045 * W * (1 - lift); f.v = Math.max(0, f.v + (T - (f.v > .2 || T > .05 * W ? D : T)) / AC.m * dt); f.h = ground; f.vs = 0; f.th = f.v > AC.vr ? .08 : 0;
    if (f.v > Math.max(AC.vr, vstall * 1.06) && f.mode !== 'hold0') f.air = true; f.x -= (f.v + gust.u) * dt / 1000 * 1; if (f.air) f.vs = .3; f.ias = f.v * Math.sqrt(sig); f.vst = vstall; return; }
  const D = q * AC.S * AC.cd0 + AC.k * (n * W) ** 2 / (q * AC.S), tgt = f.mode === 'vy' ? 68 * KT : f.mode === 'vx' ? 61 * KT : 0;
  if (f.v < vstall) f.stall = 2.2; else if (f.stall > 0 && f.v > vstall * 1.12) f.stall = Math.max(0, f.stall - dt * 2);
  let want = tgt ? v * ((T - D) / W - clampN((tgt - ias) * .22, -1.4, 1.4) / 9.81) : f.cmd * FPM2; if (tgt) want = Math.min(want, 9); if (f.stall > 0) want = -11; want = clampN(want, -v * .45, v * .38);
  f.vs += clampN(want - f.vs, -3.2 * dt, 3.2 * dt); const sg = clampN(f.vs / v, -.6, .6); f.v = Math.max(8, f.v + ((T - D) / AC.m - 9.81 * sg) * dt);
  const cl = clampN(n * W / (q * AC.S), 0, 1.6); f.th = Math.asin(sg) + (cl - .35) / 5.2; f.h += (f.vs + gust.w) * dt; if (!circle) f.x -= (f.v * Math.cos(Math.asin(sg)) + gust.u) * dt / 1000; f.ias = ias; f.vst = vstall;
  if (f.h <= ground) { const sink = -(f.vs + gust.w); if (sink < 3 && f.th > -.05 && ground < 30) { f.air = false; f.h = ground; } else f.over = 'terra'; }
}

let FL = null; const plane = () => HUM.on && HUM.veh === 'plane', KTS = v => nf(v / KT), FTM = v => nf(Math.round(v / FPM2 / 10) * 10), CITY = () => RAIL.to, HOLD = -4;
const topWater = q => { const d = depthAt(Math.min(N, Math.floor(S.k)), q); return d > .5 ? lin(q) + d : -1e4; };
// Air pushed by the wave: a wall of water H tall moving at c shoves air ahead of it and lifts it over its crest; pressure rises in front of the face. An estimate, fading over a distance of about H.
function waveAir(x, h) {
  const k = clampN(Math.floor(S.k), 0, N - 13), f = frontSmooth(), f2 = frontKm(k + 6), f1 = frontKm(k), o = { u: 0, w: 0, dp: 0 }; if (f == null || f1 == null || f2 == null) return o; const c = Math.max(0, (f1 - f2) * 1000 / 30); let H = 0; for (let q = f; q < f + 2; q += .1) H = Math.max(H, topWater(q) - Math.max(0, lin(q)));
  if (c < 4 || H < 3) return o; const s = (f - x) * 1000 / H, z1 = h - Math.max(0, lin(x)), fade = Math.exp(-Math.max(0, z1 - H) / H); if (s < -6) return o;
  o.u = clampN(.5 * c * Math.exp(-Math.max(0, s) / 1.2) * fade, 0, 40); o.w = clampN(.5 * c * Math.exp(-(((s - .2) / .9) ** 2)) * fade * Math.min(1, z1 / H + .1), 0, 28); o.dp = .5 * airRho(h) * c * c / (1 + 4 * s * s) * fade; return o;
}
const orbiting = () => FL && FL.air && HUM.orbit > 0 && !FL.left && FL.x <= HOLD;
function flyStep(sec) {
  if (!FL || FL.over) return; const m = Math.max(1, Math.ceil(sec / .05)), dt = sec / m; FL.gust = waveAir(FL.x, FL.h);
  for (let i = 0; i < m && !FL.over; i++) { if (FL.h >= HUM.orbit && FL.x <= HOLD) FL.left = true; flyOnce(FL, dt, lin(FL.x), FL.gust, orbiting()); FL.t += dt; if (FL.ias > AC.vne * 1.08) FL.over = 'vne'; if (FL.h < topWater(FL.x) + 1) FL.over = 'agua'; else if (FL.x <= CITY()) FL.over = 'ok'; }
  FL.maxH = Math.max(FL.maxH, FL.h); const l = FL.trail[FL.trail.length - 1]; if (!l || Math.abs(l[0] - FL.x) > .08 || Math.abs(l[1] - FL.h) > 15) FL.trail.push([FL.x, FL.h]);
}
// margin over the ground ahead if the present climb angle is kept; the first ridge is what matters
function ahead() { if (!FL || !FL.air) return null; const vg = Math.max(15, FL.v), g = (FL.vs + (FL.gust?.w || 0)) / vg, h0 = orbiting() ? HUM.orbit : FL.h, far = S.site ? Math.max(FL.x - 15, CITY() - 0) : -20; let m = 1e9, at = 0; for (let q = FL.x - .15; q > far; q -= .1) { const e = h0 + (FL.x - q) * 1000 * g - lin(q) - site.tree; if (e < m) { m = e; at = q; } } return !S.site && FL.x < -18.6 ? { past: true } : { m, at, g, h0 }; }
