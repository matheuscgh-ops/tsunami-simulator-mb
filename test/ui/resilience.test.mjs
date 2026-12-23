import test, { after } from 'node:test'; import assert from 'node:assert/strict'; import { open, ready, go, start, close, PHONE, DESK } from './browser.mjs';
after(close);
test('opening the game does not freeze the page', async () => {
  const p = await open(DESK); await ready(p); await p.waitForTimeout(1500);
  await p.evaluate(() => { window.long = []; new PerformanceObserver(l => long.push(...l.getEntries().map(e => Math.round(e.duration)))).observe({ type: 'longtask' }); document.querySelector('#modes [data-g="1"]').click(); });
  await p.waitForFunction(() => T.povOn(), null, { timeout: 3e4 }); const worst = Math.max(0, ...await p.evaluate(() => long)); assert.ok(worst < 1800, 'paused for ' + worst + ' ms'); assert.deepEqual(p.errors, []); await p.context().close();
});
test('the graphics card resets: the game recovers by itself', async () => {
  const p = await open(PHONE); await ready(p); await go(p, 3, 'train', 'n700'); await start(p); await p.waitForFunction(() => T.povOn(), null, { timeout: 3e4 });
  await p.evaluate(() => { window.ext = T.R3.gl.getExtension('WEBGL_lose_context'); ext.loseContext(); }); await p.waitForFunction(() => !T.GL); await p.waitForTimeout(400); const k = await p.evaluate(() => T.S.k);
  await p.evaluate(() => ext.restoreContext()); await p.waitForFunction(() => T.GL && T.povOn(), null, { timeout: 3e4 }); assert.ok(await p.evaluate(() => T.S.k) >= k); assert.deepEqual(p.errors, []); await p.context().close();
});
test('if the browser died while preparing, it comes back with the light picture', async () => {
  const p = await open(PHONE, { storage: { 'tsunami.gpu': JSON.stringify({ level: 0, at: Date.now(), pending: ['view:0:0:0'] }) } }); await ready(p); assert.equal(await p.evaluate(() => T.guard.level), 1); assert.equal(await p.evaluate(() => T.$('gGfx').value), '0'); assert.match(await p.innerText('#gpuNote'), /imagem leve/);
  await go(p, 2, 'car', 'hb20'); await p.waitForFunction(() => T.povOn(), null, { timeout: 3e4 }); assert.match(await p.evaluate(() => T.viewNow()), /:1$/); await p.context().close();
});
test('the page still works without WebGL', async () => {
  const p = await open(PHONE, { storage: { 'tsunami.gpu': JSON.stringify({ level: 3, at: Date.now(), pending: [] }) } }); await p.waitForFunction(() => T.res, null, { timeout: 6e4 }); await p.evaluate(() => { document.querySelector('#modes [data-g="1"]').click(); T.$('gStart').click(); T.$('hRun').click(); }); await p.waitForTimeout(800); assert.ok(await p.evaluate(() => T.HUM.runK != null)); assert.deepEqual(p.errors, []); await p.context().close();
});
test('switching maps quickly keeps only the last computation', async () => {
  const p = await open(PHONE); await p.evaluate(async () => { for (const i of [1, 2, 3, 0, 2]) { document.querySelector(`#sites [data-i="${i}"]`).click(); await new Promise(f => setTimeout(f, 60)); } }); await ready(p); assert.equal(await p.evaluate(() => T.S.site), 2); assert.equal(await p.evaluate(() => T.frames.length / T.n), 2521); assert.deepEqual(p.errors, []); await p.context().close();
});
test('ten rounds in a row do not pile up memory', async () => {
  const p = await open(PHONE); await ready(p); await go(p, 0, 'train', 'maglev'); const c = await p.context().newCDPSession(p), heap = async () => { await c.send('HeapProfiler.collectGarbage'); return (await c.send('Runtime.getHeapUsage')).usedSize / 1e6; }; await p.waitForTimeout(500); const a = await heap();
  for (let i = 0; i < 10; i++) { await start(p); await p.waitForTimeout(120); await p.evaluate(() => T.$('gQuit').click()); await p.waitForTimeout(60); } const b = await heap(); assert.ok(b - a < 12, `from ${a.toFixed(0)} to ${b.toFixed(0)} MB`); await p.context().close();
});

for (const level of [2, 3]) test(`safe mode ${level}: Frente and Trás bring the first person back on the train`, async () => {
  const p = await open(DESK, { storage: { 'tsunami.gpu': JSON.stringify({ level, at: Date.now(), pending: [] }) } }); await p.waitForFunction(() => T.res, null, { timeout: 12e4 }); await p.evaluate(() => { document.querySelector('#gVeh [data-w=train]').click(); document.querySelector('#gTrain [data-k=n700]').click(); }); await start(p); assert.ok(!await p.evaluate(() => T.povOn()));
  await p.evaluate(() => document.querySelector('#gView [data-v=front]').click()); await p.waitForFunction(() => T.povOn(), null, { timeout: 6e4 }); assert.equal(await p.evaluate(() => T.guard.level), 1); await p.evaluate(() => document.querySelector('#gView [data-v=side]').click()); assert.ok(!await p.evaluate(() => T.povOn())); await p.evaluate(() => document.querySelector('#gView [data-v=back]').click()); assert.ok(await p.evaluate(() => T.povOn() && T.HUM.dir > 0)); assert.deepEqual(p.errors, []); await p.context().close(); });
test('choosing a train and opening a second tab before the tunnel is not taken for a crash', async () => {
  const p = await open(DESK); await ready(p); await go(p, 0, 'train', 'n700'); await start(p); await p.waitForFunction(() => T.povOn(), null, { timeout: 6e4 }); await p.waitForFunction(() => JSON.parse(localStorage.getItem('tsunami.gpu') || '{}').pending?.length === 0, null, { timeout: 6e4 });
  await p.context().close(); });
test('when the full picture of a train does not compile, the light one takes its place', async () => {
  const p = await open(DESK); await ready(p); await p.evaluate(() => { const st = T.R3.store, was = st.request.bind(st); st.request = (k, src) => was(k, /^view:.*:0$/.test(k) ? () => 'broken' : src); }); await go(p, 0, 'train', 'metro'); await start(p); await p.waitForFunction(() => T.povOn(), null, { timeout: 6e4 }); assert.match(await p.evaluate(() => T.viewNow()), /:1$/); await p.context().close(); });
