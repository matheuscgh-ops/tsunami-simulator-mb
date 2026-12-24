import test, { after } from 'node:test'; import assert from 'node:assert/strict'; import { open, ready, go, start, close, PHONE } from './browser.mjs';
after(close); const near = (a, b, e, m) => assert.ok(Math.abs(a - b) < e, `${m}: ${a}, expected about ${b}`);
test('walkers and riders cross open water on a narrow bridge', async () => {
  const p = await open(PHONE); await ready(p);
  for (const [m, count] of [[0, 0], [1, 0], [2, 1], [3, 0], [4, 1]]) {
    await go(p, m, 'foot'); const r = await p.evaluate(() => { const s = T.spans(), foot = T.runPlan(0, 20), bike = T.bikePlan(0, 220), step = f => { let j = 0; for (let q = f.a - 1; q < f.b + 1; q += .001) j = Math.max(j, Math.abs(T.footZ(q + .001) - T.footZ(q))); return j; };
      return { n: s.length, first: s[0] && [s[0].a, s[0].b, s[0].H], step: Math.max(0, ...s.map(step)), foot: [foot.wall, foot.pos.at(-1), foot.caught], bike: [bike.wall, bike.pos.at(-1), bike.caught] }; });
    assert.equal(r.n, count, 'bridges on map ' + m); assert.ok(r.step < 1.2, 'no jump in the path: ' + r.step); for (const v of [r.foot, r.bike]) if (v[2] == null) assert.equal(v[0], false, 'nothing blocks the way on map ' + m); if (m === 2) assert.ok(r.foot[1] < r.first[0] && r.bike[1] < r.foot[1]);
  }
  assert.deepEqual(p.errors, []); await p.context().close(); });
test('the bicycle has the speeds of a real one, and the breath runs out and comes back', async () => {
  const p = await open(PHONE); await ready(p); await go(p, 2, 'bike'); const v = await p.evaluate(() => [200, 300, 1000].map(T.flatSpeed)); near(v[0], 34.2, 1, '200 W'); near(v[1], 39.7, 1, '300 W'); near(v[2], 60.7, 1.5, '1000 W');
  const r = await p.evaluate(() => { const e = T.bikePlan(0, 200), s = T.bikePlan(0, 1000); return { cruise: e.bk.v[700] * 3.6, full: e.bk.w[700], top: Math.max(...s.bk.v) * 3.6, after: s.bk.v.slice(500, 1500).reduce((a, b) => a + b) / 1000 * 3.6, low: Math.min(...s.bk.w) }; });
  near(r.cruise, 34.2, 2, 'cruising'); assert.equal(r.full, 20000); assert.ok(r.top > 52 && r.top < 64, 'sprint ' + r.top); assert.ok(r.after < 45 && r.low < 3000, 'tired ' + r.after);
  await start(p); await p.evaluate(() => { T.S.playing = false; T.S.k = T.HUM.runK + 60; T.dirty = true; }); const w = await p.evaluate(() => { const q = T.HUM.pos[T.HUM.runK + 60], el = T.$('fP'); el.value = 0; el.dispatchEvent(new Event('input')); return { q, same: T.HUM.pos[T.HUM.runK + 60], end: T.HUM.pos[T.HUM.runK + 400], v: T.HUM.bk.v[T.HUM.runK + 400] }; });
  near(w.same, w.q, .01, 'position kept when the power changes'); assert.ok(w.end < w.q, 'coasts on'); assert.ok(w.v < 1, 'and stops: ' + w.v); assert.deepEqual(p.errors, []); await p.context().close(); });
test('the rider sees arms and handlebar in front, not behind, and not after being caught', async () => {
  const p = await open(PHONE); await ready(p); await go(p, 0, 'bike'); await p.waitForFunction(() => T.COCKPIT.ok); assert.deepEqual(await p.evaluate(() => [T.COCKPIT.img.width, T.COCKPIT.img.height]), [1900, 1300]); await start(p);
  const drawn = v => p.evaluate(async v => { let n = 0; const P = CanvasRenderingContext2D.prototype, o = P.drawImage; P.drawImage = function (i, ...a) { if (i === T.COCKPIT.tinted) n++; return o.call(this, i, ...a); }; document.querySelector(`#gView [data-v=${v}]`).click(); T.dirty = true; for (let i = 0; i < 80 && !T.povOn() ; i++) await new Promise(f => setTimeout(f, 200)); n = 0; T.dirty = true; await new Promise(f => setTimeout(f, 1200)); P.drawImage = o; return n; }, v);
  assert.ok(await drawn('front') > 0, 'front'); assert.equal(await drawn('back'), 0, 'back'); await p.evaluate(() => { T.S.playing = false; T.S.k = Math.min(2519, T.HUM.caught + 5); T.dirty = true; }); assert.equal(await p.evaluate(() => T.swept()), true); assert.equal(await drawn('front'), 0, 'caught'); assert.deepEqual(p.errors, []); await p.context().close(); });
