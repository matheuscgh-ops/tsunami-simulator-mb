// a0: starting acceleration, p: power limit (a = p / v), d0 + d2 (v / 100)^2: drag, b: braking; all in km/h per second
const FLEET = {
  maglev: { name: 'Maglev', full: 'De maglev', max: 505, a0: 4.3, p: 1e5, d0: 0, d2: .012, b: 3.2, nose: 15, top: 3.4, body: '#f6f8f9', c1: '#2a6fb8', c2: '#9fb4c2', note: 'Maglev japonês L0, que flutua sobre ímãs: vai até 505 km/h. A aceleração, de 4,3 km/h por segundo, é uma estimativa.' },
  n700: { name: 'Shinkansen', full: 'De Shinkansen', max: 300, a0: 2.6, p: 291, d0: .05, d2: .0345, b: 1.8, nose: 11, top: 4.1, body: '#f7f9fa', c1: '#1c4fa0', c2: '#f7f9fa', note: 'Shinkansen N700: arranca a 2,6 km/h por segundo e vai até 300 km/h no plano. Na subida perde fôlego.' },
  acela: { name: 'Acela (EUA)', full: 'De Acela', max: 257, a0: 1.6, p: 185, d0: .06, d2: .045, b: 1.6, nose: 7, top: 4.1, body: '#eef1f3', c1: '#17375e', c2: '#b8323a', note: 'NextGen Acela, o trem de alta velocidade americano: até 257 km/h, com 7.000 kW. Só as locomotivas das pontas puxam, então arranca devagar.' },
  javelin: { name: 'Javelin (Inglaterra)', full: 'De Javelin', max: 225, a0: 2.5, p: 150, d0: .06, d2: .036, b: 2.2, nose: 5, top: 3.8, body: '#22335f', c1: '#f2c200', c2: '#e9edf2', note: 'Javelin, o trem doméstico mais rápido da Inglaterra: até 225 km/h, arrancando a 2,5 km/h por segundo.' },
  tic: { name: 'Trem Intercidades', full: 'De Trem Intercidades', max: 140, a0: 2.3, p: 125, d0: .06, d2: .05, b: 2.2, nose: 4, top: 4, body: '#f4f4f2', c1: '#d8432b', c2: '#2a5fa8', note: 'Trem Intercidades, o futuro São Paulo a Campinas: até 140 km/h. A aceleração é uma estimativa.' },
  cptm: { name: 'CPTM', full: 'De trem da CPTM', max: 90, a0: 3.2, p: 145, d0: .07, d2: .12, b: 2.5, nose: 1.4, top: 4, body: '#c9ced1', c1: '#c0272d', c2: '#5b6266', note: 'Trem de subúrbio da CPTM: arranca bem, mas para nos 90 km/h. A aceleração é um valor típico de trem urbano.' },
  metro: { name: 'Metrô de SP', full: 'De metrô', max: 87, a0: 4, p: 165, d0: .07, d2: .12, b: 3.2, nose: 1.1, top: 3.7, body: '#dfe3e6', c1: '#0b4da2', c2: '#8b949b', note: 'Metrô de São Paulo, linhas 1 e 3: até 87 km/h. Arranca mais forte que o da CPTM, a 4 km/h por segundo.' } };
const CARS = {
  hb20: { name: 'HB20 1.0', max: 161, a0: 9.3, p: 518, d2: 1.08, L: 4.02, H: 1.47, k: 'hatch', body: '#d9dde0', note: 'Hyundai HB20 1.0 manual: 0 a 100 km/h em 14,5 s e máxima de 161 km/h.' },
  corolla: { name: 'Corolla 2.0', max: 208, a0: 14.7, p: 726, d2: .71, L: 4.63, H: 1.46, k: 'sedan', body: '#8d979e', note: 'Toyota Corolla 2.0: 0 a 100 km/h em 9,2 s e máxima de 208 km/h.' },
  corvette: { name: 'Corvette C8', max: 312, a0: 46.5, p: 2063, d2: .636, L: 4.63, H: 1.23, k: 'sport', body: '#f2b705', note: 'Chevrolet Corvette Stingray: 0 a 100 km/h em cerca de 3 s e máxima de 312 km/h.' },
  gallardo: { name: 'Lamborghini Gallardo', max: 325, a0: 28.4, p: 2235, d2: .612, L: 4.35, H: 1.17, k: 'sport', body: '#e8641b', note: 'Lamborghini Gallardo LP 560-4: 0 a 100 km/h em 3,7 s e máxima de 325 km/h.' },
  veyron: { name: 'Bugatti Veyron', max: 407, a0: 40.8, p: 3642, d2: .515, L: 4.46, H: 1.2, k: 'sport', body: '#1f4fa8', note: 'Bugatti Veyron 16.4: 0 a 100 km/h em 2,5 s, 0 a 300 em cerca de 16 s e máxima de 407 km/h.' } };
for (const c of Object.values(CARS)) Object.assign(c, { car: 1, full: 'De ' + c.name, d0: .42, b: 16 }); Object.assign(FLEET, CARS);
const TR = () => FLEET[HUM.train], isCar = () => HUM.veh === 'train' && !!TR().car, VN = () => isCar() ? 'carro' : 'trem';

// Constant acceleration, then constant power, always within the speed the bends allow (61-route); air drag (more in the tunnel), gravity on the grade, gentle braking into the station
function trainPlan(k0, q0 = RAIL.from, v0 = 0, halt = false) {
  const T = TR();   if (portalKm == null) { if (site.flat) { tubes = []; bore = null; portalKm = exitKm = -1e9; } else { findTubes(); boreFlow(); } } const pos = new Float32Array(N + 1).fill(q0), spd = new Float32Array(N + 1), kA = arguments.length > 1 ? k0 : 0; let q = q0, v = v0, caught = null, endK = null, grip = 1, over = 0; const R = route(), top = bendCap(), end = R.at(RAIL.to) / 1000, lim = T.car ? .3 : .6; // water over the deck at which a car floats (Shand and others 2011), and a train leaves the rails
  const surf = (k, p) => { if (coast()) { const o = overLand(k, p); return o > .05 ? landZ(p) + o : -1e4; } const d = depthAt(k, p); return d > .3 ? lin(p) + d : -1e4; };
  for (let k = kA; k <= N; k++) {
    pos[k] = q; spd[k] = v; const tail = Math.min(0, q + RAIL.len);
    if (caught == null) { const open = tail > portalKm || q <= RAIL.top; over = open ? Math.max(0, surf(k, q <= RAIL.top ? q : tail) - railZ(tail)) : 0; grip = over > lim * .5 ? grip - Math.min(.75, (over / lim - .5) * .5) : Math.min(1, grip + .1); if (open ? grip <= 0 : bore.L[k] > 1 && bore.L[k] >= (portalKm - tail) * 1000) caught = k; }
    if (caught != null || k < k0 || endK != null) continue; if (halt) { const h = .05, b = T.b * (T.car ? 1.5 : 1.25); for (let j = 0; j < FRAME / h && v > 0; j++) { v = Math.max(0, v - b * h); q -= v / 3600 * h / longer(q); } if (q < RAIL.to + .003) { q = RAIL.to; v = 0; endK = k + 1; } continue; }
    const dt = T.car ? .05 : .5, far = longer(q); let t = R.at(q), hill = 0; for (let j = 0; j < FRAME / dt; j++) { if (!(T.car && j % 5)) hill = railGrade(q); const left = (end * 1000 - t) * 3.6, cap = laneOf(top, t), brake = v * v / 2 / T.b >= left - v * dt; const a = brake ? -Math.min(T.b * 1.35, v * v / 2 / Math.max(left, .01)) : Math.min(T.a0, T.p / Math.max(v, 1)) - (T.d0 + T.d2 * (v / 100) ** 2) * (inTunnel(q) && !T.car ? 1.35 : 1) - 35.3 * hill - (T.car ? 5 : 1.5) * Math.min(1.5, over / lim); v = v > cap ? Math.max(cap, v - T.b * dt) : clampN(v + a * dt, 0, Math.min(T.max, cap)); q -= v / 3600 * dt / far; t += v / 3.6 * dt; if (q <= RAIL.to + .003 || (brake && v < .8)) { q = RAIL.to; v = 0; endK = k + 1; break; } }
  }
  return { pos, caught, spd, endK };
}
const inAir = () => HUM.watch && HUM.view === 'pov' && HUM.air0 && HUM.veh === 'foot' ? HUM.air0 : null; // the camera that watches the water
const eyeOf = q => inAir() ? inAir().z : HUM.veh === 'plane' ? (FL ? FL.h : lin(q)) + 1.5 : HUM.veh === 'train' ? railZ(q) + (isCar() ? 1.25 : 3.4) : standing(q);
const standing = q => { const s = HUM.up?.s, up = (s ? landZ(s.q) + HUM.up.z : footZ(q)) + (HUM.bike ? 1.5 : 1.62) * (HUM.bal ? .82 + .18 * smooth01(balNow() * 1.6) : 1), top = waterTop(q) + .14, u = smooth01(downFor() / FALL); return Math.max(top, up + (Math.max(top, landZ(q) + .35) - up) * u); };
const swept = () => HUM.on && HUM.phase !== 'menu' && HUM.veh === 'foot' && S.k >= (HUM.runK == null ? HUM.idle ?? 1e9 : HUM.caught ?? 1e9);
const downFor = () => swept() ? (S.k - (HUM.runK == null ? HUM.idle : HUM.caught)) * FRAME : 0; // seconds since you lost your feet
const FALL = 4; // the first-person view goes down with you before the camera leaves
const povOn = () => HUM.on && HUM.view === 'pov' && GL && frames && (WR ? wreckPov() : downFor() < FALL) && !(plane() && orbiting()) && R3.ready(inBoreView() ? 'tunnel' : viewNow());
const viewVehicle = () => plane() ? 'plane' : HUM.veh !== 'train' ? 'foot' : isCar() ? onGround() ? 'foot' : 'road' : HUM.train === 'maglev' ? 'maglev' : 'rail';
const viewKeys = () => { const v = viewVehicle(), l = viewKey(S.site, v, true); return light ? [l] : [viewKey(S.site, v, false), l]; }; // the light picture stands in when the full one does not open
const viewNow = () => R3.choose(viewKeys());
// a new pace, or new power on the pedals, from this moment on
function setPace(p) {
  if (HUM.up) return;  if (HUM.pace0 == null) HUM.pace0 = effort(); if (HUM.bike) HUM.watts = p; else HUM.pace = p; const kk = S.k, a = Math.floor(kk);
  if (HUM.runK != null && HUM.pos && a < N && (HUM.caught == null || kk < HUM.caught)) {
    const q = humanAt(kk), old = HUM.bk, st = old && { v: old.v[a] + (old.v[a + 1] - old.v[a]) * (kk - a), w: old.w[a] }, u = HUM.bike || wetOver(kk, q) > .02 ? HUM.pos[a] - HUM.pos[a + 1] : p / 3600 * FRAME / longer(q), b = balNow(), pl = footPlan(a + 1, q - u * (a + 1 - kk), st, b);
    pl.pos.set(HUM.pos.subarray(0, a), 0); pl.pos[a] = q + u * (kk - a); pl.bal.set(HUM.bal.subarray(0, a), 0); pl.bal[a] = b; HUM.bal = pl.bal; HUM.pos = pl.pos; HUM.caught = pl.caught; if (pl.bk) { for (const x of ['v', 'w']) { pl.bk[x].set(old[x].subarray(0, a), 0); } pl.bk.v[a] = st.v; pl.bk.w[a] = st.w; HUM.bk = pl.bk; } }
  paceUI(); dirty = true; }
const paceUI = () => { const b = HUM.bike, p = effort(), el = $('fP'); $('fPl').textContent = b ? 'Potência' : ''; $('fPl').hidden = !b; el.setAttribute('aria-label', b ? 'Potência' : 'Ritmo'); $('fPu').innerHTML = b ? 'W' : `km/h <b>${paceOf(p)}</b> /km`; el.max = b ? BIKE.max : 40; el.step = b ? 20 : 1; el.value = p; $('oFP').textContent = p; el.style.setProperty('--f', p / el.max * 100 + '%'); el.setAttribute('aria-valuetext', b ? `${p} watts, ${nf(flatSpeed(p))} km/h no plano` : `${p} km/h, ${paceOf(p)} por km`); };
function setStop(on) {
  const kk = S.k, a = Math.floor(kk); if (HUM.runK == null || !HUM.spd || a >= N - 1 || kk < HUM.runK || (HUM.caught != null && kk >= HUM.caught) || (HUM.endK != null && kk >= HUM.endK)) return;
  const q = humanAt(kk), v = HUM.spd[a] + (HUM.spd[a + 1] - HUM.spd[a]) * (kk - a), u = v / 3600 * FRAME / longer(q), pl = trainPlan(a + 1, q - u * (a + 1 - kk), v, on); pl.pos.set(HUM.pos.subarray(0, a), 0); pl.spd.set(HUM.spd.subarray(0, a), 0); pl.pos[a] = q + u * (kk - a); pl.spd[a] = v;
  HUM.pos = pl.pos; HUM.spd = pl.spd; HUM.caught = pl.caught; HUM.endK = pl.endK; HUM.stop = on; HUM.halted = true; S.playing = true; stopUI(); dirty = true; }
let stopKey = ''; function stopUI() { const b = $('gStop'), run = HUM.on && HUM.phase === 'run' && HUM.veh === 'train' && HUM.runK != null && !(HUM.caught != null && S.k >= HUM.caught) && !(HUM.endK != null && S.k >= HUM.endK - 2), key = run + '|' + HUM.stop; if (key === stopKey) return; stopKey = key; b.hidden = !run; b.className = HUM.stop ? 'go2' : ''; b.lastElementChild.textContent = HUM.stop ? 'Voltar a andar' : `Parar o ${VN()}`; b.firstElementChild.innerHTML = HUM.stop ? '<path d="M7 4.500v15l12.500-7.500z" fill="currentColor"/>' : '<rect x="5.500" y="5.500" width="13" height="13" rx="2" fill="currentColor"/>'; measure(); }
