// --- bullet train: viaduct from the beach, then a tunnel climbing at a steady grade to Suzano
const RAIL = { from: -.25, ramp: -4.9, get top() { return site.flat ? -1e9 : site.bore ? site.bore[1] : -38.3; }, get to() { return site.to; }, deck: 10.5, get len() { return isCar() ? TR().L / 1000 : .204; } };
const DEST = () => site.dest, LIM = () => HUM.on && HUM.phase === 'run' && HUM.veh !== 'foot' ? N : range[1];
// deck height on the long route: 10.5 m above the ground or the sea, with slopes of at most 1%
const lift = () => S.site === 1 ? 1.5 : RAIL.deck; // in Washington the line runs on the ground beside the highway
// the ground the line has to clear: where it has a tunnel, a straight slope from mouth to mouth
const mouth = (L, t) => alongRoad(L.road, t);
const overBore = q => { const L = coast(), t = route().at(q); for (const [a, b] of L.bores || []) if (t > a && t < b) return mouth(L, a - 260) + (mouth(L, b + 260) - mouth(L, a - 260)) * (t - a) / (b - a); return landZ(q); };
let WAY = null, wayOf = -1; const way = () => { if (WAY && wayOf === S.site) return WAY; wayOf = S.site; const d = .25, m = Math.ceil(-RAIL.to / d) + 4, a = new Float32Array(m), cap = coast() ? S.site === 1 ? 7 : 5 : site.slope, bo = coast() ? null : site.bore, gA = bo && lin(bo[0]), gB = bo && lin(bo[1]), gr = q => bo && q < bo[0] && q > bo[1] ? gA + (gB - gA) * (bo[0] - q) / (bo[0] - bo[1]) : lin(q);
  for (let i = 0; i < m; i++) { let h = 0; for (let j = 0; j <= 5; j++) { const q = Math.max(RAIL.to, -(i + j / 5 - .5) * d); h = Math.max(h, q < 0 ? coast() ? overBore(q) : gr(q) : 0); } a[i] = h + lift(); } const c = i => cap * (S.site === 4 ? longer(-i * d) : 1); for (let i = 1; i < m; i++) a[i] = Math.max(a[i], a[i - 1] - c(i)); for (let i = m - 2; i >= 0; i--) a[i] = Math.max(a[i], a[i + 1] - c(i)); return WAY = a; };
const wayZ = q => { const w = way(), u = clampN(-q / .25, 0, w.length - 1.001), i = Math.floor(u); return w[i] + (w[i + 1] - w[i]) * (u - i); };
const railEnd = () => lin(RAIL.to) + 1.5, railGrade = q => S.site ? (railZ(q - .1) - railZ(q + .1)) / 200 / longer(q) : q < RAIL.ramp && q > RAIL.top ? (railEnd() - RAIL.deck) / ((RAIL.ramp - RAIL.top) * 1000) : 0;
const onGround = () => isCar() && S.site === 1; // this map's cars go by the road itself, not on a viaduct
const railZ = q => S.site ? onGround() ? landZ(q) : wayZ(q) : q >= RAIL.ramp ? RAIL.deck : q <= RAIL.top ? railEnd() : RAIL.deck + (railEnd() - RAIL.deck) * (RAIL.ramp - q) / (RAIL.ramp - RAIL.top);
const inTunnel = q => site.flat ? false : tubes.length ? tubes.some(t => q > t[0] && q < t[1]) : landZ(q) > railZ(q) + 6; let portalKm = null, exitKm = null, tubes = [];
function findTubes() { tubes = []; const found = []; let a = null; for (let q = 0; q > RAIL.to; q -= .02) { const t = inTunnel(q); if (t && a == null) a = q; if (!t && a != null) { found.push([q, a]); a = null; } } tubes = found; tubes = tubes.reduce((o, t) => { const p = o[o.length - 1]; if (p && p[0] - t[1] < 1) p[0] = t[0]; else o.push(t); return o; }, []); portalKm = tubes.length ? tubes[0][1] : null; exitKm = tubes.length ? tubes[tubes.length - 1][0] : null; }
// Water driven into the tunnel. The head at the mouth (depth plus the speed of the wave) pushes a column of water of length L up the bore:
// L dV/dt = g (surface + u^2/2g - height of the front) - V|V| (entry and exit losses + wall friction, which grows with L)
const BORE = { D: 8.5, f: .02, loss: .75, rho: 1025 };
let bore = null;
function boreFlow() {
  const L = new Float32Array(N + 1), V = new Float32Array(N + 1), P = new Float32Array(N + 1), zp = railZ(portalKm), gr = railGrade(portalKm - .5), len = wx(portalKm) - wx(S.site === 4 ? tubes[0][0] : S.site ? exitKm : RAIL.top), i = cellOf(portalKm); let l = 0, v = 0;
  for (let k = 0; k <= N; k++) {
    const d = overLand(k, portalKm), es = landZ(portalKm) + d, wet = d > .3 && es > zp + .5, u = fx && wet ? Math.min(0, fx.vel[k * n + i], fx.vel[k * n + i + 1]) / 80 : 0, head = wet ? es + u * u / 19.62 : zp;
    P[k] = wet ? BORE.rho * (9.81 * Math.max(0, es - zp - 3) + u * u / 2) / 1e5 : 0;
    for (let j = 0; j < 10; j++) { const dt = .5, m = l + 8, S = 9.81 * (head - zp - l * gr), c = BORE.loss + BORE.f * l / (2 * BORE.D), b = m * v + dt * S, w = (-m + Math.sqrt(m * m + 4 * c * dt * Math.abs(b))) / (2 * c * dt); v = Math.sign(b) * w; l = clampN(l + v * dt, 0, len); if (l === 0) v = Math.max(0, v); if (l === len && v > 0) v = Math.min(v, 200); }
    L[k] = l; V[k] = l > 0 ? v : 0;
  }
  bore = { L, V, P };
}
const boreAt = a => { if (!bore) return 0; const k = clampN(S.k, 0, N - 1), i = Math.floor(k); return a[i] + (a[i + 1] - a[i]) * (k - i); };
const boreFront = () => qx(wx(portalKm) - boreAt(bore.L));
