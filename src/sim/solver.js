const G = 9.81;
// Grid: 100 m cells across the Serra do Mar and beach, 200 m inland, growing to 600 m offshore. x in metres, 0 = shoreline, + = ocean.
function makeGrid(prof) {
  const x = [], dx = []; let a = prof[0][0] * 1000; const end = prof[prof.length - 1][0] * 1000;
  while (a < end) { const d = a > -26000 && a < 3000 ? 100 : a < 15000 ? 200 : Math.min(600, 200 + (a - 15000) / 60); x.push(a + d / 2); dx.push(d); a += d; }
  let j = 0; const z = x.map(v => { const k = v / 1000; while (j < prof.length - 2 && prof[j + 1][0] < k) j++; const p = prof[j], q = prof[j + 1]; return p[1] + (q[1] - p[1]) * (k - p[0]) / (q[0] - p[0]); });
  const zs = z.map((v, i) => { if (x[i] > 0) return v; let lo = v, hi = v; for (let j = i; j >= 0 && x[i] - x[j] < 700; j--) { lo = Math.min(lo, z[j]); hi = Math.max(hi, z[j]); } for (let j = i; j < z.length && x[j] - x[i] < 700; j++) { lo = Math.min(lo, z[j]); hi = Math.max(hi, z[j]); }
    const flat = Math.min(1, Math.max(0, (70 - (hi - lo)) / 45)), sg = 160 + 440 * flat; let a = 0, b = 0; for (let j = Math.max(0, i - 25); j < Math.min(z.length, i + 26); j++) { if (z[j] < 0 !== v < 0) continue; const w = Math.exp(-(((x[j] - x[i]) / sg) ** 2) / 2) * dx[j]; a += w * z[j]; b += w; }
    const m = a / b; return v < 0 ? Math.min(-0.3, m) : Math.max(0.05, x[i] > -1000 ? Math.min(m, 0.15 - x[i] * 0.008) : m); }); // a real beach ramp down to the sea
  return { x: Float64Array.from(x), dx: Float64Array.from(dx), z: Float64Array.from(zs), n: x.length };
}
// What stands in the way of the water in each cell, from the towns and the vegetation of a map.
// a: frontal area per volume (1/m), Cd included; top: height in metres; keep: share still standing after deep water has passed; soft: depth at which it starts to give way
function landCover(grid, { towns = [], veg = null, tree = 0, rivers = [] } = {}) {
  const { x, n } = grid, a = new Float64Array(n), top = new Float64Array(n), keep = new Float64Array(n).fill(1), soft = new Float64Array(n).fill(4), river = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const k = x[i] / 1000; if (k > 0) continue; for (const [p, q, share] of rivers) if (k > p && k < q) river[i] = share; const t = towns.find(q => k > q[0] && k < q[1]);
    if (t) { const tall = Math.min(30, Math.max(4, t[4])); a[i] = 1.5 * 0.045 * t[5]; top[i] = tall; keep[i] = 0.25 + 0.5 * Math.min(1, Math.max(0, (tall - 9) / 20)); soft[i] = 2; continue; } // houses 12 m wide with a third of the ground built: wood is swept away, concrete stays
    const v = veg ? veg.find(q => k > q[0] && k <= q[1])?.[2] ?? 0 : tree; if (v <= 0) continue;
    if (v < 3) { a[i] = 0.02; top[i] = 1; } else { a[i] = 1.2 * 0.010; top[i] = v; keep[i] = 0.3; }
  }
  return { a, top, keep, soft, river };
}
// Drag of the bottom and of everything standing on it, as a coefficient: force per area = density x Cf x u^2.
// Bottom: Manning. Obstacles: form drag on the submerged part (Aburaya and Imamura 2002; Koshimura and others 2009). Once the water is far above them they act as a rough bed (logarithmic law).
function dragOf(h, n0, a, top) {
  const bed = G * n0 * n0 / Math.cbrt(Math.max(h, 0.1)); if (a <= 0) return bed; let c = a * Math.min(h, top) / 2;
  if (h > top) { const w = Math.min(1, (h - top) / top), cap = (0.4 / (Math.log(h / top) + 1.8)) ** 2; c = 1 / (1 / c + w / cap); }
  return bed + c;
}
// Valleys beside the line: water that finds its way around a mountain the line can only climb.
// Each way has a sill (m), a width at the sill w that opens by k metres for each metre of depth, a length L (m) and a roughness n.
// Flow: a weir at the entrance or friction along the valley, whichever lets less through. Returns m3/s, positive from a to b (levels in m).
function valleyFlow(way, a, b) {
  const up = Math.max(a, b), H = up - way.sill; if (H <= 0 || a === b) return 0; const low = Math.max(0, Math.min(a, b) - way.sill), wide = way.w + way.k * H * 0.5, drop = Math.abs(a - Math.max(b, way.sill)) || Math.abs(a - b), mid = (H + low) / 2 + 0.01;
  const weir = 1.7 * wide * H ** 1.5 * Math.sqrt(Math.max(0, 1 - (low / H) ** 1.5)), channel = wide * mid ** (5 / 3) * Math.sqrt(Math.min(Math.abs(a - b), drop) / way.L) / way.n; return Math.sign(a - b) * Math.min(weir, channel);
}
function makeSide(grid, side) {
  if (!side) return null; const { x, z, n } = grid, cells = ([p, q]) => { const o = []; for (let i = 0; i < n; i++) if (x[i] / 1000 > p && x[i] / 1000 < q) o.push(i); return o; }, A = cells(side.from), B = cells(side.to), Q = side.ways.map(() => 0);
  const level = (h, c) => { let s = 0, m = 0; for (const i of c) if (h[i] > 0.3) { s += h[i] + z[i]; m++; } return m ? s / m : null; }, bed = z[B[B.length >> 1]];
  return { step(h, dt) { const a = level(h, A), b = level(h, B) ?? bed; let sum = 0; side.ways.forEach((w, j) => { const q = a == null ? (b > w.sill ? valleyFlow(w, w.sill - 1, b) : 0) : valleyFlow(w, a, b), v = Math.max(1.5, Math.abs(q) / (w.w + 1) ** 0.5 / 400), lag = w.L / Math.min(12, v); Q[j] += (q - Q[j]) * Math.min(1, dt / lag); sum += Q[j]; });
    if (Math.abs(sum) < 1) return; const da = sum * dt / side.plain, db = sum * dt / side.lake; for (const i of A) if (h[i] > 0.3 || da < 0) h[i] = Math.max(0, h[i] - da); for (const i of B) h[i] = Math.max(0, h[i] + db); } };
}
// Rivers and canals beside the line carry the water past the houses: two flows side by side under the same slope. share: part of the width that is river, some 5 m deeper than the streets
const besideRiver = (cf, h, share) => ((1 - share) / Math.sqrt(cf) + share * (1 + 5 / Math.max(h, 0.3)) ** 1.5 / Math.sqrt(G * 0.025 ** 2 / Math.cbrt(h + 5))) ** -2;
// 1D shallow-water equations: MUSCL + hydrostatic reconstruction (Audusse), HLL flux, Heun steps, drag of ground, houses and trees, and turbulent viscosity.
function makeSolver(grid, wave) {
  const { x, dx, z, n } = grid, DRY = 0.02, cv = grid.cover || landCover(grid), most = new Float64Array(n), nu = new Float64Array(n), side = makeSide(grid, grid.side);
  const h = new Float64Array(n), q = new Float64Array(n), h0 = new Float64Array(n), q0 = new Float64Array(n);
  const u = new Float64Array(n), e = new Float64Array(n), dh = new Float64Array(n), dq = new Float64Array(n);
  const sh = new Float64Array(n), su = new Float64Array(n), se = new Float64Array(n);
  const zs = grid.z0 || z; for (let i = 0; i < n; i++) h[i] = Math.max(0, -zs[i]); // water keeps its volume when the sea floor moves
  const mm = (a, b) => a * b <= 0 ? 0 : Math.abs(a) < Math.abs(b) ? a : b;
  const depth = -z[n - 1], T = wave.T;
  const inflow = t => t < T ? wave.H * Math.sin(Math.PI * t / T) ** 2 : 0;
  let smax = 1, lo = 0;
  const findLo = () => { let i = 0; while (i < n - 1 && h[i] <= 0) i++; lo = Math.max(0, i - 3); };
  function rhs(t) {
    smax = 1;
    for (let i = lo; i < n; i++) { u[i] = h[i] > DRY ? q[i] / h[i] : 0; e[i] = h[i] + z[i]; dh[i] = dq[i] = 0; }
    for (let i = Math.max(1, lo); i < n - 1; i++) {
      if (h[i] < DRY || h[i - 1] < DRY || h[i + 1] < DRY) { sh[i] = su[i] = se[i] = 0; continue; }
      const a = 2 * dx[i] / (dx[i] + dx[i - 1]), b = 2 * dx[i] / (dx[i] + dx[i + 1]);
      sh[i] = mm((h[i] - h[i - 1]) * a, (h[i + 1] - h[i]) * b) / 2; su[i] = mm((u[i] - u[i - 1]) * a, (u[i + 1] - u[i]) * b) / 2; se[i] = mm((e[i] - e[i - 1]) * a, (e[i + 1] - e[i]) * b) / 2;
    }
    for (let i = lo ? lo + 1 : 0; i <= n; i++) {
      let hl = 0, ul = 0, zl = 0, hr = 0, ur = 0, zr = 0;
      if (i > 0) { const k = i - 1; hl = h[k] + sh[k]; ul = u[k] + su[k]; zl = e[k] + se[k] - hl; }
      if (i < n) { hr = h[i] - sh[i]; ur = u[i] - su[i]; zr = e[i] - se[i] - hr; }
      if (i === 0) { hl = hr; ul = -ur; zl = zr; }
      if (i === n) { // ocean edge: incoming simple wave, outgoing Riemann invariant passes
        const hi = depth + inflow(t), ci = Math.sqrt(G * hi), c0 = Math.sqrt(G * depth);
        const inv = -2 * (ci - c0) - 2 * ci, out = ul + 2 * Math.sqrt(G * hl), us = (inv + out) / 2, cs = (out - inv) / 4;
        zr = zl; hr = cs * cs / G; ur = us;
      }
      const zm = Math.max(zl, zr), a = Math.max(0, hl + zl - zm), b = Math.max(0, hr + zr - zm);
      let fh = 0, fq = 0;
      if (a > 1e-9 || b > 1e-9) {
        const ca = Math.sqrt(G * a), cb = Math.sqrt(G * b);
        let s1 = Math.min(ul - ca, ur - cb), s2 = Math.max(ul + ca, ur + cb);
        if (a <= 1e-9) s1 = ur - 2 * cb; if (b <= 1e-9) s2 = ul + 2 * ca;
        smax = Math.max(smax, Math.abs(s1) / (dx[Math.min(i, n - 1)] / 200), Math.abs(s2) / (dx[Math.max(i - 1, 0)] / 200));
        const f1 = a * ul, f2 = b * ur, g1 = f1 * ul + G * a * a / 2, g2 = f2 * ur + G * b * b / 2;
        if (s1 >= 0) { fh = f1; fq = g1; } else if (s2 <= 0) { fh = f2; fq = g2; }
        else { fh = (s2 * f1 - s1 * f2 + s1 * s2 * (b - a)) / (s2 - s1); fq = (s2 * g1 - s1 * g2 + s1 * s2 * (f2 - f1)) / (s2 - s1); }
      }
      if (i > 0) { const k = i - 1; dh[k] -= fh / dx[k]; dq[k] -= (fq + G / 2 * (hl * hl - a * a)) / dx[k]; }
      if (i < n) { dh[i] += fh / dx[i]; dq[i] += (fq + G / 2 * (hr * hr - b * b)) / dx[i]; }
    }
    for (let i = lo; i < n; i++) { const hl = h[i] - sh[i], hr = h[i] + sh[i], zl = e[i] - se[i] - hl, zr = e[i] + se[i] - hr; dq[i] -= G * (hl + hr) / 2 * (zr - zl) / dx[i]; }
  }
  const s = { t: 0, h, q, step(tEnd) {
    while (s.t < tEnd - 1e-6) {
      findLo(); h0.set(h); q0.set(q); rhs(s.t);
      const dt = Math.min(0.4 * 200 / smax, tEnd - s.t);
      for (let i = lo; i < n; i++) { h[i] = Math.max(0, h[i] + dt * dh[i]); q[i] = h[i] > DRY ? q[i] + dt * dq[i] : 0; }
      rhs(s.t + dt);
      for (let i = lo; i < n; i++) {
        h[i] = Math.max(0, (h0[i] + h[i] + dt * dh[i]) / 2);
        if (h[i] <= DRY) { q[i] = 0; continue; }
        q[i] = (q0[i] + q[i] + dt * dq[i]) / 2;
        const H = h[i], u0 = Math.abs(q[i]) / H; let ob = cv.a[i]; if (ob > 0) { if (H > most[i]) most[i] = H; ob *= 1 - (1 - cv.keep[i]) * Math.min(1, Math.max(0, (most[i] - cv.soft[i]) / 4)); }
        let cf = dragOf(H, x[i] > 0 ? 0.025 : 0.045, ob, cv.top[i]); if (cv.river[i] > 0) cf = besideRiver(cf, H, cv.river[i]); q[i] /= 1 + dt * cf * u0 / Math.max(H, 0.05);
        nu[i] = x[i] < 20000 ? 0.067 * Math.sqrt(cf) * u0 * H * H : 0; // turbulent viscosity (0.067 x friction velocity x depth) times depth
      }
      // neighbouring water at different speeds drags on each other
      let fl = 0; for (let i = Math.max(1, lo); i < n && x[i] < 20000; i++) { let f = 0; if (h[i] > 0.1 && h[i - 1] > 0.1) { const d = (dx[i] + dx[i - 1]) / 2, hm = Math.min(h[i], h[i - 1]); f = Math.min((nu[i] + nu[i - 1]) / 2 / d, 0.2 * hm * d / dt) * (q[i] / h[i] - q[i - 1] / h[i - 1]); } q[i - 1] += dt * (f - fl) / dx[i - 1]; fl = f; }
      if (side) side.step(h, dt); s.t += dt;
    }
  } };
  return s;
}
// Thrust earthquake: rupture size from magnitude (Strasser et al. 2010), sea-floor shift from the 2D elastic dislocation solution.
// The fault dips landward, as in subduction zones. dist and depth in km; dist = epicentre to shoreline.
function quakeFault({ dist, depth, M }) {
  const dip = 15 * Math.PI / 180, L = 10 ** (-2.477 + 0.585 * M), w = Math.min(285, 10 ** (-0.882 + 0.351 * M)), // width saturates: below that the rock is too hot to break
     slip = 10 ** (1.5 * M + 9.1) / (4e10 * L * w * 1e6);
  const top = Math.max(1, depth - w / 2 * Math.sin(dip)), up = (depth - top) / Math.tan(dip); // horizontal distance from hypocentre to upper tip
  return { dip, L, W: w, slip, x1: dist + up, d1: top, x2: dist + up - w * Math.cos(dip), d2: top + w * Math.sin(dip), spread: Math.sqrt(L / (L + dist)) };
}
function applyQuake(grid, quake) {
  const f = quakeFault(quake), sn = Math.sin(f.dip), cs = Math.cos(f.dip), g = q => sn * (Math.atan(q) + q / (1 + q * q)) + cs / (1 + q * q);
  if (quake.tide) for (let i = 0; i < grid.n; i++) grid.z[i] = grid.x[i] < 0 ? Math.max(0.05, grid.z[i] - quake.tide) : grid.z[i] - quake.tide; // high tide: heights are then counted from the raised sea
  grid.z0 = grid.z.slice(); let up = 0, down = 0;
  for (let i = 0; i < grid.n; i++) { const k = grid.x[i] / 1000, u = f.slip * f.spread / Math.PI * (g((f.x1 - k) / f.d1) - g((f.x2 - k) / f.d2)); grid.z[i] += u; up = Math.max(up, u); down = Math.min(down, u); }
  return { ...f, up, down };
}
// Runs one scenario; calls onFrame(k, h) every FRAME seconds and returns the summary.
const FRAME = 5;
function runScenario(grid, wave, hours, onFrame, site) {
  // site.gate: km of the divide that must be crossed before anything behind it counts as reached; site.stops: km of the places to watch
  const s = makeSolver(grid, wave), { x, z, n } = grid, top = new Float32Array(n).fill(-9999);
  const ib = x.findIndex(v => v >= 300), ks = site.stops.map(k => x.findIndex(v => v >= k * 1000)), ig = site.gate == null ? 0 : x.findIndex(v => v >= site.gate * 1000), h0 = Float64Array.from(s.h), N = Math.round(hours * 3600 / FRAME);
  const ridge = new Float64Array(n); for (let i = n - 1, m = 0; i >= 0; i--) { if (x[i] < 0) m = Math.max(m, z[i]); ridge[i] = m; } // highest ground between i and the beach
  const sd = grid.side, iB = sd ? x.findIndex(v => v >= sd.to[1] * 1000) : 0; let iR = 0, over = !sd; if (sd) for (let i = iB; x[i] < sd.from[0] * 1000; i++) if (!iR || z[i] > z[iR]) iR = i; // until the crest is wet, water behind it came around
  const r = { over, run: 0, reach: 0, tPeak: 0, beach: 0, stops: ks.map(i => ({ d: 0, t: 0, water: h0[i] > 0 || !!sd && x[i] > sd.to[0] * 1000 && x[i] < sd.to[1] * 1000 })), gate: ig === 0, N, top, runK: new Float32Array(N + 1), reachK: new Float32Array(N + 1) };
  function* go() {
    for (let k = 1; k <= N; k++) {
      s.step(k * FRAME);
      if (!r.gate && s.h[ig] > 0.3) r.gate = true;
      if (!over && s.h[iR] > 0.3) over = r.over = true; let lead = over ? r.gate ? 0 : ig : iR; while (lead < n - 1 && !(s.h[lead] > 0.3 && h0[lead] < 0.05)) lead++;
      const e = Math.max(s.h[lead] + z[lead], ridge[lead]);
      if (x[lead] < 0 && e > r.run) { r.run = e; r.tPeak = k; }
      if (-x[lead] / 1000 > r.reach) r.reach = -x[lead] / 1000;
      r.beach = Math.max(r.beach, s.h[ib] + z[ib]);
      ks.forEach((i, j) => { const w = r.stops[j], d = s.h[i] - h0[i]; if (d > (w.water ? 0.5 : 0.3) && (r.gate || i > ig)) { w.d = Math.max(w.d, d); w.t ||= k; } });
      for (let i = 0; i < n; i++) if (s.h[i] > 0.3) top[i] = Math.max(top[i], s.h[i] + z[i]);
      r.runK[k] = r.run; r.reachK[k] = r.reach;
      if (onFrame) onFrame(k, s.h, s.q);
      yield k;
    }
  }
  return { r, go };
}
// Visual history derived from the flow: velocity, foam (made where the front breaks) and mud (picked up on land), both carried by the current.
function makeFx(grid, N) {
  const { x, dx, z, n } = grid, u8 = () => new Uint8Array((N + 1) * n), vel = new Int16Array((N + 1) * n), foam = u8(), mud = u8();
  let F = new Float32Array(n), M = new Float32Array(n), F2 = new Float32Array(n), M2 = new Float32Array(n);
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  return { vel, foam, mud, add(k, h, q) {
    for (let i = 0; i < n; i++) {
      if (h[i] < 0.1) { F2[i] = M2[i] = 0; continue; }
      const u = q[i] / h[i], p = Math.min(n - 1, Math.max(0, i - u * FRAME / dx[i])), j = Math.min(n - 2, p | 0), t = p - j;
      const l = i > 0 && h[i - 1] > 0.1 ? i - 1 : i, m = i < n - 1 && h[i + 1] > 0.1 ? i + 1 : i;
      const steep = Math.abs(h[m] + z[m] - h[l] - z[l]) / h[i], fr = Math.abs(u) / Math.sqrt(9.81 * h[i]), edge = i > 0 && h[i - 1] < 0.1 ? 1 : 0;
      const src = cl((Math.abs(u) - 1) / 3) * Math.max(cl((steep - 0.06) / 0.2), cl((fr - 0.75) / 0.6), edge);
      F2[i] = Math.max(src, (F[j] * (1 - t) + F[j + 1] * t) * 0.982);
      const mm = M[j] * (1 - t) + M[j + 1] * t, tgt = x[i] < 2500 ? cl((2500 - x[i]) / 3500) * cl(Math.abs(u) / 3) * Math.min(1, Math.max(0.3, 40 / h[i])) : 0;
      M2[i] = Math.max(mm * 0.9985, mm + (tgt - mm) * 0.12);
      vel[k * n + i] = Math.max(-32000, Math.min(32000, u * 80)); foam[k * n + i] = F2[i] * 255; mud[k * n + i] = cl(M2[i]) * 255;
    }
    [F, F2] = [F2, F]; for (let i = 1; i < n - 1; i++) M[i] = h[i - 1] > 0.1 && h[i + 1] > 0.1 ? M2[i] * 0.7 + (M2[i - 1] + M2[i + 1]) * 0.15 : M2[i]; // mud diffuses a little
  } };
}
