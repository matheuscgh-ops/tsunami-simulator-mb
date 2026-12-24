// --- the land along a real road: height of the road every 250 m, height and use of the land at 90, 350, 1100 and 3000 m on each side, and the skyline of the mountains every 4 km.
// Heights from the Terrarium tiles, land use from OpenStreetMap. Only the map being played is unpacked; each frame reads only what lies ahead, denser near and sparser far.
const LANDS = {{data/land.json}}, SITE_KEYS = ['bertioga', 'seattle', 'miami', 'la', 'osaka'], LAND = { step: 250, sky: 4000, dirs: 120, knots: [90, 350, 1100, 3000], use: 'WFPAGRCI' };
let ground3 = null, groundOf = -1;
function unpack(o) {
  const D = `#%'()*+,-./0123456789:;=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_abcdefghijklmnopqrstuvwxyz|~`, V = {}; for (let i = 0; i < D.length; i++) V[D[i]] = i; const two = (s, f) => Float32Array.from({ length: s.length / 2 }, (_, i) => f(V[s[2 * i]] * D.length + V[s[2 * i + 1]])), one = (s, k) => Float32Array.from(s, c => V[c] * k);
  const P = []; let a = 0, b = 0, i = 0; const next = () => { let s = 0, r = 0, c; do { c = o.p.charCodeAt(i++) - 63; s |= (c & 31) << r; r += 5; } while (c >= 32); return s & 1 ? ~(s >> 1) : s >> 1; }; while (i < o.p.length) { a += next(); b += next(); P.push([b / 1e5, a / 1e5]); }
  const road = two(o.h, v => v / 20 - 10), side = two(o.r, v => v / 4 - 10); for (const [p, q] of o.bores || []) for (let i = Math.ceil(p / LAND.step); i * LAND.step <= q; i++) road[i] = Math.max(road[i], (side[i * 8] + side[i * 8 + 4]) / 2); // over a tunnel the hill is whole
  return { P, at: o.at, town: o.town, kind: o.kind, pass: o.pass, bores: o.bores, road, side, use: Uint8Array.from(o.c, c => LAND.use.indexOf(c)), sky: one(o.z, 1 / 600), top: one(o.a, 40) }; }
const landOf = () => { if (groundOf !== S.site) { groundOf = S.site; const o = LANDS[SITE_KEYS[S.site]]; ground3 = o ? unpack(o) : null; } return ground3; };
const coast = () => HUM.veh === 'plane' ? null : landOf(); // the real road and its land; a plane flies over the cut instead
const alongRoad = (a, t) => { const u = clampN(t / LAND.step, 0, a.length - 1.001), i = u | 0, f = u - i; return a[i] + (a[i + 1] - a[i]) * f * f * (3 - 2 * f); };
// Osaka's plain is lower than the satellite says (it sees the roofs), so up to Kyoto the height is the one of the cut, checked against the laser survey.
// Who walks or rides crosses the hills after Kyoto by the old roads, over the passes, and not over the top where the line has its tunnels
const PLAIN = [51500, 53200], passOver = (L, t, h) => { if (HUM.veh === 'foot' && L.pass) for (const [a, b, top] of L.pass) if (t > a && t < b) { const u = (t - a) / (b - a), A = alongRoad(L.road, a), B = alongRoad(L.road, b); h = Math.min(h, A + (B - A) * u + (top - (A + B) / 2) * Math.sin(Math.PI * u) ** 2); } return h; };
const roadZ = (L, t, q) => { let h = passOver(L, t, alongRoad(L.road, t)); if (S.site === 4 && t < PLAIN[1]) { const u = smooth01((t - PLAIN[0]) / (PLAIN[1] - PLAIN[0])); h = lin(q) * (1 - u) + h * u; } return Math.max(S.site === 4 ? .6 : 1.5, h); };
// height of the land you travel on
function landZ(q) { const L = coast(), g = lin(q); if (!L || q > -.1) return g; const h = roadZ(L, route().at(q), q); return q > -.5 ? g + (h - g) * smooth01((-.1 - q) / .4) : h; }
// water over it. Where the cut is higher than the road the depth counts, where it is lower the level of the water does
const overLand = (k, q) => { const d = depthAt(k, q); if (!coast() || d < .02) return d; const g = lin(q), h = landZ(q); return g >= h ? d : Math.max(0, g + d - h); };
const seaTop = (k, q) => { if (!coast()) return lin(q) + depthAt(k, q); const o = overLand(k, q), d = o > 0 ? 0 : depthAt(k, q); return o > 0 ? landZ(q) + o : d > .02 ? lin(q) + d : -1e3; };
// metres along the way in the picture: those of the road where there is one, those of the cut elsewhere; negative inland
const wx = q => q > 0 || !coast() ? q * 1000 : -route().at(q), qx = x => x > 0 || !coast() ? x / 1000 : route().back(-x);
const overBay = q => { const L = coast(); if (!L || q > -1) return false; const i = Math.round(clampN(route().at(q) / LAND.step, 0, L.road.length - 1)) * 8; return !L.use[i] && !L.use[i + 4]; }; // a bridge: water on both sides
const townAt = (L, km) => L.town.reduce((m, [c, w, v]) => Math.max(m, v * Math.exp(-(((km - c) / w) ** 2))), .04), kindAt = (L, km) => { let k = 0; for (const [a, v] of L.kind) if (km >= a) k = v; return k; };
// rows 2 to 7 of the picture's table: level of the water, heights and uses of the land on both sides, and the skyline all round
// what stands there: fields inside a town are houses, and the middle of a big town is all shops and offices
const useOf = (L, i, s, k, busy) => { const c = L.use[i * 8 + s * 4 + k]; return busy > .62 && c > 1 && c < 7 && k < 2 + (busy > .85) ? 6 : busy > .24 && (c === 2 || c === 3) && k < 3 ? 5 : c; };
function landRows(T, M, x0, kf) {
  const L = coast(), at = (r, j) => (r * M + j) * 4; if (!L) return; const last = L.road.length - 1.001;
  for (let j = 0; j < M; j++) { const x = x0 + HUM.dir * .6 * Math.exp(j / (M - 1) * 12.7), t = Math.max(0, -x), u = clampN(t / LAND.step, 0, last), i = u | 0, f = u - i, q = qx(x), near = Math.round(u) * 8, o2 = at(2, j), over = overLand(kf, q), level = over > .02 ? T[at(0, j)] : depthAt(kf, q) > .3 && lin(q) < T[at(0, j) + 1] ? lin(q) + depthAt(kf, q) : -1e3; const off = S.site === 4 ? T[at(0, j) + 1] - alongRoad(L.road, t) : 0, low = off * (1 - smooth01((t - PLAIN[1]) / 400)); let top = Math.max(T[at(0, j)], level), still = [-1e3, -1e3]; const beach = smooth01((t - 150) / 700), busy = townAt(L, t / 1000);
    for (let s = 0; s < 2; s++) for (let k = 0; k < 4; k++) { let h = L.side[i * 8 + s * 4 + k] * (1 - f) + L.side[i * 8 + 8 + s * 4 + k] * f + low * [1, 1, .8, .3][k]; if (L.use[near + s * 4 + k] === 0) { const w = Math.min(L.side[near + s * 4 + k], T[at(0, j) + 1] - 1.2); still[s] = still[s] < -900 ? w : Math.min(still[s], w); h = Math.min(h, L.side[near + s * 4 + k]) - 5; } h = T[at(0, j) + 1] + (h - T[at(0, j) + 1]) * beach; T[at(3 + s, j) + k] = h; top = Math.max(top, h); }
    T[o2] = level; T[o2 + 1] = still[0]; T[o2 + 2] = still[1]; T[o2 + 3] = kindAt(L, t / 1000); T[at(1, j) + 1] = busy; T[at(1, j) + 3] = Math.max(top, still[0], still[1]); }
  { const c0 = Math.round(Math.max(0, -x0) / LAND.step), max = L.use.length / 8 - 1; for (let j = -4; j < M - 4; j++) { const cell = c0 - HUM.dir * j; if (cell < 0) continue; const col = cell % M, i = Math.min(max, cell), busy = townAt(L, cell * LAND.step / 1000); for (let s = 0; s < 2; s++) for (let k = 0; k < 4; k++) T[at(5 + s, col) + k] = cell ? useOf(L, i, s, k, busy) : 2; } }
  const u = clampN(-x0 / LAND.sky, 0, L.sky.length / LAND.dirs - 1.001), i = u | 0, f = u - i; for (let a = 0; a < LAND.dirs; a++) { const p = i * LAND.dirs + a, o = at(7, a); T[o] = L.sky[p] * (1 - f) + L.sky[p + LAND.dirs] * f; T[o + 1] = L.top[p] * (1 - f) + L.top[p + LAND.dirs] * f; } }
