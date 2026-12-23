// --- human scale: a 1.75 m person who starts at the shoreline
const HUM = { on: false, view: 'pov', pace: 12, runK: null, pos: null, caught: null, arr: null, latest: null, prevSpeed: 0, dir: 1, yaw: 0, pit: 0, phase: 'menu', lead: 10, mute: false, veh: 'foot', orbit: 900, air: 'c150', bike: false, watts: 220, bk: null, fm: 'vy', cmd: 500, thr: 1, train: 'maglev', rate: 1, spd: null, idle: null, endK: null }, START = -.003;

const cellOf = q => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (km[m] <= q) a = m; else b = m; } return Math.min(a, n - 2); };
const lin = (q, i = cellOf(q)) => bedAt(i, clampN((q - km[i]) / (km[i + 1] - km[i]), 0, 1));
const wOut = {}; const depthAt = (k, q) => { const i = cellOf(q); waterAt(k * n, q, i, lin(q, i), wOut); return wOut.d; };
// position every 5 s if the person leaves at frame k0; slower uphill (Tobler's hiking function); takes the narrow bridge over water
function runPlan(k0, pace, q0 = START) {
  const pos = new Float32Array(N + 1).fill(START); let q = q0, caught = null, wall = false;
  for (let k = k0; k <= N; k++) { pos[k] = q; if (caught == null && wetOver(k, q) > .5) caught = k; if (caught != null) { q = drift(k, q); continue; }
    const slope = Math.max(0, (footZ(q - .05) - footZ(q + .05)) / 100), nx = q - pace / 3600 * FRAME * Math.exp(-3.5 * slope); if (blocked(nx)) wall = true; if (!wall) q = nx; }
  return { pos, caught, wall };
}
