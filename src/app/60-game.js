// --- human scale: a 1.75 m person who starts at the shoreline
const HUM = { on: false, view: 'pov', pace: 12, runK: null, pos: null, caught: null, arr: null, latest: null, prevSpeed: 0, dir: 1, yaw: 0, pit: 0, phase: 'menu', lead: 10, mute: false, veh: 'foot', orbit: 900, air: 'c150', bike: false, watts: 220, bk: null, fm: 'vy', cmd: 500, thr: 1, train: 'maglev', rate: 1, spd: null, idle: null, endK: null }, START = -.003;

const cellOf = q => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (km[m] <= q) a = m; else b = m; } return Math.min(a, n - 2); };
const lin = (q, i = cellOf(q)) => bedAt(i, clampN((q - km[i]) / (km[i + 1] - km[i]), 0, 1));
// position every 5 s if the person leaves at frame k0; slower uphill (Tobler's hiking function); takes the narrow bridge over water
function runPlan(k0, pace, q0 = START, b0 = 1) {
  return journey(k0, q0, b0, (s, q, w, dt) => { const slope = Math.max(0, (footZ(q - .05) - footZ(q + .05)) / 100 / longer(q)); return s.v = pace / 3.6 * Math.exp(-3.5 * slope) * w.slow; });
}
// --- in the water. Adults keep their feet while depth x speed of the water past them stays under some 0.6 to 1.7 m2/s (flume tests), and not much above the waist.
// Water never knocks down at the first touch: it slows the legs, and balance (1 to 0) is lost the faster the worse it gets, and comes back in shallow water.
const WADE = { flow: .8, deep: 1.1, safe: .5, lose: 10, back: 8 };
const wade = { d: 0, u: 0, slow: 1 };
function wadeAt(kf, q) { const d = Math.max(0, wetOver(kf, q)); wade.d = d; wade.u = d > 0 ? -flowAt(kf, q) : 0; wade.slow = 1 / (1 + (d / .45) ** 1.3); return wade; }
const loadOf = (w, v, bike) => (w.d * Math.abs(w.u - v) / WADE.flow + (w.d / WADE.deep) ** 2) * (bike ? 1.3 : 1);
function balance(b, load, dt) { return load > WADE.safe ? b - Math.min(.3, (load - WADE.safe) / WADE.lose) * dt : Math.min(1, b + dt / WADE.back); }
// goes through the frames; step(state, q, water, dt) gives the traveller's own speed in m/s. Half-second steps while there is water about
function journey(k0, q0, b0, step, bike = false, s = {}, log = null) {
  const pos = new Float32Array(N + 1).fill(q0), bal = new Float32Array(N + 1).fill(b0); let q = q0, b = b0, caught = s.down ? Math.floor(k0) : null, wall = false;
  for (let k = Math.floor(k0); k <= N; k++) {
    pos[k] = q; bal[k] = b; if (log) log(k, s); if (k === N) break; const E = edgeAt(k), near = caught != null || !E.s || q > E.e - .4 || wetOver(k, q) > 0, m = near ? 10 : bike ? 5 : 1, dt = FRAME / m;
    for (let j = 0; j < m; j++) { const kf = k + j / m; if (near) wadeAt(kf, q); else { wade.d = wade.u = 0; wade.slow = 1; }
      if (caught != null) { q = clampN(q - wade.u * clampN(wade.d / .5, 0, 1) * dt / 1000, km[0], 40); s.v = 0; continue; }
      const v = wall ? 0 : step(s, q, wade, dt), nx = q - (v + .2 * wade.u * clampN(wade.d / .6, 0, 1)) * dt / 1000 / longer(q); if (v > 0 && blocked(nx)) { wall = true; s.v = 0; } else q = Math.min(nx, .03);
      if (near) { b = balance(b, loadOf(wade, v, bike), dt); if (b <= 0) { b = 0; caught = k + 1; } } }
  }
  return { pos, bal, caught, wall };
}
