// --- water, sky and soil: a fragment shader fed with one column of flow data per pixel
const scene = {}; let GL = null; // GL is the renderer while it can draw the cut, else null and a plain canvas drawing is used
const storage = { getItem: k => { try { return localStorage.getItem(k); } catch { return null; } }, setItem: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const guard = new CrashGuard(storage); addEventListener('pagehide', () => guard.release());
const phone = matchMedia('(pointer:coarse)').matches, R3 = new Renderer($('gl'), shaderSource, { guard, governor: k => new FrameGovernor({ start: k === 'cut' ? 6e5 : 4e5, min: 1.1e5, max: phone ? 1.5e6 : 2.6e6 }), onChange: w => { dirty = true; if (w === 'lost') note('A placa de vídeo reiniciou. Baixei a qualidade da imagem.'); setGfxUi(); } });
let data = new Float32Array(0), cols = {}, act = 0; // act = how much of the picture is changing
const h1 = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, vn = q => { const i = Math.floor(q), f = q - i, u = f * f * (3 - 2 * f); return h1(i) * (1 - u) + h1(i + 1) * u; };
function bedAt(i, s) { // smooth curve through the grid points, used by the picture, the game and the runner's feet
  const a = z[Math.max(0, i - 1)], b = z[i], c = z[i + 1], d = z[Math.min(n - 1, i + 2)], m = c - b, lim = 3 * Math.min(Math.abs(b - a), Math.abs(m)), lim2 = 3 * Math.min(Math.abs(d - c), Math.abs(m));
  const t1 = (b - a) * m <= 0 ? 0 : Math.max(-lim, Math.min(lim, (c - a) / 2)), t2 = (d - c) * m <= 0 ? 0 : Math.max(-lim2, Math.min(lim2, (d - b) / 2)), s2 = s * s, s3 = s2 * s;
return b * (2 * s3 - 3 * s2 + 1) + t1 * (s3 - 2 * s2 + s) + c * (3 * s2 - 2 * s3) + t2 * (s3 - s2);
}
// Water at an exact position: the leading edge moves inside a cell (by how full it is) instead of jumping from cell to cell.
function waterAt(o, q, i, bed, out) {
  while (i > 0 && km[i] > q) i--; while (i < n - 2 && km[i + 1] <= q) i++;
  const T = .05, s = Math.min(1, Math.max(0, (q - km[i]) / (km[i + 1] - km[i]))), ha = frames[o + i], hb = frames[o + i + 1], A = ha > T, B = hb > T; out.d = 0; out.i = i; out.r = A && B ? s : A ? 0 : 1; if (!A && !B) return;
  const lv = A && B ? (z[i] + ha) * (1 - s) + (z[i + 1] + hb) * s : A ? z[i] + ha : z[i + 1] + hb, hi = A && B ? ha * (1 - s) + hb * s : A ? ha : hb, spd = fx ? Math.abs(fx.vel[o + (A ? i : i + 1)] / 80) : 0, k = Math.max(Math.min(1, Math.max(0, (hi - 2) / 4)), Math.min(1, Math.max(0, 1.6 - spd * 1.6))); let d = Math.max(0, (lv - bed) * k + hi * (1 - k));
  for (let j = i - 2; j <= i + 2; j++) { if (j < 1 || j > n - 3) continue; const w0 = frames[o + j] > T, w1 = frames[o + j + 1] > T; if (w0 === w1) continue;
    const L = w1 ? j + 1 : j, g = w1 ? j + 2 : j - 1, u = Math.abs(fx ? fx.vel[o + L] / 80 : 0), m = Math.min(1, Math.max(0, (u - .5) / 2)); if (!m) continue;
    const dx = grid.dx[L] / 1000, full = frames[o + g] > T ? Math.min(1, frames[o + L] / frames[o + g]) : 1, dist = w1 ? q - (km[L] - dx / 2 + (1 - full) * dx) : km[L] + dx / 2 - (1 - full) * dx - q;
    d *= 1 - m + m * (dist <= 0 ? 0 : Math.sqrt(Math.min(1, dist / (1.7 * dx)))); }
  out.d = d;
}
// a lake above sea level: metres of water under its flat surface, shallow at the shores
const lakeDepth = q => { const l = site.lake; if (!l || q < l.a || q > l.b) return 0; const u = (l.b - q) / (l.b - l.a), k = Math.min(1, u / .42, (1 - u) / .25); return l.d * k * k * (3 - 2 * k); };
function drawWater(time, dt) {
  if (!GL || !scene.v || !W || !n) return; const { v, hi, topPad } = scene, w = Math.max(2, Math.round(W)), scale = (Hh - topPad) / (hi - v.lo), qc = (v.a + v.b) / 2, dq = (v.b - v.a) / w, Y = (m, p) => topPad + (hi - m + crv * (v.a + (p + .5) * dq - qc) ** 2) * scale, mpx = (v.b - v.a) * 1000 / w;
  if (cols.w !== w) { data = new Float32Array(w * 12); cols = { w }; for (const k of ['e', 'e2', 'b', 'f', 'u', 'm', 'r', 'rv', 'last', 'th', 'td', 'lk']) cols[k] = new Float32Array(w); }
  const real = HUM.on && coast() ? 1 : 0, { e, e2, b, f, u, m, r, rv, last: old, th, td, lk } = cols, k0 = Math.min(N, Math.floor(S.k)), k1 = frames && frames.length > (k0 + 1) * n ? k0 + 1 : k0, tk = k1 > k0 ? S.k - k0 : 0, key = [v.a, v.b, v.lo, hi, S.site, crv, real].join(), moved = cols.key !== key, kz = [z[0], z[n >> 1], z[n - 1]].join();
  if (moved || cols.kz !== kz) { cols.key = key; cols.kz = kz; let i = 0; for (let p = 0; p < w; p++) { const q = v.a + (p + .5) / w * (v.b - v.a); while (i < n - 2 && km[i + 1] < q) i++; b[p] = bedAt(i, Math.min(1, Math.max(0, (q - km[i]) / (km[i + 1] - km[i]))), q, mpx);
      if (real && q < -.5) b[p] = Math.min(b[p], landZ(q) - .5); th[p] = td[p] = 0; if (real && q < -.3) { const L = coast(), t = route().at(q), u = L.use[Math.round(clampN(t / LAND.step, 0, L.road.length - 1)) * 8]; lk[p] = townAt(L, t / 1000) > .24 ? 1 : [1, 0, .8, .95, .5, .7, .9, .95][u]; continue; } if (!real) for (const [a, c, core, H, h, den, wd] of site.towns) { const ed = Math.min(1, Math.max(0, Math.min(q - a, c - q) / .25)); if (ed > 0) { th[p] = h + (H - h) * Math.exp(-(((q - core) / wd) ** 2)); td[p] = den * ed; } } lk[p] = site.veg ? 1 - (site.veg.find(l => q > l[0] && q <= l[1])?.[2] ?? 0) / site.tree : site.lakes.some(l => q > l[0] && q < l[1]) ? 1 : 0; if (site.lake) lk[p] += lakeDepth(q); } }
  const A = {}, B = {}; let i = 0, change = 0; const kf = Math.min(N, k0 + 6), of = frames && frames.length > kf * n ? kf * n : 0;
  for (let p = 0; p < w; p++) {
    const q = v.a + (p + .5) / w * (v.b - v.a); while (i < n - 2 && km[i + 1] < q) i++; f[p] = u[p] = m[p] = 0; let h = 0;
    if (frames) { const o0 = k0 * n, o1 = k1 * n; let vel = 0; if (fx) for (let j = 0; j <= 3; j++) { const c = frames[o0 + Math.min(n - 1, i + j)] > .05 ? i + j : frames[o0 + Math.max(0, i - j)] > .05 ? i - j : -1; if (c >= 0 && c < n) { vel = fx.vel[o0 + c] / 80; break; } }
      const sh = vel * FRAME / 1000; waterAt(o0, q - sh * tk, i, b[p], A); h = A.d; let g = A, og = o0; if (tk > 0) { waterAt(o1, q + sh * (1 - tk), i, b[p], B); h = A.d * (1 - tk) + B.d * tk; if (B.d > 0 && (tk > .5 || !A.d)) { g = B; og = o1; } } if (res) h = tongue(k0 + tk, q, h, stillAt(q, i));
      if (fx && h > 0) { const c = og + g.i, x1 = g.r; f[p] = (fx.foam[c] * (1 - x1) + fx.foam[c + 1] * x1) / 255; u[p] = (fx.vel[c] * (1 - x1) + fx.vel[c + 1] * x1) / 80; m[p] = (fx.mud[c] * (1 - x1) + fx.mud[c + 1] * x1) / 255; }
      if (res && h > 0) f[p] = Math.max(f[p], foamAt(k0 + tk, q)); if (of) change += Math.abs(frames[of + i] - frames[o0 + i]); }
    e[p] = b[p] + h;
  }
  act += ((change * scale / w / 6) - act) * .2;
  for (let p = 4; p < w - 4; p++) { const c5 = [e[p - 4], e[p - 2], e[p], e[p + 2], e[p + 4]].sort((a, b) => a - b); e2[p] = e[p] - b[p] > .1 ? Math.max(b[p], Math.min(e[p], c5[2] + 14 / scale)) : e[p]; } for (let p = 4; p < w - 4; p++) e[p] = e2[p];
  for (let pass = 0; pass < 3; pass++) { for (let p = 0; p < w; p++) { const l = Math.max(0, p - 1), q = Math.min(w - 1, p + 1); e2[p] = e[p] - b[p] > .1 && e[l] - b[l] > .1 && e[q] - b[q] > .1 ? Math.max(b[p], (e[l] + 2 * e[p] + e[q]) / 4) : e[p]; } e.set(e2); }
  // elastic skin: sudden rises push ripples that travel, bounce off the ground and die out
  const wet = p => (e[p] - b[p]) * scale > 1.5;
  if (moved || Math.abs(S.k - (cols.k ?? 0)) > 40) { r.fill(0); rv.fill(0); } else for (let p = 0; p < w; p++) if (wet(p)) rv[p] += Math.max(-1.6, Math.min(1.6, (Y(e[p], p) - old[p]) * -.22)) * (.7 + .6 * h1(p + k0 * 7));
  cols.k = S.k; for (let p = 0; p < w; p++) old[p] = Y(e[p], p);
  for (let st = 0; st < 3; st++) { for (let p = 0; p < w; p++) { if (!wet(p)) { r[p] = rv[p] = 0; continue; } const l = p > 0 && wet(p - 1) ? r[p - 1] : r[p], q = p < w - 1 && wet(p + 1) ? r[p + 1] : r[p]; rv[p] = (rv[p] + .20 * (l + q - 2 * r[p]) - .003 * r[p]) * .990; } for (let p = 0; p < w; p++) r[p] += rv[p] * .55; }
  for (let p = 0; p < w; p++) { const lim = Math.min(12, (e[p] - b[p]) * scale * .3); e2[p] = Y(e[p], p) - Math.max(-lim, Math.min(lim, r[p])); }
  for (let p = 0; p < w; p++) {
    let ms = 0, my = e2[p]; for (let j = -9; j <= 9; j++) { const k = p + j; if (k < 0 || k >= w || e[k] - b[k] < .1) continue; const l = Math.max(0, k - 3), q = Math.min(w - 1, k + 3), jump = Math.min(1, Math.abs(e[q] - e[l]) * scale / 26), g = f[k] * jump * (1 - Math.abs(j) / 10); if (g > ms) ms = g; if (g > .04) my = Math.min(my, e2[k]); }
    const l = Math.max(0, p - 1), q = Math.min(w - 1, p + 1), o = p * 4, o2 = o + w * 4, o3 = o2 + w * 4; data[o] = e2[p]; data[o + 1] = Y(b[p], p); data[o + 2] = Math.min(1, f[p]); data[o + 3] = Math.max(-26, Math.min(26, u[p] * Math.min(2, .35 + 6 / mpx)));
    data[o2] = m[p]; data[o2 + 1] = ms; data[o2 + 2] = my; data[o2 + 3] = (e2[l] - e2[q]) / 2; { const l6 = Math.max(0, p - 6), q6 = Math.min(w - 1, p + 6); data[o3] = (b[l6] - b[q6]) * scale / (q6 - l6); } data[o3 + 1] = th[p]; data[o3 + 2] = td[p]; data[o3 + 3] = lk[p];
  }
  R3.cap = Math.min(1.75, devicePixelRatio || 1); const { g, u: un, dpr } = R3.begin('cut', 'cut', w, Hh, { array: data, w, h: 3 });
  g.uniform2f(un.R, w, Hh); g.uniform1f(un.t, time); g.uniform1f(un.dpr, dpr); g.uniform1f(un.kmA, v.a); g.uniform1f(un.kmPx, (v.b - v.a) / w); g.uniform1f(un.pad, topPad); g.uniform1f(un.y0, topPad + hi * scale); g.uniform2f(un.crv, crv * scale, qc); g.uniform1f(un.plc, S.site); g.uniform1f(un.hi, hi); g.uniform1f(un.mPy, 1 / scale); g.uniform1f(un.tree, site.tree); g.uniform1f(un.conif, site.conifer); finish(time, 0);
}
