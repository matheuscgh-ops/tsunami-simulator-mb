import test, { after } from 'node:test'; import assert from 'node:assert/strict'; import { open, ready, go, start, at, close, PHONE } from './browser.mjs';
after(close); const NAMES = ['Bertioga', 'Seattle', 'Miami', 'Los Angeles', 'Osaka'], only = process.env.MAPS?.split(',').map(Number) ?? [0, 1, 2, 3, 4];
const problems = p => p.evaluate(() => { const t = document.body.innerText, b = ['NaN', 'undefined', 'Infinity', '[object'].filter(w => t.includes(w)); if (document.documentElement.scrollWidth > innerWidth) b.push('width'); const e = T.R3.gl.getError(); if (e) b.push('gl ' + e); return b; });
for (const m of only) {
  test(`${NAMES[m]}: simulator, every wave, view and tab`, async () => {
    const p = await open(PHONE); await ready(p); if (m) { await p.evaluate(i => document.querySelector(`#sites [data-i="${i}"]`).click(), m); await ready(p); }
    await p.evaluate(() => document.querySelector('#modes [data-g="0"]').click()); const n = await p.evaluate(() => document.querySelectorAll('#presets button').length); assert.ok(n >= 6);
    for (let i = 0; i < n; i++) { await p.evaluate(j => document.querySelectorAll('#presets button')[j].click(), i); await ready(p); await p.evaluate(() => { T.S.k = 1500; T.dirty = true; }); await p.waitForTimeout(150); assert.deepEqual(await problems(p), [], 'wave ' + i); }
    const v = await p.evaluate(() => document.querySelectorAll('#views button').length); for (let i = 0; i < v; i++) { await p.evaluate(j => document.querySelectorAll('#views button')[j].click(), i); await p.waitForTimeout(120); assert.deepEqual(await problems(p), [], 'view ' + i); }
    for (const b of ['zi', 'zo', 'fol', 'fol', 'crv', 'crv', 'pp', 'pp']) await p.evaluate(j => T.$(j).click(), b); for (const t of ['cam', 'res', 'about', 'wave']) { await p.evaluate(j => document.querySelector(`#tabs [data-t=${j}]`).click(), t); assert.deepEqual(await problems(p), [], 'tab ' + t); }
    assert.deepEqual(p.errors, []); await p.context().close();
  });
  test(`${NAMES[m]}: game, every vehicle and view`, async () => {
    const p = await open(PHONE); await ready(p); await go(p, m, 'foot');
    const kinds = await p.evaluate(() => Object.entries(T.FLEET).map(([k, t]) => [t.car ? 'car' : 'train', k])), end = {};
    for (const [veh, k] of [['foot'], ['bike'], ...kinds, ['plane']]) {
      await go(p, m, veh, k); await p.evaluate(() => { const l = T.$('gLead'); l.value = 20; l.dispatchEvent(new Event('input')); }); await start(p); assert.notEqual(await p.evaluate(() => T.HUM.runK), null, 'started ' + (k ?? veh));
      const first = !k || k === 'hb20' || k === 'maglev'; if (first) for (const v of ['front', 'back', 'side']) { await p.evaluate(j => document.querySelector(`#gView [data-v=${j}]`)?.click(), v); await p.waitForTimeout(150); if (v !== 'side') await p.waitForFunction(() => T.povOn(), null, { timeout: 3e4 }); assert.deepEqual(await problems(p), [], `${k ?? veh} ${v}`); }
      if (k && first) { const a = await p.evaluate(async () => { const b = T.$('gStop'), x = b.innerText; b.click(); await new Promise(f => setTimeout(f, 200)); const y = b.innerText; b.click(); return [x, y]; }); assert.notEqual(a[0], a[1], 'stop button'); }
      if (veh !== 'plane') { await p.evaluate(() => { T.S.k = 2519; T.S.playing = false; T.dirty = true; }); await p.waitForTimeout(200); assert.deepEqual(await problems(p), [], (k ?? veh) + ' at the end'); end[k ?? veh] = await p.evaluate(() => T.HUM.endK ?? 1e9); }
    }
    assert.ok(end.veyron < end.hb20 && end.maglev < end.metro, 'faster vehicles arrive first'); assert.deepEqual(p.errors, []); await p.context().close();
  });
}
