// The escape on foot from Ocean City, Washington: the way, the pace, the breath and the wave. No drawing here, so that it can be tested alone.
// Time is in seconds from the start of the earthquake. Places are in metres east and north of the start of the way, on Ocean Blvd.
const OC = {{data/ocean-city.json}};
const PACES = [4, 6, 8, 10];
// From the evacuation map of the Washington DNR: the first wave reaches the beach 15 minutes after the earthquake starts, and the crossing of Dunes Ln and the 109 after 35. Between them the front is taken as steady: an estimate
const WAVE = { beach: 15 * 60, crossing: 35 * 60 };
// Estimates: how much slower you are at night in the rain without a paved road, and what the fence costs
const GROUND = { road: 1, gap: .6, trail: .75 }, FENCE = 120, TURN = 20;
const hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const onHigh = p => OC.high.some(h => inside(p, h));
const HEIGHTS = (() => { const g = OC.height, code = {}, set = "#%'()*+,-./0123456789:;=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_abcdefghijklmnopqrstuvwxyz|~"; [...set].forEach((c, i) => code[c] = i / 2); return Float32Array.from(g.z, c => code[c]); })();
function groundAt([e, n]) { const g = OC.height, x = Math.max(0, Math.min(g.w - 1.001, (e - g.e0) / g.step)), y = Math.max(0, Math.min(g.h - 1.001, (g.n0 - n) / g.step)), i = x | 0, j = y | 0, u = x - i, v = y - j, a = (r, c) => HEIGHTS[r * g.w + c]; return (a(j, i) * (1 - u) + a(j, i + 1) * u) * (1 - v) + (a(j + 1, i) * (1 - u) + a(j + 1, i + 1) * u) * v; }
const coastAt = n => { const c = OC.coast; let i = 0; while (i < c.length - 2 && c[i + 1][1] > n) i++; const u = Math.max(-2, Math.min(3, (c[i][1] - n) / (c[i][1] - c[i + 1][1]))); return c[i][0] + (c[i + 1][0] - c[i][0]) * u; };
const SPAN = OC.crossing[0] - coastAt(OC.crossing[1]); // metres from the beach to the crossing
const waveTime = p => WAVE.beach + (WAVE.crossing - WAVE.beach) * (p[0] - coastAt(p[1])) / SPAN; // when the front gets to a place
const frontAt = (t, n) => coastAt(n) + (t - WAVE.beach) / (WAVE.crossing - WAVE.beach) * SPAN; // where the front is, going inland along a line to the east

// --- the way: legs with a name, joined into points every 2 m
function wayOf(route, { fence = false, bridgeDown = false } = {}) {
  let legs = OC.routes[route].map(l => ({ ...l })), stops = [];
  if (route === 'north' && bridgeDown) { // you only find out when you get there: back down Ocean Blvd and then the south way
    const [first, second] = legs, end = second.line.findIndex((p, i) => i && hyp(p, second.line[0]) >= hyp(OC.bridge, second.line[0]) - 1), there = [...second.line.slice(0, Math.max(1, end)), OC.bridge], south = OC.routes.south;
    legs = [first, { name: 'Até a ponte caída', surface: 'road', line: there }, { name: 'De volta pela Ocean Blvd', surface: 'road', line: [...there].reverse().concat([...first.line].reverse().slice(1)) }, ...south]; stops.push({ leg: 1, wait: TURN, why: 'A ponte da 2nd Ave caiu. Volte e vá pela rota sul.' }); }
  if (fence && legs.some(l => l.surface === 'gap' && l.name === 'Trecho sem rua')) stops.push({ at: OC.fence, wait: FENCE, why: 'Cerca no trecho sem rua. Pular leva uns 2 min.' });
  const pts = [], leg = [], s = [], ends = []; let d = 0;
  legs.forEach((l, k) => { for (let i = 1; i < l.line.length; i++) { const a = l.line[i - 1], b = l.line[i], m = hyp(a, b), n = Math.max(1, Math.round(m / 2)); for (let j = 0; j < n; j++) { pts.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); leg.push(k); s.push(d + m * j / n); } d += m; } ends.push(d); });
  pts.push(legs.at(-1).line.at(-1)); leg.push(legs.length - 1); s.push(d);
  // round the corners a little, as feet do
  for (let r = 0; r < 3; r++) for (let i = 1; i < pts.length - 1; i++) { const back = hyp(pts[i - 1], pts[i + 1]) < 1.5; if (!back) pts[i] = [(pts[i - 1][0] + 2 * pts[i][0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * pts[i][1] + pts[i + 1][1]) / 4]; }
  const z = pts.map(groundAt), wave = pts.map(waveTime); let safe = pts.length - 1; while (safe > 0 && onHigh(pts[safe - 1])) safe--; // from here on the state's map says dry
  const waits = stops.map(o => ({ why: o.why, wait: o.wait, s: o.at ? s[nearest(pts, o.at)] : ends[o.leg] }));
  return { route, legs, pts, leg, s, z, wave, ends, waits, length: d, safeAt: s[safe] }; }
function nearest(pts, q) { let b = 0, m = 1e9; pts.forEach((p, i) => { const d = hyp(p, q); if (d < m) { m = d; b = i; } }); return b; }
function at(way, d) { const s = way.s; let a = 0, b = s.length - 1; if (d >= s[b]) return { i: b, p: way.pts[b], q: way.pts[b - 1], z: way.z[b], leg: way.leg[b], slope: 0 }; while (b - a > 1) { const m = a + b >> 1; if (s[m] <= d) a = m; else b = m; } const u = (d - s[a]) / (s[b] - s[a] || 1), P = way.pts[a], Q = way.pts[b], i0 = Math.max(0, a - 5), i1 = Math.min(s.length - 1, a + 6); return { i: a, p: [P[0] + (Q[0] - P[0]) * u, P[1] + (Q[1] - P[1]) * u], q: Q, z: way.z[a] + (way.z[b] - way.z[a]) * u, leg: way.leg[a], slope: (way.z[i1] - way.z[i0]) / (s[i1] - s[i0]) }; }

// --- the runner. Breath (1 full, 0 gone) lasts about 6 min at 10 km/h and 14 at 8; walking brings it back in 5. With none left you walk until it is a third full. Estimates for an adult who is not an athlete
const EASY = 6.5, TIRED = 5;
const newRunner = () => ({ s: 0, breath: 1, spent: false, waited: 0, stop: 0, v: 0 });
function stepRunner(way, r, pace, dt) {
  const next = way.waits[r.stop]; if (next && r.s >= next.s) { r.v = 0; r.waited += dt; r.breath = Math.min(1, r.breath + dt / 300); if (r.waited >= next.wait) { r.stop++; r.waited = 0; } return r; }
  if (r.breath <= 0) r.spent = true; if (r.spent && r.breath > .33) r.spent = false; const want = r.spent ? Math.min(pace, TIRED) : pace, here = at(way, r.s);
  r.breath = Math.max(0, Math.min(1, r.breath + (want > EASY ? -(want - EASY) / 3.5 / 360 : (EASY - want) / 1.5 / 300) * dt));
  r.v = want / 3.6 * GROUND[way.legs[here.leg].surface] * (here.slope > 0 ? Math.max(.4, 1 - 3 * here.slope) : 1); let to = r.s + r.v * dt; if (next && to > next.s) to = next.s; r.s = Math.min(way.length, to); return r; }
// the pace of who knows how to share the breath: as fast as it lasts to the end
const autoPace = (way, r) => { const left = (way.length - r.s) / (8 / 3.6), need = r.breath * 840; return r.spent ? 6 : need > left * 2.2 ? 10 : r.breath > .12 ? 8 : 6; };
// the whole escape at one pace (a number) or with 'auto'
function escape(way, pace) {
  const r = newRunner(), legs = way.legs.map(l => ({ name: l.name, time: 0 })), DT = 1; let t = 0, margin = 1e9, worst = 0, safe = null;
  while (r.s < way.length && t < 4 * 3600) { const h = at(way, r.s); if (r.s < way.safeAt) { const m = way.wave[h.i] - t; if (m < margin) { margin = m; worst = r.s; } } else safe ??= t; stepRunner(way, r, pace === 'auto' ? autoPace(way, r) : pace, DT); legs[h.leg].time += DT; t += DT; }
  return { time: t, safe: safe ?? t, legs, slack: margin, worst }; } // slack: how late after the start of the earthquake you could set out and still keep ahead of the front all the way, in seconds
const compare = obstacles => ['south', 'north'].map(route => { const way = wayOf(route, obstacles); return { route, length: way.length, paces: PACES.map(p => ({ pace: p, ...escape(way, p) })) }; });
