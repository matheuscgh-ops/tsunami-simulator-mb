// Longitudinal point mass for each plane, SI units. T(v, sig): thrust in newtons at airspeed v and density ratio sig, at full power.
// Cessna 150M at 1,600 lb, on the handbook: 109 kt at sea level, 670 ft/min, 735 ft ground roll, 48 kt stall.
// A320 at 70 t: 145 kt after takeoff, then 175 kt climbing some 2,500 ft/min (Skybrary). F-22: weight, thrust and span from the US Air Force; drag and speeds are estimates.
// vy, vx: climb speeds in kt; vfe: above this the flaps are in; acc: how fast the climb rate can change; up: steepest climb as a share of the airspeed; g: load that breaks it; seen: length drawn from the side
const PLANES = {
  c150: { name: 'Cessna 150', sub: 'até 201 km/h', m: 726, S: 14.8, cd0: .034, k: .0606, clmax: 1.60, vr: 25.7, vne: 72.5, vy: 68, vx: 61, T: (v, s) => Math.max(0, 1700 - 8.6 * v - .0457 * v * v) * (1.132 * s - .132), acc: 3.2, up: .38, top: 9, g: 5.7, cla: 4.6, roll: .045, cdg: .042, dial: 150, arc: [48, 107, 141], alt: 1000, vs: 2000, cmd: [1200, 50, 500], orbit: 900, L: 7.3, note: 'Cessna 150M no peso máximo, com motor de 100 hp.' },
  a320: { name: 'Airbus A320', sub: 'até 648 km/h', m: 70000, S: 122.6, cd0: .022, k: .042, clmax: 1.45, flap: [.95, .032], vfe: 205, vr: 72, vne: 180, vy: 175, vx: 150, T: (v, s) => 236000 * (1 - .00265 * v + 3.6e-6 * v * v) * s ** .75, acc: 3, up: .22, top: 24, g: 3.75, cla: 5.2, roll: .02, cdg: .05, dial: 400, arc: [125, 300, 350], alt: 10000, vs: 6000, cmd: [6000, 100, 2000], orbit: 0, L: 37.6, note: 'Airbus A320 com 70 toneladas e dois motores a jato. Corre 1 km até sair do chão.' },
  f22: { name: 'F-22 Raptor', sub: 'passa do som', m: 27900, S: 78, cd0: .018, k: .13, clmax: 1.65, vr: 68, vne: 412, vy: 350, vx: 250, T: (v, s) => 312000 * (.93 + .00055 * v) * s ** .8, wave: .030, acc: 45, up: .93, top: 330, g: 13.5, cla: 3.4, roll: .025, cdg: .03, dial: 900, arc: [120, 700, 800], alt: 10000, vs: 60000, cmd: [40000, 1000, 10000], orbit: 0, L: 18.9, note: 'F-22 com o pós-combustor ligado. Empurra mais do que pesa, então sobe quase na vertical. O arrasto e as velocidades são estimativas.' } };
const AC = () => PLANES[HUM.air];
const airRho = h => 1.225 * Math.pow(1 - 2.25577e-5 * Math.max(-500, h), 4.2559), KT = .514444, FPM2 = .00508;
const newFlight = x => ({ x, h: 0, v: 0, vs: 0, air: false, stall: 0, thr: 1, cmd: 500, mode: 'vy', gu: 0, gw: 0, g: 1, aw: 0, mach: 0, ax: 0, th: 0, maxH: 0, over: null, trail: [], t: 0 });
// one small step. gust: { u, w } wind along the flight path (+ = tailwind) and upward, m/s
function flyOnce(f, dt, ground, gust, circle, P = AC()) {
  const rho = airRho(f.h), sig = rho / 1.225, W = P.m * 9.81, v = Math.max(1, f.v), q = .5 * rho * v * v, n = circle ? 1.155 : 1, ias = v * Math.sqrt(sig), out = P.flap ? clampN((P.vfe - ias / KT) / 25, 0, 1) : 0, clmax = P.clmax + (P.flap ? P.flap[0] * out : 0);
  const T = P.T(v, sig) * Math.max(0, f.thr * 1.06 - .06) - (f.thr < .08 ? W * .0084 : 0), vstall = Math.sqrt(2 * W * n / (rho * P.S * clmax)), mach = f.mach = v / Math.sqrt(401.9 * (288.15 - .0065 * clampN(f.h, 0, 11000)));
  f.v = Math.max(0, f.v - (gust.u - f.gu)); f.gu = gust.u; f.gw = gust.w; // a sudden tailwind takes airspeed away
  if (!f.air) {
    const lift = Math.min(1, q * .55 * P.S / W), D = q * P.S * P.cdg + P.roll * W * (1 - lift); f.v = Math.max(0, f.v + (T - (f.v > .2 || T > .05 * W ? D : T)) / P.m * dt); f.h = ground; f.vs = 0; f.g = 1; f.aw = gust.w; f.th = f.v > P.vr ? .08 : 0;
    if (f.v > Math.max(P.vr, vstall * 1.06) && f.mode !== 'hold0') f.air = true; f.x -= (f.v + gust.u) * dt / 1000 * 1; if (f.air) f.vs = .3; f.ias = ias; f.vst = vstall; return; }
  const cd = P.cd0 + (P.flap ? P.flap[1] * out : 0) + (P.wave || 0) * clampN((mach - .9) / .2, 0, 1), D = q * P.S * cd + P.k * (n * W) ** 2 / (q * P.S), tgt = f.mode === 'vy' ? P.vy * KT : f.mode === 'vx' ? P.vx * KT : 0;
  if (f.v < vstall) f.stall = 2.2; else if (f.stall > 0 && f.v > vstall * 1.12) f.stall = Math.max(0, f.stall - dt * 2);
  let want = tgt ? v * ((T - D) / W - clampN((tgt - ias) * .22, -1.4, 1.4) / 9.81 * (P.up > .5 ? 3 : 1)) : f.cmd * FPM2; if (tgt) want = Math.min(want, P.top); if (f.stall > 0) want = -11; want = clampN(want, -v * .45, v * P.up);
  f.vs += clampN(want - f.vs, -P.acc * dt, P.acc * dt); const sg = clampN(f.vs / v, -.6, Math.max(.6, P.up)); f.v = Math.max(8, f.v + ((T - D) / P.m - 9.81 * sg) * dt);
  // a change of vertical wind is felt as weight: the wing needs about a second to follow it
  f.aw += (gust.w - f.aw) * Math.min(1, dt / .8); f.g = n + .7 * rho * v * P.cla * (gust.w - f.aw) * P.S / (2 * W); if (Math.abs(f.g) > P.g) f.over = 'ar';
  const cl = clampN(n * W / (q * P.S), 0, 1.6); f.th = Math.asin(sg) + (cl - .35) / 5.2; f.h += (f.vs + gust.w) * dt; if (!circle) f.x -= (f.v * Math.cos(Math.asin(sg)) + gust.u) * dt / 1000; f.ias = ias; f.vst = vstall;
  if (f.h <= ground) { const sink = -(f.vs + gust.w); if (sink < 3 && f.th > -.05 && ground < 30) { f.air = false; f.h = ground; } else f.over = 'terra'; }
}

let FL = null; const plane = () => HUM.on && HUM.veh === 'plane', KTS = v => nf(v / KT), FTM = v => nf(Math.round(v / FPM2 / 10) * 10), CITY = () => RAIL.to, HOLD = -4;
const topWater = q => { const d = depthAt(Math.min(N, Math.floor(S.k)), q); return d > .5 ? lin(q) + d : -1e4; };
// The air over the cut. Water that rises pushes the air out of its place and water that falls pulls it back, so every cell of the simulation is a small source of air:
// the flow is the sum of all of them (potential flow over the half plane), which takes in the front, the surge that climbs the mountain and the water that comes back.
// On top of that: air dragged along by the current near its surface, wind that has to climb the slopes, pressure from Bernoulli in the frame of the wave, and turbulence where the wind shears.
// Returns { u: wind inland, w: wind upward, dp: change of pressure (Pa), s: strength of the gusts } in m/s. x in km, h in metres above sea level.
const airOf = { k: -1, src: null, y: null, c: 0, f: null };
function airSources() {
  const k = clampN(Math.floor(S.k), 0, N - 3); if (airOf.k === k && airOf.of === frames) return airOf; if (!airOf.src || airOf.src.length !== n) { airOf.src = new Float32Array(n); airOf.y = new Float32Array(n); }
  const a = Math.max(0, k - 1), dt = (k + 2 - a) * FRAME; for (let i = 0; i < n; i++) { const w = grid.dx[i]; airOf.src[i] = (frames[(k + 2) * n + i] - frames[a * n + i]) / dt * w / Math.PI; airOf.y[i] = z[i] + frames[k * n + i]; }
  const f1 = frontKm(k), f2 = frontKm(Math.min(N, k + 6)); airOf.f = f1; airOf.c = f1 != null && f2 != null ? Math.max(0, (f1 - f2) * 1000 / 30) : 0; airOf.k = k; airOf.of = frames; return airOf; }
function waveAir(x, h) {
  const o = { u: 0, w: 0, dp: 0, s: 0 }; if (!frames || !res) return o; const A = airSources(), X = x * 1000, i0 = cellOf(x); let u = 0, w = 0;
  for (let i = 0; i < n; i++) { const q = A.src[i]; if (q > -.02 && q < .02) continue; const dx = grid.x[i] - X, dz = Math.abs(h - A.y[i]) + 8, r2 = dx * dx + dz * dz + grid.dx[i] ** 2 / 6; u += q * dx / r2; w += q * dz / r2; }
  const top = Math.max(z[i0], A.y[i0]), up = Math.max(0, h - top), wet = frames[A.k * n + i0] > .5, cur = wet && fx ? -fx.vel[A.k * n + i0] / 80 : 0; u += .6 * (cur - clampN(u, -20, 20) * .3) * Math.exp(-up / 180) * (wet ? 1 : 0);
  u = clampN(u, -130, 130); w = clampN(w, -80, 80); const slope = clampN((lin(clampN(x - .35, km[0], 0)) - lin(clampN(x + .35, km[0], km[n - 1]))) / 700, -.7, .7), near = Math.exp(-up / 700); w += u * slope * near;
  o.u = u; o.w = w; const V2 = u * u + w * w; o.dp = airRho(h) * (A.c * u - V2 / 2); o.s = (.10 + .5 * Math.abs(slope) * near) * Math.abs(u) + .16 * Math.abs(w); return o; }
// gusts: noise that remembers for as long as the plane takes to cross an eddy of some 150 m
const gustNow = { u: 0, w: 0 }; function roughen(o, v, dt) { const a = Math.exp(-dt * Math.max(20, v) / 150), b = Math.sqrt(1 - a * a), g = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2; gustNow.u = gustNow.u * a + g() * b * o.s; gustNow.w = gustNow.w * a + g() * b * o.s * .7; return { ...o, u: o.u + gustNow.u, w: o.w + gustNow.w, mu: o.u, mw: o.w }; }
const orbiting = () => FL && FL.air && HUM.orbit > 0 && !FL.left && FL.x <= HOLD;
function flyStep(sec) {
  if (!FL || FL.over) return; const m = Math.max(1, Math.ceil(sec / .05)), dt = sec / m, air = waveAir(FL.x, FL.h);
  for (let i = 0; i < m && !FL.over; i++) { if (FL.h >= HUM.orbit && FL.x <= HOLD) FL.left = true; FL.gust = roughen(air, FL.v, dt); flyOnce(FL, dt, lin(FL.x), FL.gust, orbiting()); FL.t += dt; if (FL.ias > AC().vne * 1.08) FL.over = 'vne'; if (FL.h < topWater(FL.x) + 1) FL.over = 'agua'; else if (FL.x <= CITY()) FL.over = 'ok'; }
  FL.maxH = Math.max(FL.maxH, FL.h); const l = FL.trail[FL.trail.length - 1]; if (!l || Math.abs(l[0] - FL.x) > .08 || Math.abs(l[1] - FL.h) > 15) FL.trail.push([FL.x, FL.h]);
}
// margin over the ground ahead if the present climb angle is kept; the first ridge is what matters
function ahead() { if (!FL || !FL.air) return null; const vg = Math.max(15, FL.v), g = (FL.vs + (FL.gust?.mw || 0)) / vg, h0 = orbiting() ? HUM.orbit : FL.h, far = S.site ? Math.max(FL.x - 15, CITY() - 0) : -20; let m = 1e9, at = 0; for (let q = FL.x - .15; q > far; q -= .1) { const e = h0 + (FL.x - q) * 1000 * g - lin(q) - site.tree; if (e < m) { m = e; at = q; } } return !S.site && FL.x < -18.6 ? { past: true } : { m, at, g, h0 }; }
