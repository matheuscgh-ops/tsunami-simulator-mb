// --- the edge of the water on land, as one continuous line in time.
// The solver works with 100 m cells and is recorded every 5 s, so its edge advances cell by cell. Here that edge is placed inside its cell by volume,
// smoothed over about 20 s, and given a sloping tongue that rises from nothing to the depth behind it. Everything that touches the water on land uses this.
const TONGUE = { slope: 90, min: 160, max: 500, sigma: 4 }; // metres of tongue for each metre of depth behind it, and its limits; sigma in frames of 5 s
let shoreline = null, shoreOf = null;
function shore() {
  if (!res || !frames || !fx) return null; if (shoreOf === frames) return shoreline; shoreOf = frames; const T = .05, iS = km.findIndex(v => v >= 0), F = () => new Float32Array(N + 1), raw = F().fill(NaN), dry = F(), S0 = { e: F().fill(NaN), dry: F(), L: F(), D: F(), U: F() }, w = {};
  for (let k = 0; k <= N; k++) { const o = k * n; if (!(frames[o + iS] > T)) continue; let i = iS; while (i > 0 && frames[o + i - 1] > T) i--; const dx = grid.dx[i] / 1000, full = clampN(frames[o + i] / Math.max(.1, frames[o + i + 1] + z[i + 1] - z[i]), .02, 1); raw[k] = km[i] + dx / 2 - full * dx; let j = i; while (j < iS && !(frames[j] > T)) j++; dry[k] = Math.max(0, km[j] - grid.dx[j] / 2000 - raw[k]); }
  const wide = F().fill(TONGUE.sigma), JUMP = 1.5; for (let k = 0; k <= N; k++) { let m = 0; for (let j = Math.max(1, k - 8); j <= Math.min(N, k + 8); j++) { const d = Math.abs(raw[j] - raw[j - 1]); if (d < JUMP) m = Math.max(m, d); } wide[k] = clampN(.45 / Math.max(m, .01), .6, TONGUE.sigma); } // a fast front crosses many cells between frames and needs less
  const R = TONGUE.sigma * 3, blur = (src, out) => { for (let k = 0; k <= N; k++) { if (Number.isNaN(raw[k])) { out[k] = src === raw ? NaN : 0; continue; } let a = 0, b = 0; for (let j = Math.max(0, k - R); j <= Math.min(N, k + R); j++) { if (Number.isNaN(raw[j]) || Math.abs(raw[j] - raw[k]) > JUMP * (Math.abs(j - k) + 1)) continue; const g = Math.exp(-(((j - k) / wide[k]) ** 2) / 2); a += g * src[j]; b += g; } out[k] = a / b; } };
  blur(raw, S0.e); blur(dry, S0.dry); const L = F(), D = F(), at = (k, q) => { const i = cellOf(q); waterAt(k * n, q, i, lin(q, i), w); return w.d; };
  for (let k = 0; k <= N; k++) if (S0.dry[k] > 0) { L[k] = clampN(at(k, S0.e[k] + .15) * TONGUE.slope, TONGUE.min, TONGUE.max); D[k] = at(k, S0.e[k] + L[k] / 1000); }
  blur(L, S0.L); blur(D, S0.D); for (let k = 0; k < N; k++) { const u = (S0.e[k + 1] - S0.e[k]) * 1000 / FRAME; S0.U[k] = Math.abs(u) < 300 ? u : 0; } return shoreline = S0;
}
const edgeNow = {}; // the edge at a fractional frame: e km, on: how much of this applies (0 at the beach at rest), L and D: length and depth of the tongue, U: speed in m/s, negative inland
function edgeAt(kf) {
  const s = shore(), E = edgeNow; if (E.kf === kf && E.s === s) return E; E.kf = kf; E.s = s; E.on = 0; if (!s) return E; const k = clampN(Math.floor(kf), 0, N - 1), t = clampN(kf - k, 0, 1), m = a => a[k] + (a[k + 1] - a[k]) * t; if (Number.isNaN(s.e[k]) || Number.isNaN(s.e[k + 1])) return E;
  if (Math.abs(s.e[k + 1] - s.e[k]) > 1.5) { for (const p of ['e', 'dry', 'L', 'D', 'U']) E[p] = s[p][t < .5 ? k : k + 1]; } else for (const p of ['e', 'dry', 'L', 'D', 'U']) E[p] = m(s[p]); const v = clampN(E.dry / .025, 0, 1); E.on = v * v * (3 - 2 * v); return E;
}
const smooth01 = v => { v = clampN(v, 0, 1); return v * v * (3 - 2 * v); };
// depth at q (km), given what the cells say (h) and what was there before the wave (still)
function tongue(kf, q, h, still) {
  const E = edgeAt(kf); if (!E.on || still > .3) return h; const s = (q - E.e) * 1000; if (s < 0) return s > -350 ? h * (1 - E.on) : h; if (s >= E.L) return h; const u = s / E.L, v = E.D * u ** 1.15, b = smooth01((u - .5) * 2); return h + (v + (h - v) * b - h) * E.on;
}
const foamAt = (kf, q) => { const E = edgeAt(kf), s = (q - E.e) * 1000; return E.on && s > 0 && s < 200 ? E.on * .85 * Math.exp(-s / 30) * clampN(Math.abs(E.U) / 3, .25, 1) : 0; };
const stillAt = (q, i) => Math.max(frames[i], frames[i + 1]) > .05 ? Math.max(0, -(z0[i] + (z0[i + 1] - z0[i]) * clampN((q - km[i]) / (km[i + 1] - km[i]), 0, 1))) : 0; // before the earthquake moved the ground
// depth and speed of the water at any moment and place
const wA = {}, wB = {};
function depthAt(kf, q) {
  const i = cellOf(q), bed = lin(q, i), k = Math.min(N, Math.floor(kf)), t = k < N ? kf - k : 0; waterAt(k * n, q, i, bed, wA); let h = wA.d; if (t > 0) { waterAt((k + 1) * n, q, i, bed, wB); h = h * (1 - t) + wB.d * t; } return tongue(kf, q, h, stillAt(q, i));
}
function flowAt(kf, q) { // m/s, negative = inland
  if (!fx) return 0; const i = cellOf(q), k = Math.min(N, Math.floor(kf)), o = k * n, s = clampN((q - km[i]) / (km[i + 1] - km[i]), 0, 1), a = frames[o + i] > .1, b = frames[o + i + 1] > .1, va = fx.vel[o + i] / 80, vb = fx.vel[o + i + 1] / 80, v = a && b ? va * (1 - s) + vb * s : a ? va : b ? vb : 0, E = edgeAt(kf); if (!E.on) return v; const d = (q - E.e) * 1000; return d < 0 || d > E.L ? v : E.U + (v - E.U) * smooth01(d / E.L);
}
