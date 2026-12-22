let site, PROFILE, grid, x, z, n, km, z0, PRESETS, VIEWS, MARKS;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, S = { site: 0, speed: 0, free: null, follow: false, mode: 'wave', H: 1500, T: 4, q: { dist: 50, depth: 25, M: 9 }, view: 1, picked: false, k: 0, playing: true };
let fault = null, arrive = 0, cam = null, peakSea = 5;
// the open-sea view follows the source and the wave size
const viewBox = i => { const v = VIEWS[i]; if (i !== 4) return v; const end = v.b; let m = 4; if (res) for (let j = 0; j < n; j++) if (km[j] > -9) m = Math.max(m, Math.min(res.top[j], 1e4)); return { a: -7, b: S.mode === 'quake' ? Math.min(end, S.q.dist * 1.35 + 25) : end, lo: -Math.max(48, m * 2), hi: Math.max(18, m * 1.4) }; };
// free camera: centre (cx km, cy m), width w km, and how many times height is stretched against distance
const PAD = 58, MINW = .025, clampN = (v, a, b) => Math.min(b, Math.max(a, v)), full = () => km[n - 1] - km[0];
const exagOf = c => (Hh - PAD) / (c.hi - c.lo) * (c.b - c.a) * 1000 / W;
const RK = 1e6 / (2 * 6371000), sagOf = w => RK * w * w / 4; let crv = 0; // metres of drop per km squared, eased when switched
const curvOn = () => S.curv ?? (S.view === 4 ? false : sagOf(VIEWS[S.view].b - VIEWS[S.view].a) < 1.4 * (VIEWS[S.view].hi - VIEWS[S.view].lo));
const toFree = c => ({ cx: (c.a + c.b) / 2, cy: (c.lo + c.hi) / 2, w: c.b - c.a, ex: exagOf(c) });
function freeBox() { const f = S.free, half = (Hh - PAD) * f.w * 1000 / W / f.ex / 2; return { a: f.cx - f.w / 2, b: f.cx + f.w / 2, lo: f.cy - half, hi: f.cy + half }; }
function setFree(ch, jump) {
  const f = { ...(S.free || toFree(cam || target())), ...ch }; f.w = clampN(f.w, MINW, full()); f.ex = clampN(f.ex, 1, 6000); f.cx = clampN(f.cx, km[0] + f.w / 2, km[n - 1] - f.w / 2); f.cy = clampN(f.cy, -3000, 4500);
  const was = !!S.free; S.free = f; if (jump) cam = freeBox(); dirty = true; if (!was) { cv.style.touchAction = 'none'; syncUI(); } syncZoom();
}
// zoom both axes around a point of the picture (px, py)
function zoomAt(k, px = W / 2, py = PAD + (Hh - PAD) / 2, jump) {
  if (HUM.on) return;
  const c = S.free ? freeBox() : cam || target(), f = toFree(c), w = clampN(f.w * k, MINW, full()), q = w / f.w, X = c.a + px / W * (c.b - c.a), Y = c.hi - (py - PAD) / (Hh - PAD) * (c.hi - c.lo);
  setFree({ w, cx: X + (f.cx - X) * q, cy: Y + (f.cy - Y) * q, ex: f.ex }, jump);
}
function syncZoom() {
  if (!W || !n) return; const f = S.free || toFree(target()); { const g = sagOf(f.w); $('crv').setAttribute('aria-pressed', curvOn()); $('nC').textContent = `Nesta largura, as pontas ficam ${g < 1 ? nf(g * 100, g < .1 ? 1 : 0) + ' cm' : nf(g, g < 10 ? 1 : 0) + ' m'} abaixo do meio. ${curvOn() ? 'A curva aparece esticada junto com o relevo.' : 'Com a curva desligada, o nível do mar vira uma reta.'}`; } $('Zw').value = 1000 * Math.log(full() / clampN(f.w, MINW, full())) / Math.log(full() / MINW); $('Ze').value = 1000 * Math.log(clampN(f.ex, 1, 6000)) / Math.log(6000);
  $('oW').textContent = f.w < 1 ? nf(f.w * 1000) + ' m' : nf(f.w, f.w < 20 ? 1 : 0) + ' km'; $('oE').textContent = f.ex < 1.05 ? 'escala real' : nf(f.ex, f.ex < 10 ? 1 : 0) + '×'; $('fol').setAttribute('aria-pressed', S.follow);
}
// where the leading edge of the water is at frame k, in km
let i0Sea = null; function frontKm(k) {
  if (res && S.site) { const o = k * n; let i = i0Sea ??= km.findIndex(v => v >= 0), last = -1, miss = 0; for (; i >= 0 && miss < 4; i--) { if (frames[o + i] - frames[i] > .5) { last = i; miss = 0; } else miss++; } if (last >= 0) return km[last]; }
  if (!res) return null; if (res.reachK[k] > .15) return -res.reachK[k]; const o = k * n, tol = Math.max(.1, peakSea * .08);
  for (let i = 0; i < n; i++) if (x[i] > 0 && Math.abs(frames[o + i] - frames[i]) > tol) return km[i]; return null;
}
function target() { if (S.free) return freeBox(); const v = viewBox(S.view); let hi = v.hi; if (res) for (let i = 0; i < n; i++) if (km[i] >= v.a && km[i] <= v.b) hi = Math.max(hi, res.top[i] * 1.12); else if (km[i] > v.b) break; return { a: v.a, b: v.b, lo: v.lo - (curvOn() ? sagOf(v.b - v.a) : 0), hi }; } let frames = null, fx = null, done = 0, res = null, job = 0, worker = null, range = [0, N], hover = null;
const toH = v => { const h = 10 ** (v / 1000 * Math.log10(5000)); return h < 10 ? Math.round(h * 2) / 2 : +h.toPrecision(2); }, fromH = h => Math.round(Math.log10(h) / Math.log10(5000) * 1000);
