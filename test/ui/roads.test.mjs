import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { open, ready, go, start, close } from './browser.mjs';
let p; before(async () => { p = await open(); await ready(p); }); after(close);
test('Washington goes by land: no water over the road before the wave, for any vehicle', async () => {
  for (const [v, k] of [['foot'], ['bike'], ['car', 'corolla'], ['train', 'n700']]) { await go(p, 1, v, k); const bad = await p.evaluate(() => { const o = []; for (let q = -.05; q > -233.8; q -= .05) if (T.lin(q) + T.depthAt(0, q) > T.landZ(q) - .01 && T.depthAt(0, q) > .02) o.push(q.toFixed(2)); return [o.slice(0, 5), T.spans().length]; }); assert.deepEqual(bad, [[], 0], v); }
});
test('the plane still flies over the bay of the cut', async () => { await go(p, 1, 'plane'); assert.ok(await p.evaluate(() => T.landZ(-15) < -1 && T.longer(-15) === 1)); });
test('distances in Washington are those of the road', async () => { await go(p, 1, 'car', 'corolla'); const d = await p.evaluate(() => [T.roadKm(-27.5), T.roadKm(-234)]); assert.ok(Math.abs(d[0] - 34.4) < .5, d[0]); assert.ok(d[1] > 246 && d[1] < 249, d[1]); });
test('Washington: the picture and the way agree, the land stays under the road and bridges have no shelter', async () => {
  await go(p, 1, 'car', 'corolla'); const r = await p.evaluate(() => { const L = T.landOf(), o = { back: 0, bridge: 0, uses: new Set(), high: 0 }; for (let q = -1; q > -233.8; q -= .25) { o.back = Math.max(o.back, Math.abs(T.qx(T.wx(q)) - q)); if (T.landZ(q) < 1) o.low = q; } L.use.forEach(u => o.uses.add(u)); o.high = Math.max(...L.road); const a = T.qx(-236000); o.bridge = T.shelters().filter(s => Math.abs(s.q - a) < .2).length; return { ...o, uses: o.uses.size, plane: (T.HUM.veh = 'plane', T.overLand(0, -15)) }; });
  assert.ok(r.back < .002, 'there and back ' + r.back); assert.equal(r.low, undefined); assert.equal(r.bridge, 0); assert.equal(r.uses, 8); assert.ok(r.high > 100 && r.high < 200, r.high); assert.ok(r.plane > 1);
});
test('Washington: the distance to the wave is counted along the road, from the water over it', async () => {
  await go(p, 1, 'foot'); await p.evaluate(() => { T.HUM.lead = 6; }); await start(p); const r = await p.evaluate(() => { const c = T.HUM.caught; T.S.playing = false; return [14, 5, 0].map(d => { T.S.k = c - d; return T.waveGap().d; }); });
  assert.ok(r[0] > r[1] && r[1] > 40 && r[2] < 40, String(r));
});
test('Osaka follows the Tokaido line to Hikone: 115 km, two tunnels after Kyoto, no water before the wave', async () => {
  await go(p, 4, 'train', 'n700'); await start(p); const r = await p.evaluate(() => { const at = t => T.qx(-t * 1000), wet = []; for (let q = -.6; q > -105; q -= .05) if (T.overLand(0, q) > .02) wet.push(q); let steep = 0; for (let t = 1; t < 114; t += .25) steep = Math.max(steep, Math.abs(T.railZ(at(t + .25)) - T.railZ(at(t))) / 250); return { wet: wet.length, steep, km: T.roadKm(-105.3), end: T.HUM.pos[2519], tubes: T.tubes.map(t => t.map(q => Math.round(T.roadKm(q)))), low: [5, 10, 20, 30, 45].map(t => Math.abs(T.landZ(at(t)) - Math.max(.6, T.lin(at(t))))) }; });
  assert.equal(r.wet, 0); assert.ok(r.steep < .025, 'grade ' + r.steep); assert.ok(Math.abs(r.km - 115) < 1, r.km); assert.ok(r.end < -105, 'arrives ' + r.end); assert.deepEqual(r.tubes, [[56, 54], [64, 59]]); assert.ok(Math.max(...r.low) < .01, 'the plain keeps the checked heights');
  await go(p, 4, 'foot'); const top = await p.evaluate(() => { let m = 0; for (let q = -45; q > -75; q -= .1) m = Math.max(m, T.landZ(q)); return m; }); assert.ok(top > 140 && top < 200, 'on foot it is the pass, not the summit: ' + top);
});
test('nobody takes a bend faster than it allows', async () => {
  for (const [s, v, k] of [[1, 'car', 'corvette'], [1, 'train', 'maglev'], [3, 'train', 'n700'], [2, 'car', 'veyron'], [0, 'car', 'gallardo']]) { await go(p, s, v, k); await start(p); const r = await p.evaluate(() => { let w = 0, top = 0, bend = 0; for (let k = Math.ceil(T.HUM.runK) + 1; k < 2519; k++) { const q = T.HUM.pos[k], u = T.HUM.spd[k]; if (T.HUM.caught != null && k >= T.HUM.caught) break; w = Math.max(w, u - T.capAt(q)); top = Math.max(top, u); bend = Math.max(bend, (u / 3.6) ** 2 * Math.abs(T.bendAt(q))); } return [w, top, bend]; }); assert.ok(r[0] < 6, `${s} ${k}: ${r}`); assert.ok(r[1] > 80); assert.ok(r[2] < 6, 'lateral pull ' + r[2]); }
});
test('trains turn wide, roads turn tighter, tunnels are straight', async () => {
  const tight = () => p.evaluate(() => { let m = 0; for (const k of T.route().k) m = Math.max(m, Math.abs(k)); return 1 / m; });
  for (let s = 0; s < 5; s++) { await go(p, s, 'train', 'maglev'); assert.ok(await tight() > (s === 1 ? 2500 : 4000), 'rail ' + s); await go(p, s, 'car', 'corolla'); const r = await tight(); assert.ok(r > 90 && r < 3000, `road ${s}: ${r}`); await p.evaluate(() => T.humanAt(0)); assert.ok(await p.evaluate(() => T.tubes.every(([a, b]) => { for (let q = b - .1; q > a + .1; q -= .1) if (T.bendAt(q) !== 0) return false; return true; }))); }
});
test('what is seen bends to the side the road goes, looking ahead and back', async () => {
  await go(p, 1, 'car', 'corolla'); const r = await p.evaluate(() => { const R = T.route(); let q = -.5, best = 0; for (let x = -1; x > -26; x -= .01) if (Math.abs(T.bendAt(x)) > best) { best = Math.abs(T.bendAt(x)); q = x; } T.HUM.dir = -1; T.HUM.yaw = 0; T.bendNow(q); const a = T.BEND[4]; T.HUM.dir = 1; T.bendNow(q); const b = T.BEND[4]; T.HUM.dir = -1; return [Math.sign(T.bendAt(q)), a, b]; });
  assert.ok(r[0] * r[1] < 0, 'left bend goes to the left: ' + r); assert.ok(r[1] * r[2] < 0, 'mirrored behind you: ' + r);
});
test('rain: levels, the night with rain, and a clear sky above the low cloud', async () => {
  await go(p, 1, 'plane'); const r = await p.evaluate(() => { const o = {}; T.HUM.veh = 'foot'; T.sky = 'chuvanoite'; for (const k of ['moderada', 'forte', 'variavel']) { T.rain = k; const v = []; for (let t = 0; t < 600; t += 2) v.push(T.rainLevel(t)); o[k] = [Math.min(...v), Math.max(...v)]; } o.sky = [T.SKY().rain, T.SKY().night]; T.HUM.veh = 'plane'; o.vis = [100, 330, 450, 560, 1100].map(h => T.thick(h)); o.top = T.skyMix(1200).rain; o.low = T.skyMix(100).rain; T.sky = 'dia'; o.dry = T.rainLevel(); T.sky = 'auto'; return o; });
  assert.ok(r.moderada[1] < r.forte[0]); assert.ok(r.variavel[0] < .3 && r.variavel[1] > .95, String(r.variavel)); assert.deepEqual(r.sky, [1, 1]); assert.ok(r.vis[0] === 0 && r.vis[1] > 0 && r.vis[1] < r.vis[2] && r.vis[4] === 0); assert.equal(r.top, 0); assert.equal(r.low, 1); assert.equal(r.dry, 0);
});
test('the rain control shows only when it may rain', async () => {
  await go(p, 1, 'foot'); const see = v => p.evaluate(v => { const s = T.$('gSky'); s.value = v; s.dispatchEvent(new Event('change')); return !T.$('gRainBox').hidden; }, v);
  assert.equal(await see('dia'), false); assert.equal(await see('chuvanoite'), true); assert.equal(await see('auto'), true); assert.deepEqual(p.errors, []);
});
