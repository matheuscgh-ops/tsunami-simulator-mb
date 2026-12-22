import test, { after } from 'node:test'; import assert from 'node:assert/strict'; import { open, ready, go, start, close } from './browser.mjs';
after(close);
// renders a few seconds without a loudspeaker and measures what comes out: loudness, the part a phone can play (above 300 Hz), brightness, peak
const render = (p, states) => p.evaluate(async list => {
  const out = []; for (const st of list) {
    const sr = 24000, len = 3, A = new OfflineAudioContext(1, sr * len, sr), g = new T.SoundStage(A), full = { v: 0, a: 0, max: 200, pace: 12, moving: true, tunnel: false, water: 0, surf: 0, rain: false, thr: 0, air: false, stall: false, under: false, ...st };
    g.update(full); for (let t = .1; t < len; t += .1) A.suspend(t).then(() => { g.update(full); A.resume(); }); const d = (await A.startRendering()).getChannelData(0), s = d.subarray(sr), n = 4096; let e = 0, hi = 0, m = 0, pk = 0, w = 0; for (const v of s) { e += v * v; pk = Math.max(pk, Math.abs(v)); }
    for (let b = 0; b + n <= s.length; b += n) { const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = s[b + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / n));
      for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) [re[i], re[j]] = [re[j], re[i]]; } for (let l = 2; l <= n; l <<= 1) for (let i = 0; i < n; i += l) for (let k = 0; k < l / 2; k++) { const an = -2 * Math.PI * k / l, c = Math.cos(an), q = Math.sin(an), a = i + k, z = a + l / 2, x = re[z] * c - im[z] * q, y = re[z] * q + im[z] * c; re[z] = re[a] - x; im[z] = im[a] - y; re[a] += x; im[a] += y; }
      for (let k = 1; k < n / 2; k++) { const f = k * sr / n, q = re[k] ** 2 + im[k] ** 2; w += q; m += q * f; if (f > 300) hi += q; } }
    out.push({ db: 10 * Math.log10(e / s.length + 1e-12), hi: 10 * Math.log10(e / s.length * hi / (w || 1) + 1e-12), tone: Math.round(m / (w || 1)), peak: +pk.toFixed(2) }); }
  return out; }, states);
const say = (n, r) => { if (process.env.SHOW) console.log(n.padEnd(26), JSON.stringify(r)); };
test('every vehicle is heard on a small loudspeaker, and louder or higher as it goes faster', async () => {
  const p = await open(); await ready(p); const kinds = await p.evaluate(() => Object.entries(T.FLEET).map(([k, t]) => [t.car ? 'car' : 'train', k, t.max])), seen = [];
  for (const [veh, kind, max] of kinds) { const [slow, mid, top] = await render(p, [.08, .5, 1].map((u, i) => ({ veh, kind, v: max * u, max, a: i === 2 ? 0 : veh === 'car' ? 6 : 1.5 }))); say(kind + ' slow', slow); say(kind + ' mid', mid); say(kind + ' top', top); assert.ok(mid.hi > -34 && top.hi > -30, kind + ' too quiet: ' + top.hi); assert.ok(top.hi > slow.hi - 1 && (top.hi > slow.hi + 2 || top.tone > slow.tone * 1.8), kind + ' must grow'); assert.ok(top.peak < 1.05, kind + ' peak ' + top.peak); seen.push([kind, mid.tone]); }
  const [walk, run, still] = await render(p, [{ veh: 'foot', pace: 5 }, { veh: 'foot', pace: 24 }, { veh: 'foot', pace: 12, moving: false }]); say('walk', walk); say('run', run); assert.ok(run.hi > walk.hi + 4 && walk.hi > -42 && still.db < -70);
  const [idle, full, stall] = await render(p, [{ veh: 'plane', thr: .1, v: 60, air: true }, { veh: 'plane', thr: 1, v: 130, air: true }, { veh: 'plane', thr: .1, v: 60, air: true, stall: true }]); say('plane idle', idle); say('plane full', full); say('stall', stall); assert.ok(full.hi > idle.hi + 3 && full.hi > -28 && stall.hi > idle.hi);
  const [far, near, under] = await render(p, [{ veh: 'foot', moving: false, water: .15 }, { veh: 'foot', moving: false, water: 1 }, { veh: 'foot', moving: false, water: 1, under: true }]); say('wave far', far); say('wave near', near); say('under', under); assert.ok(near.db > far.db + 6 && near.hi > -24 && under.hi < near.hi - 6);
  assert.deepEqual(p.errors, []); await p.context().close(); });
test('the sound starts with the round, follows the vehicle and stops with it', async () => {
  const p = await open(); await ready(p); for (const [v, k] of [['foot'], ['car', 'corvette'], ['train', 'metro'], ['plane']]) { await go(p, 0, v, k); await p.evaluate(() => { T.$('gStart').dispatchEvent(new Event('click')); }); await p.click('#hRun').catch(() => {}); await p.waitForTimeout(700);
    const r = await p.evaluate(() => ({ state: T.snd?.A.state, voices: Object.keys(T.snd?.voices ?? {}), s: T.soundState() })); assert.equal(r.state, 'running', v); assert.ok(r.voices.includes({ foot: 'air', car: 'eng', train: 'motor', plane: 'prop' }[v]), v + ': ' + r.voices); }
  await p.evaluate(() => T.$('gSnd').click()); await p.waitForTimeout(200); assert.equal(await p.evaluate(() => T.snd.A.state), 'suspended'); assert.deepEqual(p.errors, []); await p.context().close(); });
