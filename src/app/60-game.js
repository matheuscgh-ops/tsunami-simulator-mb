// --- human scale: a 1.75 m person who starts at the shoreline
const HUM = { on: false, view: 'pov', pace: 12, runK: null, pos: null, caught: null, arr: null, latest: null, prevSpeed: 0, dir: 1, yaw: 0, pit: 0, phase: 'menu', lead: 10, mute: false, veh: 'foot', orbit: 900, air: 'c150', fm: 'vy', cmd: 500, thr: 1, train: 'maglev', rate: 1, spd: null, idle: null, endK: null }, START = -.003;

const cellOf = q => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (km[m] <= q) a = m; else b = m; } return Math.min(a, n - 2); };
const lin = (q, i = cellOf(q)) => bedAt(i, clampN((q - km[i]) / (km[i + 1] - km[i]), 0, 1));
const wOut = {}; const depthAt = (k, q) => { const i = cellOf(q); waterAt(k * n, q, i, lin(q, i), wOut); return wOut.d; };
// position every 5 s if the person leaves at frame k0; slower uphill (Tobler's hiking function), stops at open water
function runPlan(k0, pace, q0 = START) {
  if (HUM.veh === 'train') return trainPlan(k0);
  const pos = new Float32Array(N + 1).fill(START); let q = q0, caught = null, wall = false;
  for (let k = k0; k <= N; k++) { pos[k] = q; if (caught == null && depthAt(k, q) > .5) caught = k;
    if (caught != null) { const c = cellOf(q), o = k * n, u = fx ? (frames[o + c] > .1 ? fx.vel[o + c] : fx.vel[o + c + 1]) / 80 : 0; if (depthAt(k, q) > .3) q = clampN(q + u * FRAME / 1000, km[0], 40); continue; } // swept along by the current
    const i = cellOf(q), slope = Math.max(0, (z[i] - z[i + 1]) / ((km[i + 1] - km[i]) * 1000)), nx = q - pace / 3600 * FRAME * Math.exp(-3.5 * slope); if (z0[cellOf(nx)] < -.5 && nx < -.2) wall = true; if (!wall && nx > km[0]) q = nx; }
  return { pos, caught, wall };
}
